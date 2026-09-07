from __future__ import annotations

from jarvis_app.agents.base import AgentId, BaseAgent
from jarvis_app.agents.general import GeneralAgent
from jarvis_app.agents.specialists import build_specialists
from jarvis_app.brains.providers.base import LLMProvider
from jarvis_app.tools.manager import ToolManager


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


def build_default_registry(llm: LLMProvider, tools: ToolManager | None = None) -> AgentRegistry:
    from jarvis_app.tools.builtin import build_tool_manager

    tools = tools or build_tool_manager()
    registry = AgentRegistry()
    registry.register(GeneralAgent(llm))
    for agent in build_specialists(llm, tools):
        registry.register(agent)
    return registry
