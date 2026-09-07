from __future__ import annotations

import logging
from dataclasses import asdict
from typing import Any
from uuid import uuid4

from jarvis_app.agents.registry import AgentRegistry, build_default_registry
from jarvis_app.brains import build_provider
from jarvis_app.config import Settings, get_settings
from jarvis_app.core.orchestrator.orchestrator import Orchestrator
from jarvis_app.core.runtime.store import RuntimeStore
from jarvis_app.memory.store import MemoryStore
from jarvis_app.security.permissions import ApprovalGate
from jarvis_app.tools.builtin import build_tool_manager, computer
from jarvis_app.voice.providers import build_stt, build_tts


class JarvisService:
    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self.llm = build_provider(self.settings)
        self.tools = build_tool_manager()
        self.registry: AgentRegistry = build_default_registry(self.llm, self.tools)
        self.orchestrator = Orchestrator(self.registry, max_parallel=4)
        self.store = RuntimeStore(self.settings.db_path)
        self.memory = MemoryStore(self.settings.db_path)
        self.tts = build_tts(self.settings.jarvis_tts_provider)
        self.stt = build_stt(self.settings.jarvis_stt_provider)
        self._ready = False

    async def startup(self) -> None:
        logging.basicConfig(level=getattr(logging, self.settings.jarvis_log_level.upper(), logging.INFO))
        ApprovalGate.reset()
        await self.store.init()
        await self.memory.init()
        self._ready = True

    @property
    def status(self) -> dict[str, Any]:
        return {
            "name": "JARVIS",
            "online": self._ready,
            "version": "0.2.0-free",
            "cost": "0 EUR default stack",
            "provider": getattr(self.llm, "name", "unknown"),
            "model": self.settings.jarvis_llm_model,
            "computer_control": {
                "enabled": self.settings.jarvis_computer_enabled,
                "available": computer.available(),
                "workspace": str(self.settings.jarvis_workspace_root),
            },
            "voice": {
                "tts": self.settings.jarvis_tts_provider,
                "stt": self.settings.jarvis_stt_provider,
                "wakeword": self.settings.jarvis_wakeword_enabled,
            },
            "agents": self.registry.list(),
            "tools": self.tools.list(),
            "approvals_pending": ApprovalGate.get().list_pending(),
        }

    async def chat(self, message: str, session_id: str | None = None) -> dict[str, Any]:
        session_id = session_id or str(uuid4())
        await self.store.ensure_session(session_id, title=message[:48] or "session")

        # Memory recall for follow-ups
        memories = await self.memory.search(message, limit=5)
        history = await self.store.get_history(session_id)
        if memories:
            history = [
                {
                    "role": "system",
                    "content": "Bekannte Erinnerungen:\n"
                    + "\n".join(f"- {m['content'][:300]}" for m in memories),
                },
                *history,
            ]

        await self.store.add_message(session_id, "user", message)
        result = await self.orchestrator.handle(message, session_id=session_id, history=history)
        await self.store.add_message(session_id, "assistant", result.reply)
        await self.memory.maybe_store_long_term(message, result.reply)

        await self.store.save_task(
            result.task_id,
            session_id,
            message,
            "completed",
            {
                "goal": result.plan.goal,
                "subtasks": [
                    {
                        "id": s.id,
                        "title": s.title,
                        "agent": s.agent_id.value,
                        "status": s.status.value,
                        "result": (s.result or "")[:2000],
                    }
                    for s in result.plan.subtasks
                ],
            },
        )
        for event in result.events:
            await self.store.log_event(event.type, event.message, task_id=result.task_id, data=event.data)

        return {
            "session_id": session_id,
            "task_id": result.task_id,
            "reply": result.reply,
            "agents_used": result.agents_used,
            "events": [asdict(e) for e in result.events],
            "needs_approval": result.needs_approval,
            "memories_used": len(memories),
        }

    async def approve(self, request_id: str) -> dict[str, Any]:
        gate = ApprovalGate.get()
        req = gate.get_request(request_id)
        replay = dict(req.replay) if req and req.replay else None
        ok = gate.approve(request_id)
        replay_result: Any = None
        if ok and replay and replay.get("tool"):
            args = dict(replay.get("args") or {})
            args["approval_token"] = request_id
            try:
                replay_result = await self.tools.call(str(replay["tool"]), **args)
            except Exception as exc:
                replay_result = {"ok": False, "error": str(exc)}
        return {"ok": ok, "pending": gate.list_pending(), "replay_result": replay_result}

    async def deny(self, request_id: str) -> dict[str, Any]:
        ok = ApprovalGate.get().deny(request_id)
        return {"ok": ok, "pending": ApprovalGate.get().list_pending()}

    async def speak(self, text: str) -> bytes:
        return await self.tts.synthesize(text, language=self.settings.jarvis_voice_language)
