import { Planner } from "../core/planner.js";
import { ToolExecutor } from "../core/toolExecutor.js";
import { reflect } from "../core/reflection.js";
import { getLlmClient } from "../llm/client.js";
import { Draft, IssueDraft, PrDraft } from "../types.js";

export class DraftCreateAgent {
  private planner = new Planner();
  private toolExecutor = new ToolExecutor();
  private llm = getLlmClient();

  async draftFromInstruction(
    instruction: string,
  ): Promise<Draft> {
    const plan = this.planner.makePlan("draft-from-instruction", [
      "Determine issue vs PR type",
      "Draft title and content",
      "Validate structure",
    ]);

    const typePrompt = `
Is this an issue or PR request?
Instruction: "${instruction}"
Respond with only "issue" or "pr".`;

    const typeText = await this.llm.complete(typePrompt);
    const isIssue = typeText.toLowerCase().includes("issue");
    this.planner.markDone(plan, "Determine type");

    if (isIssue) {
      return this.draftIssue(instruction, plan);
    } else {
      return this.draftPr(instruction, plan);
    }
  }

  private async draftIssue(
    instruction: string,
    plan: any,
  ): Promise<IssueDraft> {
    const prompt = `
Create a GitHub issue draft from this instruction:
"${instruction}"

Respond in JSON:
{
  "title": "Issue title",
  "problemDescription": "Clear problem statement",
  "evidence": ["evidence1", "evidence2"],
  "acceptanceCriteria": ["criterion1", "criterion2"],
  "riskLevel": "low|medium|high"
}`;

    const response = await this.llm.complete(
      prompt,
      "You are an expert in writing clear, actionable GitHub issues.",
    );

    let draft: IssueDraft = {
      type: "issue",
      title: "Untitled Issue",
      problemDescription: "No description provided",
      evidence: [],
      acceptanceCriteria: [],
      riskLevel: "low",
    };

    try {
      const json = JSON.parse(response);
      draft = {
        type: "issue",
        title: json.title || draft.title,
        problemDescription: json.problemDescription || draft.problemDescription,
        evidence: json.evidence || [],
        acceptanceCriteria: json.acceptanceCriteria || [],
        riskLevel: json.riskLevel || "low",
      };
    } catch (e) {
      console.error("Failed to parse issue draft response");
    }

    this.planner.markDone(plan, "Draft");
    return draft;
  }

  private async draftPr(
    instruction: string,
    plan: any,
  ): Promise<PrDraft> {
    const prompt = `
Create a GitHub PR draft from this instruction:
"${instruction}"

Respond in JSON:
{
  "title": "PR title",
  "summary": "What this PR does",
  "filesAffected": ["file1", "file2"],
  "behaviorChange": "How behavior changes",
  "testPlan": ["test1", "test2"],
  "riskLevel": "low|medium|high"
}`;

    const response = await this.llm.complete(
      prompt,
      "You are an expert in writing clear, actionable GitHub PRs.",
    );

    let draft: PrDraft = {
      type: "pr",
      title: "Untitled PR",
      summary: "No summary provided",
      filesAffected: [],
      behaviorChange: "No behavior change described",
      testPlan: [],
      riskLevel: "low",
    };

    try {
      const json = JSON.parse(response);
      draft = {
        type: "pr",
        title: json.title || draft.title,
        summary: json.summary || draft.summary,
        filesAffected: json.filesAffected || [],
        behaviorChange: json.behaviorChange || draft.behaviorChange,
        testPlan: json.testPlan || [],
        riskLevel: json.riskLevel || "low",
      };
    } catch (e) {
      console.error("Failed to parse PR draft response");
    }

    this.planner.markDone(plan, "Draft");
    return draft;
  }

  formatDraftForApproval(draft: Draft): string {
    const lines: string[] = [];
    lines.push(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    lines.push(`${draft.type.toUpperCase()} DRAFT`);
    lines.push(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);

    if (draft.type === "issue") {
      const issue = draft as IssueDraft;
      lines.push(`Title: ${issue.title}`);
      lines.push(`\nProblem Description:\n${issue.problemDescription}`);
      lines.push(`\nEvidence:`);
      issue.evidence.forEach((e) => lines.push(`  • ${e}`));
      lines.push(`\nAcceptance Criteria:`);
      issue.acceptanceCriteria.forEach((c) => lines.push(`  • [ ] ${c}`));
      lines.push(`\nRisk Level: ${issue.riskLevel}`);
    } else {
      const pr = draft as PrDraft;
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
