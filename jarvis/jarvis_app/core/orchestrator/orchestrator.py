from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

from jarvis_app.agents.base import AgentContext, AgentId
from jarvis_app.agents.registry import AgentRegistry
from jarvis_app.core.planner.planner import SubTask, TaskPlan, TaskPlanner, TaskStatus
from jarvis_app.core.router.router import IntentRouter

logger = logging.getLogger("jarvis.orchestrator")


@dataclass
class RunEvent:
    type: str
    message: str
    at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    data: dict[str, Any] = field(default_factory=dict)


@dataclass
class OrchestratorResult:
    task_id: str
    reply: str
    plan: TaskPlan
    events: list[RunEvent]
    agents_used: list[str]


class Orchestrator:
    """Schedules subtasks, supports parallel groups, retries once on failure."""

    def __init__(
        self,
        registry: AgentRegistry,
        planner: TaskPlanner | None = None,
        router: IntentRouter | None = None,
        max_parallel: int = 4,
    ) -> None:
        self.registry = registry
        self.planner = planner or TaskPlanner()
        self.router = router or IntentRouter()
        self.max_parallel = max_parallel

    async def handle(
        self,
        goal: str,
        *,
        session_id: str,
        history: list[dict[str, str]] | None = None,
    ) -> OrchestratorResult:
        events: list[RunEvent] = []
        primary = self.router.route(goal)
        events.append(
            RunEvent("route", f"Primary intent routed to {primary.value}", data={"agent": primary.value})
        )

        plan = self.planner.plan(goal)
        events.append(
            RunEvent(
                "plan",
                f"Created plan with {len(plan.subtasks)} subtask(s)",
                data={"task_id": plan.id, "subtasks": [s.title for s in plan.subtasks]},
            )
        )

        history = history or []
        completed: dict[str, SubTask] = {}
        agents_used: list[str] = []
        final_chunks: list[str] = []

        pending = {s.id: s for s in plan.subtasks}
        while pending:
            ready = [
                s
                for s in pending.values()
                if all(dep in completed for dep in s.depends_on)
            ]
            if not ready:
                raise RuntimeError("Task dependency deadlock")

            batch = ready[: self.max_parallel]
            events.append(
                RunEvent(
                    "parallel",
                    f"Running {len(batch)} subtask(s) in parallel",
                    data={"ids": [b.id for b in batch]},
                )
            )

            async def _run_one(sub: SubTask) -> tuple[SubTask, str]:
                sub.status = TaskStatus.RUNNING
                events.append(
                    RunEvent(
                        "agent.start",
                        f"{sub.agent_id.value} → {sub.title}",
                        data={"subtask_id": sub.id, "agent": sub.agent_id.value},
                    )
                )
                agent = self.registry.get(sub.agent_id)
                ctx = AgentContext(goal=goal, session_id=session_id, history=history)
                try:
                    result = await agent.run(ctx)
                except Exception as exc:  # retry once
                    logger.warning("Agent %s failed once: %s — retrying", sub.agent_id, exc)
                    events.append(RunEvent("retry", f"Retry {sub.agent_id.value}: {exc}"))
                    result = await agent.run(ctx)

                sub.status = TaskStatus.COMPLETED if result.ok else TaskStatus.FAILED
                sub.result = result.content
                events.append(
                    RunEvent(
                        "agent.done",
                        f"{sub.agent_id.value} completed",
                        data={"subtask_id": sub.id, "ok": result.ok},
                    )
                )
                return sub, result.content

            results = await asyncio.gather(*[_run_one(s) for s in batch])
            for sub, content in results:
                completed[sub.id] = sub
                pending.pop(sub.id, None)
                agents_used.append(sub.agent_id.value)
                # Only surface general/executable results in Phase 1 reply
                if sub.agent_id == AgentId.GENERAL and not sub.title.startswith("[Geplant"):
                    final_chunks.append(content)

        reply = "\n\n".join(final_chunks) if final_chunks else "Aufgabe ohne Antwort abgeschlossen."
        events.append(RunEvent("done", "Orchestration finished", data={"task_id": plan.id}))

        return OrchestratorResult(
            task_id=plan.id,
            reply=reply,
            plan=plan,
            events=events,
            agents_used=sorted(set(agents_used)),
        )
