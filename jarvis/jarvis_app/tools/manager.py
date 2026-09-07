from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Awaitable, Callable

from jarvis_app.security.permissions import RiskLevel


@dataclass
class ToolSpec:
    name: str
    description: str
    risk: RiskLevel
    permissions: list[str] = field(default_factory=list)
    input_schema: dict[str, Any] = field(default_factory=dict)
    output_schema: dict[str, Any] = field(default_factory=dict)
    handler: Callable[..., Awaitable[Any]] | None = None


class ToolManager:
    def __init__(self) -> None:
        self._tools: dict[str, ToolSpec] = {}

    def register(self, tool: ToolSpec) -> None:
        self._tools[tool.name] = tool

    def list(self) -> list[dict[str, Any]]:
        return [
            {
                "name": t.name,
                "description": t.description,
                "risk": t.risk.value,
                "permissions": t.permissions,
            }
            for t in self._tools.values()
        ]

    def get(self, name: str) -> ToolSpec:
        if name not in self._tools:
            raise KeyError(name)
        return self._tools[name]

    async def call(self, name: str, **kwargs: Any) -> Any:
        tool = self.get(name)
        if not tool.handler:
            raise RuntimeError(f"Tool has no handler: {name}")
        return await tool.handler(**kwargs)
