#!/usr/bin/env node

import { Command } from "commander";
import { ReviewCommand } from "./agents/reviewCommand.js";
import { DraftCreateCommand } from "./agents/draftCreateCommand.js";
import { ImproveCommand } from "./agents/improveCommand.js";

const program = new Command();

program
  .name("repo-agent")
  .description("AI agent for reviewing changes and managing GitHub issues/PRs")
  .version("1.0.0");

// Task 1: Review changes
program
  .command("review")
  .description("Review repository changes and suggest actions")
  .option("--from <commit>", "Review from commit")
  .option("--to <commit>", "Review to commit (default: HEAD)")
  .action(async (options) => {
    const cmd = new ReviewCommand();
    await cmd.execute(options.from, options.to);
  });

// Task 2: Draft and create issue/PR
program
  .command("draft <instruction...>")
  .description("Draft and create an issue or PR from instructions")
  .option("--auto-approve", "Skip approval prompt (for testing)")
  .action(async (instruction, options) => {
    const cmd = new DraftCreateCommand();
    await cmd.execute(instruction.join(" "), options.autoApprove);
  });

// Task 3: Improve existing issue/PR
program
  .command("improve <type> <number>")
  .description("Improve an existing issue or PR (type: issue|pr, number: issue/PR #)")
  .option("--auto-approve", "Skip approval prompt (for testing)")
  .action(async (type, number, options) => {
    if (!["issue", "pr"].includes(type)) {
      console.error("Type must be 'issue' or 'pr'");
      process.exit(1);
    }
    const cmd = new ImproveCommand();
    await cmd.execute(parseInt(number, 10), type as "issue" | "pr", options.autoApprove);
  });

// Help
program
  .command("help")
  .description("Show help and examples")
  .action(() => {
    console.log(`
GitHub Personalized Repo Agent
================================

EXAMPLES:

1. Review changes in current branch:
   $ repo-agent review
   
2. Review range of commits:
   $ repo-agent review --from abc123 --to def456

3. Draft issue from instruction:
   $ repo-agent draft "Create an issue for missing input validation in login API"
   
4. Draft PR from instruction:
   $ repo-agent draft "Create a PR to refactor duplicated pricing logic"

5. Improve existing issue:
   $ repo-agent improve issue 42
   
6. Improve existing PR:
   $ repo-agent improve pr 7

ENVIRONMENT VARIABLES:

Required for GitHub integration:
  GITHUB_TOKEN       - GitHub personal access token
  GITHUB_OWNER       - Repository owner
  GITHUB_REPO        - Repository name
  GITHUB_BASE_BRANCH - Base branch (default: main)

Optional for LLM:
  LLM_PROVIDER       - Provider type (heuristic|openai, default: heuristic)
  LLM_API_KEY        - API key for OpenAI (if using openai provider)
  LLM_BASE_URL       - LLM base URL (default: https://api.openai.com/v1)
  LLM_MODEL          - Model name (default: gpt-4o-mini)

MODES:

- Heuristic Mode (default): Uses local reasoning without calling external LLMs
- OpenAI Mode: Calls OpenAI API for analysis (requires LLM_API_KEY)

Copy .env.example to .env and configure for GitHub integration.
    `);
  });

program.parse(process.argv);

if (process.argv.length < 3) {
  program.help();
}
