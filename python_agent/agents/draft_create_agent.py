from __future__ import annotations

import json
from typing import Any

from python_agent.core.a2a_router import A2ARouter
from python_agent.core.planner import Planner
from python_agent.core.reflection import reflect
from python_agent.core.tool_executor import ToolExecutor
from python_agent.models import A2AMessage, DraftingResult, IssueDraft, PrDraft, ReviewResult


class DraftCreateAgent:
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

    def run(self, instruction: str, review: ReviewResult | None = None) -> DraftingResult:
        plan = self.planner.make_plan(
            "draft-create",
            [
                "Classify drafting target (issue or pr)",
                "Generate structured draft",
                "Share draft context with creation workflow",
                "Reflect on draft quality",
            ],
        )

        type_prompt = (
            "Classify whether this should be an issue or pull request. Return JSON: {\"type\":\"issue|pr\"}.\n"
            f"Instruction: {instruction}\n"
            f"Review decision: {review.decision if review else 'n/a'}"
        )
        try:
            classification = self.ollama_client.complete_json(type_prompt)
            draft_type = str(classification.get("type", "issue")).lower()
        except Exception:
            lowered = instruction.lower()
            draft_type = "pr" if "pr" in lowered or "pull request" in lowered or "refactor" in lowered else "issue"

        self.planner.mark_done(plan, "Classify drafting target", draft_type)

        context_blob = {
            "instruction": instruction,
            "review": review.to_dict() if review else None,
        }

        if draft_type == "pr":
            draft_prompt = (
                "Create a pull request draft as JSON with keys: "
                "title, summary, files_affected(array), behavior_change, test_plan(array), risk_level(low|medium|high).\n"
                f"Context: {json.dumps(context_blob)}"
            )
            try:
                generated = self.ollama_client.complete_json(draft_prompt)
            except Exception:
                generated = {
                    "title": "Refactor repository logic for clarity",
                    "summary": instruction,
                    "files_affected": [],
                    "behavior_change": "Improves maintainability; expected no external behavior changes.",
                    "test_plan": ["Run unit tests", "Perform regression checks"],
                    "risk_level": "medium",
                }

            draft = PrDraft(
                type="pr",
                title=str(generated.get("title", "Repository Improvements")),
                summary=str(generated.get("summary", instruction)),
                files_affected=[str(x) for x in generated.get("files_affected", [])],
                behavior_change=str(generated.get("behavior_change", "See summary.")),
                test_plan=[str(x) for x in generated.get("test_plan", ["Run relevant tests"] )],
                risk_level=str(generated.get("risk_level", "medium")),
            )
        else:
            draft_prompt = (
                "Create a GitHub issue draft as JSON with keys: "
                "title, problem_description, evidence(array), acceptance_criteria(array), risk_level(low|medium|high).\n"
                f"Context: {json.dumps(context_blob)}"
            )
            try:
                generated = self.ollama_client.complete_json(draft_prompt)
            except Exception:
                generated = {
                    "title": "Issue: Improve repository quality",
                    "problem_description": instruction,
                    "evidence": ["Needs structured follow-up based on review"],
                    "acceptance_criteria": ["Reproduce issue", "Implement fix", "Add regression test"],
                    "risk_level": "medium",
                }

            draft = IssueDraft(
                type="issue",
                title=str(generated.get("title", "Repository Issue")),
                problem_description=str(generated.get("problem_description", instruction)),
                evidence=[str(x) for x in generated.get("evidence", [])],
                acceptance_criteria=[str(x) for x in generated.get("acceptance_criteria", [])],
                risk_level=str(generated.get("risk_level", "medium")),
            )

        self.planner.mark_done(plan, "Generate structured draft", draft.type)

        self.a2a.send(
            A2AMessage(
                sender="draft-create-agent",
                recipient="creation-agent",
                message_type="draft-ready",
                payload={"draft": draft.to_dict()},
            )
        )
        self.planner.mark_done(plan, "Share draft context", "a2a draft-ready")

        reflection = reflect(
            confidence=0.84,
            strengths=["Structured required fields", "Mapped instruction to deliverable"],
            blind_spots=["May need maintainer-specific tone edits"],
            next_checks=["User approve or reject", "Validate repo conventions"],
        )
        self.planner.mark_done(plan, "Reflect on draft quality", f"confidence={reflection.confidence}")

        return DraftingResult(draft=draft, plan=plan, tools=self.tools.events.copy(), reflection=reflection)
