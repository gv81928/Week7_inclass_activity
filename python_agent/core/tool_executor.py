from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Callable, TypeVar

from python_agent.models import ToolEvent

T = TypeVar("T")


class ToolExecutor:
    def __init__(self) -> None:
        self.events: list[ToolEvent] = []

    def run(
        self,
        tool: str,
        input_data: dict[str, Any],
        runner: Callable[[], T],
        summarize: Callable[[T], str],
    ) -> T:
        result = runner()
        self.events.append(
            ToolEvent(
                tool=tool,
                input=input_data,
                output_summary=summarize(result),
                timestamp=datetime.now(tz=timezone.utc).isoformat(),
            )
        )
        return result
