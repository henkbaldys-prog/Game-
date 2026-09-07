from __future__ import annotations

from jarvis_app.agents.base import AgentId, BaseAgent
from jarvis_app.agents.general import GeneralAgent
from jarvis_app.brains.providers.base import LLMProvider


class AgentRegistry:
    def __init__(self) -> None:
        self._agents: dict[AgentId, BaseAgent] = {}

    def register(self, agent: BaseAgent) -> None:
        self._agents[agent.id] = agent

    def get(self, agent_id: AgentId) -> BaseAgent:
        if agent_id not in self._agents:
            raise KeyError(f"Agent not registered: {agent_id}")
        return self._agents[agent_id]

    def list(self) -> list[dict[str, str]]:
        return [
            {
                "id": a.id.value,
                "label": a.label,
                "description": a.description,
                "status": "ready",
            }
            for a in self._agents.values()
        ]


def build_default_registry(llm: LLMProvider) -> AgentRegistry:
    registry = AgentRegistry()
    registry.register(GeneralAgent(llm))
    # Phase 2+ specialists register here without changing orchestrator wiring.
    return registry
