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
    """Phase-1 planner: creates a simple executable plan (expandable later)."""

    def plan(self, goal: str) -> TaskPlan:
        lower = goal.lower()
        subtasks: list[SubTask] = []

        # Always start with understanding via general agent
        understand_id = str(uuid4())
        subtasks.append(
            SubTask(
                id=understand_id,
                title="Aufgabe verstehen und Antwort/Plan formulieren",
                agent_id=AgentId.GENERAL,
            )
        )

        # Hint future parallel specialists without requiring them yet
        if any(k in lower for k in ("recherch", "research", "kunden", "leads", "website")):
            subtasks.append(
                SubTask(
                    id=str(uuid4()),
                    title="[Geplant Phase 2] Research Agent — Quellen sammeln",
                    agent_id=AgentId.GENERAL,
                    depends_on=[understand_id],
                )
            )

        return TaskPlan(id=str(uuid4()), goal=goal, subtasks=subtasks)
