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


class JarvisService:
    """Application façade used by the API layer."""

    def __init__(self, settings: Settings | None = None) -> None:
        self.settings = settings or get_settings()
        self.llm = build_provider(self.settings)
        self.registry: AgentRegistry = build_default_registry(self.llm)
        self.orchestrator = Orchestrator(self.registry)
        self.store = RuntimeStore(self.settings.db_path)
        self._ready = False

    async def startup(self) -> None:
        logging.basicConfig(level=getattr(logging, self.settings.jarvis_log_level.upper(), logging.INFO))
        await self.store.init()
        self._ready = True

    @property
    def status(self) -> dict[str, Any]:
        return {
            "name": "JARVIS",
            "online": self._ready,
            "version": "0.1.0",
            "provider": getattr(self.llm, "name", "unknown"),
            "model": self.settings.jarvis_llm_model,
            "agents": self.registry.list(),
        }

    async def chat(self, message: str, session_id: str | None = None) -> dict[str, Any]:
        session_id = session_id or str(uuid4())
        await self.store.ensure_session(session_id, title=message[:48] or "session")
        history = await self.store.get_history(session_id)
        await self.store.add_message(session_id, "user", message)

        result = await self.orchestrator.handle(
            message,
            session_id=session_id,
            history=history,
        )

        await self.store.add_message(session_id, "assistant", result.reply)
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
                        "result": s.result,
                    }
                    for s in result.plan.subtasks
                ],
            },
        )
        for event in result.events:
            await self.store.log_event(
                event.type,
                event.message,
                task_id=result.task_id,
                data=event.data,
            )

        return {
            "session_id": session_id,
            "task_id": result.task_id,
            "reply": result.reply,
            "agents_used": result.agents_used,
            "events": [asdict(e) for e in result.events],
        }
