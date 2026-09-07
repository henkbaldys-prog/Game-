from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Any
from uuid import uuid4

from jarvis_app.agents.base import AgentId


class TaskStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    WAITING_APPROVAL = "waiting_approval"


@dataclass
class SubTask:
    id: str
    title: str
    agent_id: AgentId
    depends_on: list[str] = field(default_factory=list)
    status: TaskStatus = TaskStatus.PENDING
    result: str | None = None


@dataclass
class TaskPlan:
    id: str
    goal: str
    subtasks: list[SubTask]
    metadata: dict[str, Any] = field(default_factory=dict)


class TaskPlanner:
    """Builds parallelizable multi-agent plans from natural language goals."""

    def plan(self, goal: str) -> TaskPlan:
        lower = goal.lower()
        subtasks: list[SubTask] = []

        understand_id = str(uuid4())
        subtasks.append(
            SubTask(
                id=understand_id,
                title="Aufgabe verstehen",
                agent_id=AgentId.GENERAL,
            )
        )

        parallel_ids: list[str] = []

        def add(title: str, agent: AgentId, deps: list[str] | None = None) -> str:
            sid = str(uuid4())
            subtasks.append(
                SubTask(id=sid, title=title, agent_id=agent, depends_on=deps or [understand_id])
            )
            return sid

        wants_research = any(
            k in lower for k in ("recherch", "research", "suche", "kunden", "lead", "competitor", "analyse")
        )
        wants_browser = any(k in lower for k in ("website", "webseite", "http://", "https://", "browser"))
        wants_code = any(k in lower for k in ("code", "bug", "repo", "python", "typescript", "programmier"))
        wants_write = any(
            k in lower for k in ("schreib", "email", "e-mail", "nachricht", "message", "text", "angebot")
        )
        wants_business = any(k in lower for k in ("business", "sales", "marketing", "kunde", "umsatz"))
        wants_social = any(k in lower for k in ("social", "instagram", "tiktok", "linkedin", "content"))
        wants_computer = any(
            k in lower
            for k in ("öffne", "open ", "screenshot", "klick", "maus", "tastatur", "computer", "programm")
        )

        if wants_research or wants_business:
            parallel_ids.append(add("Research Agent — Informationen sammeln", AgentId.RESEARCH))
        if wants_browser:
            parallel_ids.append(add("Browser Agent — Seiten analysieren", AgentId.BROWSER))
        if wants_business:
            parallel_ids.append(add("Business Agent — Geschäftsanalyse", AgentId.BUSINESS))
        if wants_social:
            parallel_ids.append(add("Social Agent — Content/Performance", AgentId.SOCIAL))
        if wants_code:
            parallel_ids.append(add("Coding Agent — Code/Repo prüfen", AgentId.CODING))
        if wants_computer:
            parallel_ids.append(add("Computer Agent — PC-Aktion", AgentId.COMPUTER))
        if wants_write or wants_business or wants_research:
            deps = parallel_ids[:1] if parallel_ids else [understand_id]
            parallel_ids.append(add("Writer Agent — Texte erstellen", AgentId.WRITER, deps=deps))

        if len(subtasks) > 1:
            add(
                "Verifier — Ergebnis prüfen",
                AgentId.VERIFIER,
                deps=parallel_ids or [understand_id],
            )

        return TaskPlan(id=str(uuid4()), goal=goal, subtasks=subtasks)
