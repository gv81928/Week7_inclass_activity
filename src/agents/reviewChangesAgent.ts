import { Planner } from "../core/planner.js";
import { ToolExecutor } from "../core/toolExecutor.js";
import { reflect } from "../core/reflection.js";
import { GitClient } from "../integrations/gitClient.js";
import { getLlmClient } from "../llm/client.js";
import {
  ReviewResult,
  ChangeCategory,
  RiskLevel,
  ReviewDecision,
} from "../types.js";

export class ReviewChangesAgent {
  private planner = new Planner();
  private toolExecutor = new ToolExecutor();
  private git = new GitClient();
  private llm = getLlmClient();

  async reviewChanges(
    fromCommit?: string,
    toCommit?: string,
  ): Promise<ReviewResult> {
    const plan = this.planner.makePlan("review-changes", [
      "Extract diff and changed files",
      "Analyze change category and risk",
      "Identify issues and improvements",
      "Make decision (issue/PR/no-action)",
      "Build evidence and reflection",
    ]);

    // Step 1: Get diff
    const diff = await this.toolExecutor.run(
      "git-diff",
      { from: fromCommit, to: toCommit },
      async () => this.git.getDiff(fromCommit, toCommit),
      (d: unknown) => `Diff length: ${(d as string).length} characters`,
    );
    this.planner.markDone(plan, "Extract diff");

    const files = await this.toolExecutor.run(
      "git-changed-files",
      { from: fromCommit, to: toCommit },
      async () => this.git.getChangedFiles(fromCommit, toCommit),
      (files: unknown) => `${(files as string[]).length} files changed`,
    );

    // Step 2: Analyze with LLM
    const diffStr = diff as string;
    const filesArr = files as string[];

    const analysisPrompt = `
Analyze this git diff and categorize the change:

DIFF:
  ${diffStr.slice(0, 2000)}

Respond in JSON:
{
  "category": "feature|bugfix|refactor|docs|chore",
  "risk": "low|medium|high",
  "summary": "one line summary",
  "issues": ["issue1", "issue2"],
  "improvements": ["imp1", "imp2"]
}`;

    const analysisText = await this.llm.complete(
      analysisPrompt,
      "You are a code review expert.",
    );
    this.planner.markDone(plan, "Analyze change");

    let category: ChangeCategory = "unknown";
    let risk: RiskLevel = "low";
    let issues: string[] = [];
    let improvements: string[] = [];

    try {
      const json = JSON.parse(analysisText);
      category = json.category || "unknown";
      risk = json.risk || "low";
      issues = json.issues || [];
      improvements = json.improvements || [];
    } catch (e) {
      issues = ["Unable to parse LLM response (fallback heuristic)"];
    }

    // Step 3: Extract evidence
    const evidenceResult = await this.toolExecutor.run(
      "extract-evidence",
      { filesCount: filesArr.length },
      async () => this.git.extractEvidenceFromDiff(diffStr),
      (e: unknown) => `${(e as any[]).length} evidence snippets extracted`,
    );

    // Step 4: Make decision
    let decision: ReviewDecision = "no_action";
    if (risk === "high") decision = "create_issue";
    else if (category === "feature" || category === "refactor")
      decision = "create_pr";

    this.planner.markDone(plan, "Make decision");

    // Step 5: Reflection
    const reflection = reflect(
      risk === "high" ? 0.7 : 0.85,
      [
        "Successfully extracted and analyzed diff",
        `Identified ${filesArr.length} affected files`,
      ],
      [
        "LLM category classification is heuristic",
        "Risk assessment based on simple rules",
      ],
      [
        "Validate decision with user before creating GitHub artifacts",
        "Consider code complexity beyond file count",
      ],
    );

    const result: ReviewResult = {
      category,
      risk,
      decision,
      summary: `${category} change detected (${risk} risk). ${filesArr.length} files affected.`,
      issues,
      improvements,
      evidence: evidenceResult as any,
      justification: `Risk level ${risk} + category ${category} → decision: ${decision}.`,
      plan,
      tools: this.toolExecutor.events,
      reflection,
    };

    return result;
  }
}
