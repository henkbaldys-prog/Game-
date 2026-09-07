from __future__ import annotations

from jarvis_app.agents.base import AgentId


class IntentRouter:
    """Maps user intent to primary agent. Phase 1 always prefers GENERAL."""

    def route(self, goal: str) -> AgentId:
        lower = goal.lower()
        if any(k in lower for k in ("code", "bug", "repo", "python", "typescript")):
            return AgentId.GENERAL  # Coding agent Phase 2
        if any(k in lower for k in ("recherch", "research", "search", "kunden")):
            return AgentId.GENERAL  # Research Phase 2
        return AgentId.GENERAL
