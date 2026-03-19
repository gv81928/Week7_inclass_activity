# Personalized GitHub Repository Agent

A sophisticated AI-powered CLI agent that reviews your code changes, drafts and creates GitHub issues/PRs, and improves existing issues/PRs—all with human-in-the-loop approval.

## ✨ What It Does

### 🔍 Task 1: Review Changes

Analyzes git diffs and categorizes changes automatically:

- **What changed:** Feature, bugfix, refactor, docs, chore
- **Risk assessment:** Low, medium, or high risk
- **Decision:** Create Issue, Create PR, or No Action
- **Evidence-based:** Shows actual diff snippets to justify decisions

### ✍️ Task 2: Draft & Create Issue/PR

Creates structured drafts from your instructions:

- **Flexible input:** From review results or explicit instructions
- **Rich drafts:** Includes title, body, acceptance criteria, test plans
- **Human approval:** Shows complete draft before creating anything
- **Safe:** Aborts gracefully if rejected

### 🎯 Task 3: Improve Existing Issue/PR

Enhances existing GitHub content:

- **Critique first:** Identifies missing info, vague language, gaps
- **Suggest improvements:** Provides structured, better version
- **Approval workflow:** Shows before/after for review
- **Safe updates:** Only applies changes if approved

## 🏗️ Architecture

Built with **Planning**, **Tool Use**, **Reflection**, and **Multi-Agent** patterns:

- **Planning:** Tracks steps, marks completion, records reasoning
- **Tool Use:** Logs all git/GitHub API calls with audit trail
- **Reflection:** Confidence scoring, identifies blind spots
- **A2A Communication:** Agents pass results to one another
- **MCP Support:** Model Context Protocol adapter for unified tool interface

## 🚀 Quick Start

```bash
# Install
npm install

# Review your changes
npm run dev review

# Draft an issue
npm run dev draft "Add validation to user signup"

# Improve an issue
npm run dev improve issue 42
```

See [QUICKSTART.md](QUICKSTART.md) for detailed setup and examples.

## 📋 Requirements Met

✅ **Task 1: Review Changes**

- Analyzes git diff / commit ranges
- Identifies issues and improvements
- Categorizes change (feature, bugfix, refactor, etc.)
- Assesses risk (low/medium/high)
- Decides: Issue vs PR vs No action
- **Evidence-based justification from diff**

✅ **Task 2: Draft & Create Issue/PR**

- Two drafting modes: From Review, From Instructions
- Issue draft: title, problem, evidence, criteria, risk
- PR draft: title, summary, files, behavior, test plan, risk
- Shows full draft for **human approval**
- Creates on GitHub only if approved
- Safe rejection with feedback

✅ **Task 3: Improve Issue/PR**

- Identifies unclear/missing information
- Detects vague language
- Spotlights acceptance criteria gaps
- **Critiques first**, then suggests improvements
- Shows improved version for approval

✅ **Bonus Patterns**

- Planning with step tracking
- Tool execution logging with audit trail
- Reflection on confidence and blind spots
- Agent-to-agent (A2A) communication
- MCP (Model Context Protocol) adapter

## 🧠 Design Patterns

### Planning Pattern

```typescript
const plan = planner.makePlan("review-changes", [
  "Extract diff and changed files",
  "Analyze change category and risk",
  "Identify issues and improvements",
  // ...
]);
planner.markDone(plan, "Extract diff", "3 files, 200 lines");
```

### Tool Use Pattern

```typescript
const result = await toolExecutor.run(
  "git-diff", // Tool name
  { from: "HEAD~3" }, // Input
  () => git.getDiff("HEAD~3"), // Function
  (d) => `${d.length} chars`, // Summarizer
);
// Events logged automatically
```

### Reflection Pattern

```typescript
const reflection = reflect(
  0.85, // Confidence 0-1
  ["Extracted diff", "Analyzed files"], // Strengths
  ["Risk is heuristic", "No code review"], // Blind spots
  ["Validate with user"], // Next checks
);
```

### Multi-Agent Pattern

```typescript
// Agent-to-agent communication
await a2a.send({
  from: "review-agent",
  to: "draft-agent",
  type: "review-complete",
  data: { result },
  timestamp: new Date().toISOString(),
});
```

## 📖 Documentation

- **[QUICKSTART.md](QUICKSTART.md)** — 5-minute setup and examples
- **[AGENT_DOCUMENTATION.md](AGENT_DOCUMENTATION.md)** — Full reference, architecture, development

## 🛠️ Commands

```bash
# Build and run
npm install
npm run build
npm start review

# Development with hot reload
npm run dev review
npm run dev draft "Create an issue"
npm run dev improve issue 42

# Type checking
npm run check

# Get help
npm start help
```

## ⚙️ Configuration

Create `.env` (or copy from `.env.example`):

```bash
# GitHub integration (optional but recommended)
GITHUB_TOKEN=ghp_xxxxxxxxxxxx
GITHUB_OWNER=your-username
GITHUB_REPO=your-repo
GITHUB_BASE_BRANCH=main

# LLM (optional, defaults to heuristic mode)
LLM_PROVIDER=openai              # or "heuristic" (default)
LLM_API_KEY=sk-xxxxx             # Required if using openai
LLM_MODEL=gpt-4o-mini
```

## 📚 Implementation Details

### Core Modules

- `src/core/` — Planning, tool execution, reflection, A2A, MCP
- `src/agents/` — Review, Draft/Create, and Improve agents + CLI commands
- `src/integrations/` — Git and GitHub clients
- `src/llm/` — LLM clients (heuristic and OpenAI)

### No External LLM Required

The agent works in **Heuristic Mode** by default—uses local pattern-based reasoning without calling external APIs. Switch to OpenAI mode for more sophisticated analysis.

## 💡 Example Workflows

### Review & Create PR

```bash
# 1. Analyze changes
npm run dev review --from main

# Output: "feature, low risk → create_pr recommended"

# 2. Draft the PR
npm run dev draft "Create a PR for the new auth refactor"

# 3. Approve at prompt
# PR created on GitHub
```

### Improve an Issue

```bash
# 1. Improve issue #5
npm run dev improve issue 5

# Shows critique (missing steps, vague language, gaps)
# Shows improved version with better structure

# 2. Approve
# Issue body updated on GitHub
```

## 📊 Output Examples

See [QUICKSTART.md](QUICKSTART.md#understanding-the-output) for detailed command output samples.

## 🔒 Privacy & Security

- ✅ No data sent to external services (unless using OpenAI LLM)
- ✅ Reviews run locally on your machine
- ✅ GitHub operations use your token (create `.env` locally)
- ✅ Full audit trail of all operations

## 🚦 Status

✅ **Ready to use** — All three tasks implemented and tested

## 📝 License

MIT

## 🤝 Contributing

See [AGENT_DOCUMENTATION.md](AGENT_DOCUMENTATION.md#future-enhancements) for planned features.
