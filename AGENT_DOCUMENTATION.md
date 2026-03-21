# Agent Documentation

## Overview

The Python agent is built with four explicit patterns:

1. Planning
2. Tool Use
3. Reflection
4. Multi-agent coordination

It also uses:

- MCP-style tool routing via `MCPServer`
- A2A communication via `A2ARouter`
- Ollama (`llama3:latest`) for structured generation

## Task Coverage

### Task 1: Review Changes

Implemented in `python_agent/agents/review_changes_agent.py`.

- Inputs: working tree diff or commit range (`--from-ref`, `--to-ref`)
- Evidence: git diff + file reads (`git.read_file_head`)
- Outputs: category, risk, decision, issues, improvements, evidence, justification
- Decision options: `create_issue`, `create_pr`, `no_action`

### Task 2: Draft and Create Issue/PR

Implemented in `python_agent/agents/draft_create_agent.py` and `python_agent/main.py`.

Drafting sources:

- Explicit instruction
- Previous review output (`--from-review`)

Issue draft fields:

- title
- problem description
- evidence
- acceptance criteria
- risk level

PR draft fields:

- title
- summary
- files affected
- behavior change
- test plan
- risk level

Human approval:

- Full draft is shown before any GitHub create action
- If rejected, action aborts safely

### Task 3: Improve Existing Issue/PR

Implemented in `python_agent/agents/improve_agent.py` and `python_agent/main.py`.

Flow:

1. Critique current issue/PR (missing info, vague language, criteria gaps)
2. Generate improved structured rewrite
3. Show critique first, then improved version
4. Request explicit approval before GitHub update

## MCP and A2A

### MCP

`python_agent/core/mcp_server.py` is the tool gateway. Git/GitHub operations are registered as MCP tools and invoked via `mcp.call(...)`.

### A2A

`python_agent/core/a2a_router.py` records messages between sub-agents:

- review: analyst -> decision agent
- draft: draft agent -> creation workflow
- improve: improve agent -> editor workflow

## Ollama Integration

`python_agent/llm/ollama_client.py` calls:

- `POST /api/generate`
- model: `llama3:latest` (default via `.env`)

Environment variables:

- `OLLAMA_BASE_URL` default `http://localhost:11434`
- `OLLAMA_MODEL` default `llama3:latest`

## Important Files

- `python_agent/main.py`
- `python_agent/agents/review_changes_agent.py`
- `python_agent/agents/draft_create_agent.py`
- `python_agent/agents/improve_agent.py`
- `python_agent/core/mcp_server.py`
- `python_agent/core/a2a_router.py`
- `python_agent/core/planner.py`
- `python_agent/core/tool_executor.py`
- `python_agent/core/reflection.py`
