from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any, Literal

RiskLevel = Literal["low", "medium", "high"]
ChangeCategory = Literal["feature", "bugfix", "refactor", "docs", "chore", "unknown"]
ReviewDecision = Literal["create_issue", "create_pr", "no_action"]


@dataclass
class PlanStep:
    id: int
    title: str
    status: Literal["pending", "done"] = "pending"
    notes: str | None = None


@dataclass
class ToolEvent:
    tool: str
    input: dict[str, Any]
    output_summary: str
    timestamp: str


@dataclass
class ReflectionNote:
    confidence: float
    strengths: list[str]
    blind_spots: list[str]
    next_checks: list[str]


@dataclass
class DiffEvidence:
    file: str
    snippet: str
    rationale: str


@dataclass
class ReviewResult:
    category: ChangeCategory
    risk: RiskLevel
    decision: ReviewDecision
    summary: str
    issues: list[str]
    improvements: list[str]
    evidence: list[DiffEvidence]
    justification: str
    plan: list[PlanStep]
    tools: list[ToolEvent]
    reflection: ReflectionNote

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class IssueDraft:
    type: Literal["issue"]
    title: str
    problem_description: str
    evidence: list[str]
    acceptance_criteria: list[str]
    risk_level: RiskLevel

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


@dataclass
class PrDraft:
    type: Literal["pr"]
    title: str
    summary: str
    files_affected: list[str]
    behavior_change: str
    test_plan: list[str]
    risk_level: RiskLevel

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


Draft = IssueDraft | PrDraft


@dataclass
class DraftingResult:
    draft: Draft
    plan: list[PlanStep]
    tools: list[ToolEvent]
    reflection: ReflectionNote

    def to_dict(self) -> dict[str, Any]:
        return {
            "draft": self.draft.to_dict(),
            "plan": [asdict(x) for x in self.plan],
            "tools": [asdict(x) for x in self.tools],
            "reflection": asdict(self.reflection),
        }


@dataclass
class CritiqueResult:
    missing_information: list[str]
    vague_language: list[str]
    acceptance_criteria_gaps: list[str]


@dataclass
class ImprovementResult:
    critique: CritiqueResult
    improved: Draft
    plan: list[PlanStep]
    tools: list[ToolEvent]
    reflection: ReflectionNote

    def to_dict(self) -> dict[str, Any]:
        return {
            "critique": asdict(self.critique),
            "improved": self.improved.to_dict(),
            "plan": [asdict(x) for x in self.plan],
            "tools": [asdict(x) for x in self.tools],
            "reflection": asdict(self.reflection),
        }


@dataclass
class A2AMessage:
    sender: str
    recipient: str
    message_type: str
    payload: dict[str, Any]
