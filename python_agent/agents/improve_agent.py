from __future__ import annotations

import json
from typing import Any, Literal

from python_agent.core.a2a_router import A2ARouter
from python_agent.core.planner import Planner
from python_agent.core.reflection import reflect
from python_agent.core.tool_executor import ToolExecutor
from python_agent.models import A2AMessage, CritiqueResult, ImprovementResult, IssueDraft, PrDraft


class ImproveAgent:
    def __init__(
        self,
        planner: Planner,
        tools: ToolExecutor,
        a2a: A2ARouter,
        ollama_client: Any,
    ) -> None:
        self.planner = planner
        self.tools = tools
        self.a2a = a2a
        self.ollama_client = ollama_client

    def run(self, item_type: Literal["issue", "pr"], title: str, body: str) -> ImprovementResult:
        plan = self.planner.make_plan(
            "improve-existing",
            [
                "Critique current content",
                "Generate improved structured rewrite",
                "Send critique and draft via A2A",
                "Reflect on improvement quality",
            ],
        )

        critique_prompt = (
            "Critique the following GitHub content and return JSON with keys: "
            "missing_information(array), vague_language(array), acceptance_criteria_gaps(array).\n"
            f"Type: {item_type}\n"
            f"Title: {title}\n"
            f"Body: {body}"
        )
        try:
            critique_data = self.ollama_client.complete_json(critique_prompt)
        except Exception:
            critique_data = {
                "missing_information": ["Clear scope statement"],
                "vague_language": ["Replace words like 'better' with measurable outcomes"],
                "acceptance_criteria_gaps": ["No explicit success checklist"],
            }

        critique = CritiqueResult(
            missing_information=[str(x) for x in critique_data.get("missing_information", [])],
            vague_language=[str(x) for x in critique_data.get("vague_language", [])],
            acceptance_criteria_gaps=[str(x) for x in critique_data.get("acceptance_criteria_gaps", [])],
        )
        self.planner.mark_done(plan, "Critique current content", "critique completed")

        improve_prompt = (
            "Rewrite this GitHub content using the critique. Return JSON.\n"
            "If type is issue, keys: title, problem_description, evidence(array), acceptance_criteria(array), risk_level.\n"
            "If type is pr, keys: title, summary, files_affected(array), behavior_change, test_plan(array), risk_level.\n"
            f"Type: {item_type}\n"
            f"Title: {title}\n"
            f"Body: {body}\n"
            f"Critique: {json.dumps(critique_data)}"
        )

        try:
            improved_data = self.ollama_client.complete_json(improve_prompt)
        except Exception:
            improved_data = {
                "title": title,
                "problem_description": body,
                "evidence": ["Original text reviewed by improve agent"],
                "acceptance_criteria": ["Measurable and testable criteria added"],
                "risk_level": "medium",
            }

        if item_type == "pr":
            improved = PrDraft(
                type="pr",
                title=str(improved_data.get("title", title)),
                summary=str(improved_data.get("summary", body)),
                files_affected=[str(x) for x in improved_data.get("files_affected", [])],
                behavior_change=str(improved_data.get("behavior_change", "Clarifies expected behavior outcomes.")),
                test_plan=[str(x) for x in improved_data.get("test_plan", ["Run regression test suite"])],
                risk_level=str(improved_data.get("risk_level", "medium")),
            )
        else:
            improved = IssueDraft(
                type="issue",
                title=str(improved_data.get("title", title)),
                problem_description=str(improved_data.get("problem_description", body)),
                evidence=[str(x) for x in improved_data.get("evidence", [])],
                acceptance_criteria=[str(x) for x in improved_data.get("acceptance_criteria", [])],
                risk_level=str(improved_data.get("risk_level", "medium")),
            )

        self.planner.mark_done(plan, "Generate improved structured rewrite", item_type)

        self.a2a.send(
            A2AMessage(
                sender="improve-agent",
                recipient="editor-agent",
                message_type="critique-and-rewrite-ready",
                payload={
                    "critique": {
                        "missing_information": critique.missing_information,
                        "vague_language": critique.vague_language,
                        "acceptance_criteria_gaps": critique.acceptance_criteria_gaps,
                    },
                    "improved": improved.to_dict(),
                },
            )
        )
        self.planner.mark_done(plan, "Send critique and draft via A2A", "a2a critique-and-rewrite-ready")

        reflection = reflect(
            confidence=0.8,
            strengths=["Critique-first flow enforced", "Structured rewrite generated"],
            blind_spots=["Project-specific conventions may still be missing"],
            next_checks=["User review tone and scope", "Apply only after approval"],
        )
        self.planner.mark_done(plan, "Reflect on improvement quality", f"confidence={reflection.confidence}")

        return ImprovementResult(
            critique=critique,
            improved=improved,
            plan=plan,
            tools=self.tools.events.copy(),
            reflection=reflection,
        )
