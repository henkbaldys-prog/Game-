from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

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
    needs_approval: list[dict[str, Any]] = field(default_factory=list)


class Orchestrator:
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
        events.append(RunEvent("route", f"Primary → {primary.value}", data={"agent": primary.value}))

        plan = self.planner.plan(goal)
        events.append(
            RunEvent(
                "plan",
                f"Plan mit {len(plan.subtasks)} Subtasks",
                data={"task_id": plan.id, "subtasks": [s.title for s in plan.subtasks]},
            )
        )

        history = history or []
        completed: dict[str, SubTask] = {}
        agents_used: list[str] = []
        outputs: dict[str, str] = {}
        pending = {s.id: s for s in plan.subtasks}

        while pending:
            ready = [s for s in pending.values() if all(d in completed for d in s.depends_on)]
            if not ready:
                raise RuntimeError("Task dependency deadlock")

            batch = ready[: self.max_parallel]
            events.append(
                RunEvent("parallel", f"{len(batch)} Agent(en) parallel", data={"ids": [b.id for b in batch]})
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
                # Enrich goal with prior outputs for dependent agents
                prior = "\n\n".join(
                    f"[{completed[d].agent_id.value}] {outputs.get(d, '')}" for d in sub.depends_on if d in outputs
                )
                enriched = goal if not prior else f"{goal}\n\nKontext vorheriger Agenten:\n{prior[:6000]}"
                ctx = AgentContext(goal=enriched, session_id=session_id, history=history)
                try:
                    result = await agent.run(ctx)
                except Exception as exc:
                    logger.warning("Retry %s after error: %s", sub.agent_id, exc)
                    events.append(RunEvent("retry", f"Retry {sub.agent_id.value}: {exc}"))
                    await asyncio.sleep(0.2)
                    result = await agent.run(ctx)

                sub.status = TaskStatus.COMPLETED if result.ok else TaskStatus.FAILED
                sub.result = result.content
                events.append(
                    RunEvent(
                        "agent.done",
                        f"{sub.agent_id.value} fertig",
                        data={"subtask_id": sub.id, "ok": result.ok, "artifacts": result.artifacts},
                    )
                )
                return sub, result.content

            results = await asyncio.gather(*[_run_one(s) for s in batch])
            for sub, content in results:
                completed[sub.id] = sub
                pending.pop(sub.id, None)
                agents_used.append(sub.agent_id.value)
                outputs[sub.id] = content

        # Prefer verifier / writer / research / general for final reply
        preference = [
            AgentId.VERIFIER,
            AgentId.WRITER,
            AgentId.RESEARCH,
            AgentId.BUSINESS,
            AgentId.COMPUTER,
            AgentId.GENERAL,
        ]
        reply = ""
        for pref in preference:
            for s in reversed(plan.subtasks):
                if s.agent_id == pref and s.result:
                    reply = s.result
                    break
            if reply:
                break
        if not reply:
            reply = next((s.result for s in plan.subtasks if s.result), "Keine Antwort.")

        # Append compact plan status
        status_lines = "\n".join(
            f"{'✓' if s.status == TaskStatus.COMPLETED else '✗'} {s.agent_id.value}: {s.title}"
            for s in plan.subtasks
        )
        reply = f"{reply}\n\n—\nTask {plan.id[:8]} Status:\n{status_lines}"

        events.append(RunEvent("done", "Orchestrierung abgeschlossen", data={"task_id": plan.id}))

        from jarvis_app.security.permissions import ApprovalGate

        needs = ApprovalGate.get().list_pending()

        return OrchestratorResult(
            task_id=plan.id,
            reply=reply,
            plan=plan,
            events=events,
            agents_used=sorted(set(agents_used)),
            needs_approval=needs,
        )
