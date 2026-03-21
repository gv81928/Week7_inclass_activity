from __future__ import annotations

from python_agent.models import PlanStep


class Planner:
    def __init__(self) -> None:
        self._next_id = 1

    def make_plan(self, task_name: str, steps: list[str]) -> list[PlanStep]:
        result: list[PlanStep] = []
        for step in steps:
            result.append(PlanStep(id=self._next_id, title=f"{task_name}: {step}"))
            self._next_id += 1
        return result

    def mark_done(self, plan: list[PlanStep], title_contains: str, notes: str | None = None) -> None:
        for step in plan:
            if step.status == "pending" and title_contains in step.title:
                step.status = "done"
                step.notes = notes
                return
