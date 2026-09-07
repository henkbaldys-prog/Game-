from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class AgentId(str, Enum):
    GENERAL = "general"
    RESEARCH = "research"
    CODING = "coding"
    WRITER = "writer"
    BROWSER = "browser"
    COMPUTER = "computer"
    BUSINESS = "business"
    SOCIAL = "social"
    VERIFIER = "verifier"


@dataclass
class AgentContext:
    goal: str
    session_id: str
    history: list[dict[str, str]] = field(default_factory=list)
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass
class AgentResult:
    agent_id: AgentId
    content: str
    ok: bool = True
    artifacts: dict[str, Any] = field(default_factory=dict)


class BaseAgent(ABC):
    id: AgentId
    label: str
    description: str

    @abstractmethod
    async def run(self, ctx: AgentContext) -> AgentResult:
        raise NotImplementedError
