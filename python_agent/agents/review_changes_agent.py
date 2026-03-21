from __future__ import annotations

import json
from typing import Any

from python_agent.core.a2a_router import A2ARouter
from python_agent.core.mcp_server import MCPServer
from python_agent.core.planner import Planner
from python_agent.core.reflection import reflect
from python_agent.core.tool_executor import ToolExecutor
from python_agent.models import A2AMessage, DiffEvidence, ReviewResult


class DiffAnalystAgent:
    def __init__(self, ollama_client: Any) -> None:
        self.ollama_client = ollama_client

    def analyze(self, diff: str, changed_files: list[str], file_samples: dict[str, str]) -> dict[str, Any]:
        prompt = (
            "Analyze this git diff and file samples. Respond as JSON with keys: "
            "category(feature|bugfix|refactor|docs|chore|unknown), risk(low|medium|high), "
            "summary, issues(array), improvements(array), evidence(array of objects with file,snippet,rationale).\n\n"
            f"Changed files: {json.dumps(changed_files)}\n\n"
            f"File samples: {json.dumps(file_samples)}\n\n"
            f"Diff:\n{diff[:12000]}"
        )
        return self.ollama_client.complete_json(prompt)


class DecisionAgent:
    def __init__(self, ollama_client: Any) -> None:
        self.ollama_client = ollama_client

    def decide(self, analysis: dict[str, Any]) -> dict[str, str]:
        prompt = (
            "Given this review analysis, choose one decision as JSON with keys: "
            "decision(create_issue|create_pr|no_action), justification.\n\n"
            f"Analysis: {json.dumps(analysis)}"
        )
        result = self.ollama_client.complete_json(prompt)
        return {
            "decision": str(result.get("decision", "no_action")),
            "justification": str(result.get("justification", "Insufficient evidence for automated action.")),
        }


class ReviewChangesAgent:
    def __init__(
        self,
        planner: Planner,
        tools: ToolExecutor,
        mcp: MCPServer,
        a2a: A2ARouter,
        analyst: DiffAnalystAgent,
        decider: DecisionAgent,
    ) -> None:
        self.planner = planner
        self.tools = tools
        self.mcp = mcp
        self.a2a = a2a
        self.analyst = analyst
        self.decider = decider

    def run(self, from_ref: str | None = None, to_ref: str | None = None) -> ReviewResult:
        plan = self.planner.make_plan(
            "review-changes",
            [
                "Collect git diff and changed files",
                "Read changed file samples for evidence",
                "Analyze change category and risk",
                "Decide recommended action",
                "Reflect on confidence and blind spots",
            ],
        )

        diff = self.tools.run(
            "mcp.git.diff",
            {"from_ref": from_ref, "to_ref": to_ref},
            lambda: self.mcp.call("git.diff", from_ref=from_ref, to_ref=to_ref),
            lambda out: f"diff_length={len(out)}",
        )
        changed_files = self.tools.run(
            "mcp.git.changed_files",
            {"from_ref": from_ref, "to_ref": to_ref},
            lambda: self.mcp.call("git.changed_files", from_ref=from_ref, to_ref=to_ref),
            lambda out: f"files={len(out)}",
        )
        self.planner.mark_done(plan, "Collect git diff", f"{len(changed_files)} files")

        file_samples: dict[str, str] = {}
        for file in changed_files[:8]:
            sample = self.tools.run(
                "mcp.git.read_file_head",
                {"path": file},
                lambda file=file: self.mcp.call("git.read_file_head", path=file, max_lines=60),
                lambda out: f"sample_lines={len(out.splitlines())}",
            )
            file_samples[file] = sample
        self.planner.mark_done(plan, "Read changed file samples", f"sampled={len(file_samples)}")

        try:
            analysis = self.analyst.analyze(diff, changed_files, file_samples)
        except Exception:
            analysis = {
                "category": "unknown",
                "risk": "medium",
                "summary": "Unable to parse model output reliably. Falling back to heuristic review.",
                "issues": ["Model output parse failure during analysis"],
                "improvements": ["Retry with clearer context"],
                "evidence": [
                    {
                        "file": changed_files[0] if changed_files else "n/a",
                        "snippet": diff[:400],
                        "rationale": "Heuristic fallback uses first diff block",
                    }
                ],
            }

        self.a2a.send(
            A2AMessage(
                sender="diff-analyst-agent",
                recipient="decision-agent",
                message_type="analysis-ready",
                payload={"analysis": analysis},
            )
        )
        self.planner.mark_done(plan, "Analyze change category", str(analysis.get("category", "unknown")))

        decision_data = self.decider.decide(analysis)
        self.planner.mark_done(plan, "Decide recommended action", decision_data.get("decision", "no_action"))

        evidence: list[DiffEvidence] = []
        for item in analysis.get("evidence", [])[:5]:
            evidence.append(
                DiffEvidence(
                    file=str(item.get("file", "n/a")),
                    snippet=str(item.get("snippet", ""))[:400],
                    rationale=str(item.get("rationale", "")),
                )
            )

        if not evidence and changed_files:
            evidence.append(
                DiffEvidence(
                    file=changed_files[0],
                    snippet=diff[:300],
                    rationale="Fallback evidence extracted directly from git diff.",
                )
            )

        reflection = reflect(
            confidence=0.82 if len(changed_files) > 0 else 0.5,
            strengths=["Used git diff", "Used file reads for evidence", "Produced explicit decision"],
            blind_spots=["Runtime behavior not executed", "Model output may be imperfect"],
            next_checks=["Run tests", "Validate recommendation with maintainer"],
        )
        self.planner.mark_done(plan, "Reflect on confidence", f"confidence={reflection.confidence}")

        return ReviewResult(
            category=str(analysis.get("category", "unknown")),
            risk=str(analysis.get("risk", "medium")),
            decision=str(decision_data.get("decision", "no_action")),
            summary=str(analysis.get("summary", "No summary generated.")),
            issues=[str(x) for x in analysis.get("issues", [])],
            improvements=[str(x) for x in analysis.get("improvements", [])],
            evidence=evidence,
            justification=decision_data.get("justification", "No justification generated."),
            plan=plan,
            tools=self.tools.events.copy(),
            reflection=reflection,
        )
