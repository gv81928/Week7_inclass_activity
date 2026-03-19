# Personalized GitHub Repository Agent

An AI-powered CLI agent that reviews your repository changes, drafts and creates GitHub issues/PRs with human approval, and improves existing issues/PRs.

## Features

### ✅ Task 1: Review Changes

- Analyzes git diffs (current branch or commit range)
- Categorizes changes (feature, bugfix, refactor, docs, chore)
- Assesses risk level (low, medium, high)
- Identifies issues and improvements
- Decides: Create Issue → Create PR → No Action
- **Evidence-based justification** from diff analysis

### ✅ Task 2: Draft & Create Issue/PR

- **Two ways to draft:**
  1. From review results (automatically)
  2. From explicit instructions (e.g., "Create an issue for missing input validation")
- **Issue draft includes:**
  - Title
  - Problem description
  - Evidence
  - Acceptance criteria
  - Risk level
- **PR draft includes:**
  - Title
  - Summary
  - Files affected
  - Behavior change
  - Test plan
  - Risk level
- **Human approval required:** Full draft shown before creation
- Safe rejection with optional feedback

### ✅ Task 3: Improve Existing Issue/PR

- Identifies unclear/missing information
- Detects vague language
- Suggests better acceptance criteria
- **Critique first, then suggest improvements**
- Shows structured improved version for approval

## Design Patterns

### Planning

- `Planner` class creates step-by-step task plans
- Each step tracked with status (pending → done)
- Plan notes capture reasoning

### Tool Use

- `ToolExecutor` logs all tool invocations (git, GitHub, LLM)
- Each tool event records input, output summary, and timestamp
- Full audit trail of execution

### Reflection

- Confidence scoring (0-1 scale)
- Strengths and blind spots identified
- Next checks suggested for validation
- Helps understand limitations

### Multi-Agent Coordination

- **A2A Router:** Agent-to-agent message passing
- ReviewAgent → DraftCreateAgent → ImproveAgent pipelines
- Results passed as structured messages with timestamps
- **MCP Server:** Model Context Protocol adapter for GitHub tools
- Tool registry for standardized interface

## Installation

```bash
# Clone or copy this project
cd Week7_inclass_activity-1

# Install dependencies
npm install

# Copy and configure environment
cp .env.example .env
# Edit .env with your GitHub token and repository info
```

## Configuration

### Required: GitHub Integration

```bash
# .env file
GITHUB_TOKEN=ghp_xxxxxxxxxxxx          # PersonalAccessToken from https://github.com/settings/tokens
GITHUB_OWNER=your-username-or-org      # Repository owner
GITHUB_REPO=your-repo-name             # Repository name
GITHUB_BASE_BRANCH=main                # Base branch (default: main)
```

### Optional: LLM Provider

Default uses **heuristic mode** (local reasoning, no API calls).

For powered analysis with OpenAI:

```bash
# .env file
LLM_PROVIDER=openai                    # Switch to OpenAI
LLM_API_KEY=sk-xxxxxxxxxxxxxxxx        # Your OpenAI API key
LLM_MODEL=gpt-4o-mini                  # Model (or gpt-4, etc)
```

## Usage

### Build and Run

```bash
# Development mode (with file watching)
npm run dev review

# Production build
npm run build
npm start review

# Type checking
npm run check
```

### Task 1: Review Changes

```bash
# Review current uncommitted changes
repo-agent review

# Review specific commit range
repo-agent review --from abc123 --to def456

# Review last N commits
repo-agent review --from HEAD~3
```

**Output:**

- Execution plan (steps completed)
- Tools invoked (git diff, file reads, LLM calls)
- Change category, risk, decision
- Issues and improvements identified
- Evidence snippets from diff
- Justification with confidence

### Task 2: Draft & Create Issue/PR

```bash
# From explicit instruction
repo-agent draft "Create an issue for missing input validation in login API"

# Instruction examples:
repo-agent draft "Create a PR to refactor duplicated pricing logic"
repo-agent draft "Report a bug in the payment processing flow"
repo-agent draft "Document the new authentication module"

# Auto-approve (useful for testing/CI)
repo-agent draft "Create an issue" --auto-approve
```

**Workflow:**

1. Agent determines issue vs PR type
2. Generates title, body, criteria/files based on instruction
3. Shows complete draft formatted for review
4. Waits for explicit user approval
5. Creates on GitHub only if approved
6. Returns issue/PR URL

### Task 3: Improve Existing Issue/PR

```bash
# Improve GitHub issue #42
repo-agent improve issue 42

# Improve pull request #7
repo-agent improve pr 7

# Auto-approve (testing)
repo-agent improve issue 42 --auto-approve
```

**Workflow:**

1. Fetches issue/PR from GitHub
2. Performs detailed critique (identifies problems)
3. Proposes structured improvements
4. Shows both critique and improved version
5. Waits for approval
6. Updates on GitHub if approved

### Get Help

```bash
repo-agent help
repo-agent --help
repo-agent review --help
```

## Architecture

### Core Modules

```
src/
├── core/
│   ├── planner.ts        # Planning and step tracking
│   ├── toolExecutor.ts   # Tool invocation logging
│   ├── reflection.ts     # Reasoning confidence and gaps
│   ├── a2aRouter.ts      # Agent-to-agent communication
│   ├── mcpServer.ts      # Model Context Protocol adapter
│   └── approvalFlow.ts   # User approval prompts
├── agents/
│   ├── reviewChangesAgent.ts   # Review implementation
│   ├── reviewCommand.ts        # Review CLI command
│   ├── draftCreateAgent.ts     # Draft/create implementation
│   ├── draftCreateCommand.ts   # Draft/create CLI command
│   ├── improveAgent.ts         # Improve implementation
│   └── improveCommand.ts       # Improve CLI command
├── integrations/
│   ├── gitClient.ts      # Git operations (diff, files, etc)
│   └── githubClient.ts   # GitHub API (Octokit wrapper)
├── llm/
│   └── client.ts         # LLM backends (Heuristic, OpenAI)
└── types.ts              # TypeScript interfaces
```

### Key Types

```typescript
// Planning
interface PlanStep {
  id: number;
  title: string;
  status: "pending" | "done";
  notes?: string;
}

// Tool execution audit
interface ToolEvent {
  tool: string;
  input: Record<string, unknown>;
  outputSummary: string;
  timestamp: string;
}

// Reasoning transparency
interface ReflectionNote {
  confidence: number; // 0-1 scale
  strengths: string[]; // What went well
  blindSpots: string[]; // Limitations
  nextChecks: string[]; // Validation steps
}

// Draft types
interface IssueDraft {
  /* title, description, criteria */
}
interface PrDraft {
  /* title, summary, files, test plan */
}

// Agent-to-agent messages
interface A2AMessage {
  from: string;
  to: string;
  type: string;
  data: Record<string, unknown>;
  timestamp: string;
}
```

## Example Workflows

### Workflow 1: Review → Draft → Create

```bash
# 1. Review recent changes
repo-agent review --from HEAD~5

# Output shows: "feature branch, medium risk, create_pr recommended"

# 2. Draft PR based on review
repo-agent draft "Create a PR for the user auth refactor on my feature branch"

# 3. Approve draft at prompt

# 4. PR created on GitHub
```

### Workflow 2: Improve Existing Issue

```bash
# 1. View issue on GitHub
# Title: "Fix login bug"
# Body: "Login doesn't work sometimes. Need to fix."

# 2. Improve the issue
repo-agent improve issue 123

# 3. Agent shows:
#    CRITIQUE:
#    - Missing: Steps to reproduce
#    - Vague: "doesn't work sometimes" → when?
#    - Gap: No acceptance criteria
#
#    IMPROVED:
#    - Clear reproducible steps
#    - Specific conditions
#    - Acceptance criteria with test plan

# 4. Approve improvement

# 5. Issue body updated on GitHub
```

### Workflow 3: CI/CD Integration

```bash
# Auto-approve for CI pipelines
repo-agent review
repo-agent draft "Automated findings from CI scan" --auto-approve
```

## Testing Without GitHub

All agents work in "local mode" without GitHub credentials:

```bash
# Works without GITHUB_TOKEN
repo-agent review --from HEAD~3

# Draft shows but won't create (gives warning)
repo-agent draft "Create an issue" --auto-approve

# Improve won't work (needs GitHub API)
```

## Heuristic Mode vs OpenAI Mode

### Heuristic (Default)

- ✅ No API key required
- ✅ No external dependencies
- ✅ Fast execution
- ❌ Simple pattern-based analysis
- ❌ Less nuanced reasoning

### OpenAI (Optional)

- ✅ Sophisticated analysis
- ✅ Better understanding of context
- ✅ Generates high-quality drafts
- ❌ Requires API key and internet
- ❌ Costs money per API call

Choose mode by setting `LLM_PROVIDER` env var.

## Development

### Build and Test

```bash
# TypeScript type checking
npm run check

# Build to dist/
npm run build

# Run directly (with tsx)
npm run dev -- review --help

# Run compiled version
npm start -- review --help
```

### Project Structure

- **CLI entry point:** [src/index.ts](src/index.ts)
- **Review agent:** [src/agents/reviewChangesAgent.ts](src/agents/reviewChangesAgent.ts)
- **Draft/create agent:** [src/agents/draftCreateAgent.ts](src/agents/draftCreateAgent.ts)
- **Improve agent:** [src/agents/improveAgent.ts](src/agents/improveAgent.ts)

## Best Practices

1. **Always review drafts:** Never use `--auto-approve` in production
2. **Commit before review:** Work with committed changes, not staging
3. **Check evidence:** Look at the evidence snippets in review output
4. **Validate improvements:** Compare old vs new before accepting
5. **Use GitHub tokens:** Create a fine-grained PAT with minimal permissions

## Troubleshooting

### "Missing required env var: GITHUB_TOKEN"

- Solution: Set `GITHUB_TOKEN` in .env or environment
- Can still use for local review without token

### "No handler registered for agent"

- Solution: Check A2A router is properly initialized
- Verify agent names in message routing

### LLM Parse Errors

- Heuristic mode: Falls back to defaults gracefully
- OpenAI mode: Check API syntax and model availability

### Git operations fail

- Ensure `git` is in PATH and repo is initialized
- Check branch and commit references exist

## Future Enhancements

- [ ] Webhook triggers (GitHub events → auto-review)
- [ ] Custom LLM backends (Gemini, Claude, local LLMs)
- [ ] Issue templates per repository
- [ ] PR merge automations
- [ ] Slack/Teams integration for approvals
- [ ] Historical change patterns learning
- [ ] Multi-language diff support

## License

MIT

## Authors

Built as a comprehensive AI agent demonstrating Planning, Tool Use, Reflection, and Multi-Agent patterns.
