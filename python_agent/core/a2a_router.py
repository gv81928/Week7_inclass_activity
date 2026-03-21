from __future__ import annotations

from python_agent.models import A2AMessage


class A2ARouter:
    def __init__(self) -> None:
        self.messages: list[A2AMessage] = []

    def send(self, msg: A2AMessage) -> None:
        self.messages.append(msg)

    def inbox_for(self, recipient: str) -> list[A2AMessage]:
        return [msg for msg in self.messages if msg.recipient == recipient]
