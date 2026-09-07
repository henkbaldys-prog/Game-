from __future__ import annotations

from jarvis_app.agents.base import AgentContext, AgentId, AgentResult, BaseAgent
from jarvis_app.brains.providers.base import ChatMessage, LLMProvider


class GeneralAgent(BaseAgent):
    id = AgentId.GENERAL
    label = "General"
    description = "Concierge brain — plans and answers when no specialist is required."

    def __init__(self, llm: LLMProvider) -> None:
        self.llm = llm

    async def run(self, ctx: AgentContext) -> AgentResult:
        messages = [
            ChatMessage(
                role="system",
                content=(
                    "You are Jarvis, a personal multi-agent PC assistant. "
                    "Be concise, proactive, and plan complex work as numbered steps. "
                    "Reply in the user's language (German or English)."
                ),
            ),
            *[ChatMessage(role=m["role"], content=m["content"]) for m in ctx.history[-12:]],
            ChatMessage(role="user", content=ctx.goal),
        ]
        response = await self.llm.complete(messages)
        return AgentResult(
            agent_id=self.id,
            content=response.content,
            artifacts={"model": response.model, "provider": response.provider, "usage": response.usage},
        )
