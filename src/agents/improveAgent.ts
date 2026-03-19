import { Planner } from "../core/planner.js";
import { ToolExecutor } from "../core/toolExecutor.js";
import { reflect } from "../core/reflection.js";
import { getLlmClient } from "../llm/client.js";
import { ImprovementResult, CritiqueResult, IssueDraft, PrDraft } from "../types.js";
import { GithubClient } from "../integrations/githubClient.js";

export class ImproveAgent {
  private planner = new Planner();
  private toolExecutor = new ToolExecutor();
  private llm = getLlmClient();
  private github = new GithubClient();

  async improveIssue(issueNumber: number): Promise<ImprovementResult> {
    const plan = this.planner.makePlan("improve-issue", [
      "Fetch issue from GitHub",
      "Critique content",
      "Suggest improvements",
      "Validate structure",
    ]);

    // Fetch issue
    const issue = await this.toolExecutor.run(
      "github-get-issue",
      { issueNumber },
      () => this.github.getIssue(issueNumber),
      (i) => `Issue #${issueNumber}: ${i.title}`,
    );
    this.planner.markDone(plan, "Fetch issue");

    // Critique
    const critiquePrompt = `
Review this GitHub issue:

Title: ${issue.title}
Body: ${issue.body}

Identify:
1. Missing information (JSON array of strings)
2. Vague language (JSON array of strings)
3. Gaps in acceptance criteria (JSON array of strings)

Respond in JSON:
{
  "missingInformation": [...],
  "vagueLanguage": [...],
  "acceptanceCriteriaGaps": [...]
}`;

    const critiqueText = await this.llm.complete(
      critiquePrompt,
      "You are an expert in GitHub issue best practices.",
    );

    let critique: CritiqueResult = {
      missingInformation: [],
      vagueLanguage: [],
      acceptanceCriteriaGaps: [],
    };

    try {
      critique = JSON.parse(critiqueText);
    } catch (e) {
      console.error("Failed to parse critique");
    }
    this.planner.markDone(plan, "Critique");

    // Improve
    const improvePrompt = `
Improve this GitHub issue based on these critiques:

Current Title: ${issue.title}
Current Body: ${issue.body}

Problems Identified:
- Missing: ${critique.missingInformation.join(", ")}
- Vague: ${critique.vagueLanguage.join(", ")}
- Gaps: ${critique.acceptanceCriteriaGaps.join(", ")}

Provide improved version in JSON:
{
  "title": "...",
  "problemDescription": "...",
  "evidence": ["..."],
  "acceptanceCriteria": ["..."],
  "riskLevel": "low|medium|high"
}`;

    const improvedText = await this.llm.complete(
      improvePrompt,
      "You are an expert in GitHub issue best practices.",
    );

    let improved: IssueDraft = {
      type: "issue",
      title: issue.title,
      problemDescription: issue.body || "",
      evidence: [],
      acceptanceCriteria: [],
      riskLevel: "low",
    };

    try {
      const json = JSON.parse(improvedText);
      improved = {
        type: "issue",
        title: json.title || improved.title,
        problemDescription: json.problemDescription || improved.problemDescription,
        evidence: json.evidence || [],
        acceptanceCriteria: json.acceptanceCriteria || [],
        riskLevel: json.riskLevel || "low",
      };
    } catch (e) {
      console.error("Failed to parse improved version");
    }
    this.planner.markDone(plan, "Suggest improvements");

    const reflection = reflect(
      0.8,
      ["Successfully fetched and analyzed issue", "Critique identified key gaps"],
      ["Improvement is heuristic-based", "No validation against actual requirements"],
      ["User review before applying", "Consider manual acceptance criteria"],
    );

    return {
      critique,
      improved,
      plan,
      tools: this.toolExecutor.events,
      reflection,
    };
  }

  async improvePr(prNumber: number): Promise<ImprovementResult> {
    const plan = this.planner.makePlan("improve-pr", [
      "Fetch PR from GitHub",
      "Critique content",
      "Suggest improvements",
      "Validate structure",
    ]);

    // Fetch PR
    const pr = await this.toolExecutor.run(
      "github-get-pr",
      { prNumber },
      () => this.github.getPullRequest(prNumber),
      (p) => `PR #${prNumber}: ${p.title}`,
    );
    this.planner.markDone(plan, "Fetch PR");

    // Critique
    const critiquePrompt = `
Review this GitHub PR:

Title: ${pr.title}
Body: ${pr.body}

Identify:
1. Missing information (JSON array of strings)
2. Vague language (JSON array of strings)
3. Gaps in test plan (JSON array of strings)

Respond in JSON:
{
  "missingInformation": [...],
  "vagueLanguage": [...],
  "acceptanceCriteriaGaps": [...]
}`;

    const critiqueText = await this.llm.complete(
      critiquePrompt,
      "You are an expert in GitHub PR best practices.",
    );

    let critique: CritiqueResult = {
      missingInformation: [],
      vagueLanguage: [],
      acceptanceCriteriaGaps: [],
    };

    try {
      critique = JSON.parse(critiqueText);
    } catch (e) {
      console.error("Failed to parse critique");
    }
    this.planner.markDone(plan, "Critique");

    // Improve
    const improvePrompt = `
Improve this GitHub PR based on these critiques:

Current Title: ${pr.title}
Current Body: ${pr.body}

Problems Identified:
- Missing: ${critique.missingInformation.join(", ")}
- Vague: ${critique.vagueLanguage.join(", ")}
- Gaps: ${critique.acceptanceCriteriaGaps.join(", ")}

Provide improved version in JSON:
{
  "title": "...",
  "summary": "...",
  "filesAffected": ["..."],
  "behaviorChange": "...",
  "testPlan": ["..."],
  "riskLevel": "low|medium|high"
}`;

    const improvedText = await this.llm.complete(
      improvePrompt,
      "You are an expert in GitHub PR best practices.",
    );

    let improved: PrDraft = {
      type: "pr",
      title: pr.title,
      summary: pr.body || "",
      filesAffected: [],
      behaviorChange: "",
      testPlan: [],
      riskLevel: "low",
    };

    try {
      const json = JSON.parse(improvedText);
      improved = {
        type: "pr",
        title: json.title || improved.title,
        summary: json.summary || improved.summary,
        filesAffected: json.filesAffected || [],
        behaviorChange: json.behaviorChange || improved.behaviorChange,
        testPlan: json.testPlan || [],
        riskLevel: json.riskLevel || "low",
      };
    } catch (e) {
      console.error("Failed to parse improved version");
    }
    this.planner.markDone(plan, "Suggest improvements");

    const reflection = reflect(
      0.8,
      ["Successfully fetched and analyzed PR", "Critique identified key gaps"],
      ["Improvement is heuristic-based", "No validation against actual test results"],
      ["User review before applying", "Consider actual test coverage data"],
    );

    return {
      critique,
      improved,
      plan,
      tools: this.toolExecutor.events,
      reflection,
    };
  }

  formatImprovement(result: ImprovementResult): string {
    const lines: string[] = [];
    lines.push(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`CRITIQUE & IMPROVEMENT`);
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    lines.push(`CRITIQUE FINDINGS:`);
    lines.push(`\nMissing Information:`);
    result.critique.missingInformation.forEach((m) => lines.push(`  ✗ ${m}`));
    lines.push(`\nVague Language:`);
    result.critique.vagueLanguage.forEach((v) => lines.push(`  ✗ ${v}`));
    lines.push(`\nAcceptance Criteria Gaps:`);
    result.critique.acceptanceCriteriaGaps.forEach((g) => lines.push(`  ✗ ${g}`));

    lines.push(`\n\n─ IMPROVED VERSION ─\n`);

    if (result.improved.type === "issue") {
      const issue = result.improved as IssueDraft;
      lines.push(`Title: ${issue.title}`);
      lines.push(`\nProblem Description:\n${issue.problemDescription}`);
      lines.push(`\nEvidence:`);
      issue.evidence.forEach((e) => lines.push(`  • ${e}`));
      lines.push(`\nAcceptance Criteria:`);
      issue.acceptanceCriteria.forEach((c) => lines.push(`  • [ ] ${c}`));
      lines.push(`\nRisk Level: ${issue.riskLevel}`);
    } else {
      const pr = result.improved as PrDraft;
      lines.push(`Title: ${pr.title}`);
      lines.push(`\nSummary:\n${pr.summary}`);
      lines.push(`\nFiles Affected:`);
      pr.filesAffected.forEach((f) => lines.push(`  • ${f}`));
      lines.push(`\nBehavior Change:\n${pr.behaviorChange}`);
      lines.push(`\nTest Plan:`);
      pr.testPlan.forEach((t) => lines.push(`  • [ ] ${t}`));
      lines.push(`\nRisk Level: ${pr.riskLevel}`);
    }

    lines.push(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
    return lines.join("\n");
  }
}
