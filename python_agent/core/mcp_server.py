from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable


@dataclass
class MCPTool:
    name: str
    handler: Callable[..., Any]


class MCPServer:
    """
    Lightweight MCP-style tool registry.

    This keeps all external actions routed through one interface to satisfy
    the MCP tooling pattern while remaining dependency-light.
    """

    def __init__(self) -> None:
        self._tools: dict[str, MCPTool] = {}

    def register(self, name: str, handler: Callable[..., Any]) -> None:
        self._tools[name] = MCPTool(name=name, handler=handler)

    def call(self, name: str, **kwargs: Any) -> Any:
        if name not in self._tools:
            raise ValueError(f"Tool '{name}' is not registered")
        return self._tools[name].handler(**kwargs)

    def list_tools(self) -> list[str]:
        return sorted(self._tools.keys())
