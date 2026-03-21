from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any, Literal

from dotenv import load_dotenv

from python_agent.agents.draft_create_agent import DraftCreateAgent
from python_agent.agents.improve_agent import ImproveAgent
from python_agent.agents.review_changes_agent import DecisionAgent, DiffAnalystAgent, ReviewChangesAgent
from python_agent.config import load_config
from python_agent.core.a2a_router import A2ARouter
from python_agent.core.approval_flow import request_approval
from python_agent.core.mcp_server import MCPServer
from python_agent.core.planner import Planner
from python_agent.core.tool_executor import ToolExecutor
from python_agent.integrations.git_client import GitClient
from python_agent.integrations.github_client import GitHubClient
from python_agent.llm.ollama_client import OllamaClient
from python_agent.models import DiffEvidence, Draft, IssueDraft, PrDraft, ReflectionNote, ReviewResult


def print_json(data: Any) -> None:
    print(json.dumps(data, indent=2, ensure_ascii=True))


def render_issue_body(draft: IssueDraft) -> str:
    evidence_lines = "\n".join(f"- {item}" for item in draft.evidence) or "- None provided"
    criteria_lines = "\n".join(f"- {item}" for item in draft.acceptance_criteria) or "- None provided"
    return (
        f"## Problem Description\n{draft.problem_description}\n\n"
        f"## Evidence\n{evidence_lines}\n\n"
        f"## Acceptance Criteria\n{criteria_lines}\n\n"
        f"## Risk Level\n{draft.risk_level}"
    )


def render_pr_body(draft: PrDraft) -> str:
    files_lines = "\n".join(f"- {item}" for item in draft.files_affected) or "- None provided"
    test_lines = "\n".join(f"- {item}" for item in draft.test_plan) or "- None provided"
    return (
        f"## Summary\n{draft.summary}\n\n"
        f"## Files Affected\n{files_lines}\n\n"
        f"## Behavior Change\n{draft.behavior_change}\n\n"
        f"## Test Plan\n{test_lines}\n\n"
        f"## Risk Level\n{draft.risk_level}"
    )


def ensure_parent(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)


def load_review(path: Path) -> ReviewResult:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return ReviewResult(
        category=raw["category"],
        risk=raw["risk"],
        decision=raw["decision"],
        summary=raw["summary"],
        issues=list(raw["issues"]),
        improvements=list(raw["improvements"]),
        evidence=[
            DiffEvidence(
                file=str(item.get("file", "n/a")),
                snippet=str(item.get("snippet", "")),
                rationale=str(item.get("rationale", "")),
            )
            for item in raw["evidence"]
        ],
        justification=raw["justification"],
        plan=[],
        tools=[],
        reflection=ReflectionNote(
            confidence=float(raw["reflection"].get("confidence", 0.5)),
            strengths=[str(x) for x in raw["reflection"].get("strengths", [])],
            blind_spots=[str(x) for x in raw["reflection"].get("blind_spots", [])],
            next_checks=[str(x) for x in raw["reflection"].get("next_checks", [])],
        ),
    )


def setup_runtime(repo_path: str = ".") -> tuple[
    Planner,
    ToolExecutor,
    A2ARouter,
    MCPServer,
    GitClient,
    GitHubClient | None,
    OllamaClient,
]:
    config = load_config()
    planner = Planner()
    tools = ToolExecutor()
    a2a = A2ARouter()
    mcp = MCPServer()
    git = GitClient(repo_path=repo_path)
    ollama = OllamaClient(base_url=config.ollama_base_url, model=config.ollama_model)

    mcp.register("git.diff", lambda from_ref=None, to_ref=None: git.diff(from_ref=from_ref, to_ref=to_ref))
    mcp.register(
        "git.changed_files",
        lambda from_ref=None, to_ref=None: git.changed_files(from_ref=from_ref, to_ref=to_ref),
    )
    mcp.register("git.read_file_head", lambda path, max_lines=120: git.read_file_head(path=path, max_lines=max_lines))
    mcp.register("git.current_branch", lambda: git.current_branch())

    github = None
    if config.github_token and config.github_owner and config.github_repo:
        github = GitHubClient(token=config.github_token, owner=config.github_owner, repo=config.github_repo)
        mcp.register("github.create_issue", lambda title, body: github.create_issue(title=title, body=body))
        mcp.register(
            "github.create_pr",
            lambda title, body, head, base: github.create_pr(title=title, body=body, head=head, base=base),
        )
        mcp.register("github.get_issue", lambda number: github.get_issue(number=number))
        mcp.register("github.get_pr", lambda number: github.get_pr(number=number))
        mcp.register("github.update_issue", lambda number, title, body: github.update_issue(number=number, title=title, body=body))
        mcp.register("github.update_pr", lambda number, title, body: github.update_pr(number=number, title=title, body=body))

    return planner, tools, a2a, mcp, git, github, ollama


def do_review(args: argparse.Namespace) -> None:
    planner, tools, a2a, mcp, _git, _github, ollama = setup_runtime(args.repo)
    analyst = DiffAnalystAgent(ollama_client=ollama)
    decider = DecisionAgent(ollama_client=ollama)
    agent = ReviewChangesAgent(planner=planner, tools=tools, mcp=mcp, a2a=a2a, analyst=analyst, decider=decider)

    result = agent.run(from_ref=args.from_ref, to_ref=args.to_ref)
    review_json = result.to_dict()

    if args.save:
        save_path = Path(args.save)
        ensure_parent(save_path)
        save_path.write_text(json.dumps(review_json, indent=2, ensure_ascii=True), encoding="utf-8")

    print_json(review_json)


def show_draft(draft: Draft) -> None:
    print("\n--- Draft Preview ---")
    print_json(draft.to_dict())
    print("--- End Draft ---\n")


def do_draft(args: argparse.Namespace) -> None:
    planner, tools, a2a, mcp, git, github, ollama = setup_runtime(args.repo)

    review: ReviewResult | None = None
    if args.from_review:
        review = load_review(Path(args.from_review))

    instruction = args.instruction or ""
    if not instruction and review is None:
        raise SystemExit("Provide instruction text or --from-review file.")
    if not instruction and review is not None:
        instruction = f"Draft from review decision: {review.decision}. Summary: {review.summary}"

    agent = DraftCreateAgent(planner=planner, tools=tools, a2a=a2a, ollama_client=ollama)
    result = agent.run(instruction=instruction, review=review)

    payload = result.to_dict()
    if args.save:
        save_path = Path(args.save)
        ensure_parent(save_path)
        save_path.write_text(json.dumps(payload, indent=2, ensure_ascii=True), encoding="utf-8")

    show_draft(result.draft)
    print_json({"plan": payload["plan"], "reflection": payload["reflection"]})

    if not args.create:
        return

    if github is None:
        raise SystemExit("GitHub env vars are missing. Set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO.")

    approved = bool(args.approve)
    if not approved:
        approved = request_approval("Create this draft on GitHub?")

    if not approved:
        print("Creation aborted safely. No GitHub resources created.")
        return

    if result.draft.type == "issue":
        body = render_issue_body(result.draft)
        created = tools.run(
            "mcp.github.create_issue",
            {"title": result.draft.title},
            lambda: mcp.call("github.create_issue", title=result.draft.title, body=body),
            lambda out: f"issue_number={out.get('number')}",
        )
        print_json({"created_issue": {"number": created.get("number"), "url": created.get("html_url")}})
    else:
        body = render_pr_body(result.draft)
        head_branch = args.head or tools.run(
            "mcp.git.current_branch",
            {},
            lambda: mcp.call("git.current_branch"),
            lambda out: f"branch={out}",
        )
        base_branch = args.base or load_config().github_base_branch
        created = tools.run(
            "mcp.github.create_pr",
            {"title": result.draft.title, "head": head_branch, "base": base_branch},
            lambda: mcp.call(
                "github.create_pr",
                title=result.draft.title,
                body=body,
                head=head_branch,
                base=base_branch,
            ),
            lambda out: f"pr_number={out.get('number')}",
        )
        print_json({"created_pr": {"number": created.get("number"), "url": created.get("html_url")}})


def do_improve(args: argparse.Namespace) -> None:
    planner, tools, a2a, mcp, _git, github, ollama = setup_runtime(args.repo)
    if github is None:
        raise SystemExit("GitHub env vars are missing. Set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO.")

    item_type: Literal["issue", "pr"] = args.item_type

    if item_type == "issue":
        current = tools.run(
            "mcp.github.get_issue",
            {"number": args.number},
            lambda: mcp.call("github.get_issue", number=args.number),
            lambda out: f"issue_title={out.get('title')}",
        )
    else:
        current = tools.run(
            "mcp.github.get_pr",
            {"number": args.number},
            lambda: mcp.call("github.get_pr", number=args.number),
            lambda out: f"pr_title={out.get('title')}",
        )

    title = str(current.get("title", ""))
    body = str(current.get("body", ""))

    agent = ImproveAgent(planner=planner, tools=tools, a2a=a2a, ollama_client=ollama)
    result = agent.run(item_type=item_type, title=title, body=body)

    print("\n--- Critique ---")
    print_json(
        {
            "missing_information": result.critique.missing_information,
            "vague_language": result.critique.vague_language,
            "acceptance_criteria_gaps": result.critique.acceptance_criteria_gaps,
        }
    )
    print("--- Improved Draft ---")
    print_json(result.improved.to_dict())
    print("--- End Improved Draft ---\n")

    if args.save:
        save_path = Path(args.save)
        ensure_parent(save_path)
        save_path.write_text(json.dumps(result.to_dict(), indent=2, ensure_ascii=True), encoding="utf-8")

    if not args.create:
        return

    approved = bool(args.approve)
    if not approved:
        approved = request_approval("Apply this improvement to GitHub?")

    if not approved:
        print("Update aborted safely. No GitHub resources modified.")
        return

    if item_type == "issue":
        assert isinstance(result.improved, IssueDraft)
        updated = tools.run(
            "mcp.github.update_issue",
            {"number": args.number, "title": result.improved.title},
            lambda: mcp.call(
                "github.update_issue",
                number=args.number,
                title=result.improved.title,
                body=render_issue_body(result.improved),
            ),
            lambda out: f"issue_number={out.get('number')}",
        )
        print_json({"updated_issue": {"number": updated.get("number"), "url": updated.get("html_url")}})
    else:
        assert isinstance(result.improved, PrDraft)
        updated = tools.run(
            "mcp.github.update_pr",
            {"number": args.number, "title": result.improved.title},
            lambda: mcp.call(
                "github.update_pr",
                number=args.number,
                title=result.improved.title,
                body=render_pr_body(result.improved),
            ),
            lambda out: f"pr_number={out.get('number')}",
        )
        print_json({"updated_pr": {"number": updated.get("number"), "url": updated.get("html_url")}})


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Personalized GitHub Repository Agent (Python + Ollama)")
    parser.add_argument("--repo", default=".", help="Repository path")
    subparsers = parser.add_subparsers(dest="command", required=True)

    review = subparsers.add_parser("review", help="Task 1: Review current changes or commit range")
    review.add_argument("--from-ref", dest="from_ref", help="Start commit/ref")
    review.add_argument("--to-ref", dest="to_ref", help="End commit/ref (default: working tree)")
    review.add_argument("--save", default=".repo-agent/last_review.json", help="Path to save review JSON")
    review.set_defaults(func=do_review)

    draft = subparsers.add_parser("draft", help="Task 2: Draft and optionally create issue/PR")
    draft.add_argument("instruction", nargs="?", help="Explicit instruction text")
    draft.add_argument("--from-review", help="Path to previous review JSON")
    draft.add_argument("--create", action="store_true", help="Create issue/PR on GitHub after approval")
    draft.add_argument("--approve", action="store_true", help="Explicitly approve create action")
    draft.add_argument("--head", help="Head branch for PR creation")
    draft.add_argument("--base", help="Base branch for PR creation")
    draft.add_argument("--save", default=".repo-agent/last_draft.json", help="Path to save draft JSON")
    draft.set_defaults(func=do_draft)

    improve = subparsers.add_parser("improve", help="Task 3: Improve existing issue/PR")
    improve.add_argument("item_type", choices=["issue", "pr"], help="Target type")
    improve.add_argument("number", type=int, help="Issue or PR number")
    improve.add_argument("--create", action="store_true", help="Apply rewrite on GitHub after approval")
    improve.add_argument("--approve", action="store_true", help="Explicitly approve apply action")
    improve.add_argument("--save", default=".repo-agent/last_improve.json", help="Path to save result JSON")
    improve.set_defaults(func=do_improve)

    return parser


def main() -> None:
    load_dotenv()
    parser = build_parser()
    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
