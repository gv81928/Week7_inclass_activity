# Personalized GitHub Repository Agent (Python + Ollama)

This project provides a personalized AI agent that can:

1. Review repository code changes (current branch diff or commit range)
2. Draft and create GitHub Issues/PRs with explicit human approval
3. Improve existing GitHub Issues/PRs by critiquing first, then rewriting

The implementation uses:

- Planning pattern
- Tool-use pattern
- Reflection pattern
- Multi-agent pattern
- MCP-style tool routing
- A2A agent-to-agent communication
- Ollama model `llama3:latest`

## Requirements

- Python 3.10+
- Ollama installed and running
- Model pulled locally:

```bash
ollama pull llama3:latest
```

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Set GitHub credentials in `.env` if you want create/update operations:

```bash
GITHUB_TOKEN=ghp_xxx
GITHUB_OWNER=your-org-or-user
GITHUB_REPO=your-repo
GITHUB_BASE_BRANCH=main
```

## Run

```bash
python -m python_agent --help
```

## Task 1: Review Changes

Review working-tree changes:

```bash
python -m python_agent review
```

Review commit range:

```bash
python -m python_agent review --from-ref HEAD~3 --to-ref HEAD
```

This command outputs:

- category (`feature`, `bugfix`, `refactor`, etc.)
- risk (`low`, `medium`, `high`)
- decision (`create_issue`, `create_pr`, `no_action`)
- evidence extracted from git diff and file reads
- justification tied to evidence

The JSON is saved by default to `.repo-agent/last_review.json`.

## Task 2: Draft and Create Issue/PR

Draft from explicit instruction:

```bash
python -m python_agent draft "Create an issue for missing input validation in login API"
```

Draft from a review result:

```bash
python -m python_agent draft --from-review .repo-agent/last_review.json
```

Create on GitHub (approval required):

```bash
python -m python_agent draft "Create a PR to refactor duplicated pricing logic" --create
```

The full draft is always shown before creation.

- If approved: resource is created
- If rejected: action is aborted safely

## Task 3: Improve Existing Issue/PR

Improve an issue:

```bash
python -m python_agent improve issue 42
```

Improve a PR:

```bash
python -m python_agent improve pr 7
```

Apply improvement to GitHub (approval required):

```bash
python -m python_agent improve issue 42 --create
```

Flow is always:

1. Critique missing/vague/gap areas first
2. Generate improved structured version
3. Ask for explicit approval before update

## Architecture Notes

### Planning

Each task creates a plan and marks progress step-by-step.

### Tool Use

All git/GitHub operations are executed and logged through tool execution wrappers.

### Reflection

Each task records confidence, strengths, blind spots, and next checks.

### Multi-agent + A2A

The review flow uses separate analyst and decision agents connected via A2A messages.

### MCP

A lightweight MCP-style registry (`MCPServer`) is used as the unified routing layer for tools.

## Key Files

- `python_agent/main.py`: CLI entrypoint
- `python_agent/agents/review_changes_agent.py`: Task 1
- `python_agent/agents/draft_create_agent.py`: Task 2
- `python_agent/agents/improve_agent.py`: Task 3
- `python_agent/core/mcp_server.py`: MCP-style tool router
- `python_agent/core/a2a_router.py`: Agent-to-agent message bus
- `python_agent/llm/ollama_client.py`: Ollama integration (default `llama3:latest`)
