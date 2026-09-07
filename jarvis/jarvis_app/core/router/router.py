from __future__ import annotations

from jarvis_app.agents.base import AgentId


class IntentRouter:
    def route(self, goal: str) -> AgentId:
        lower = goal.lower()
        if any(k in lower for k in ("öffne", "screenshot", "klick", "maus", "computer")):
            return AgentId.COMPUTER
        if any(k in lower for k in ("code", "bug", "repo", "python")):
            return AgentId.CODING
        if any(k in lower for k in ("recherch", "research", "suche", "kunden")):
            return AgentId.RESEARCH
        if any(k in lower for k in ("schreib", "email", "nachricht")):
            return AgentId.WRITER
        if any(k in lower for k in ("website", "http://", "https://")):
            return AgentId.BROWSER
        return AgentId.GENERAL
