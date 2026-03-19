import { ImproveAgent } from "./improveAgent.js";
import { GithubClient } from "../integrations/githubClient.js";
import { ApprovalFlow } from "../core/approvalFlow.js";

export class ImproveCommand {
  private agent = new ImproveAgent();
  private approval = new ApprovalFlow();
  private github: GithubClient | null = null;

  constructor() {
    try {
      this.github = new GithubClient();
    } catch (e) {
      console.log("⚠️  GitHub not configured. Can critique but not update.\n");
    }
  }

  async execute(
    issueOrPrNumber: number,
    type: "issue" | "pr",
    autoApprove: boolean = false,
  ): Promise<void> {
    console.log(`🎯 Starting improvement analysis for ${type} #${issueOrPrNumber}...\n`);

    try {
      let result;
      if (type === "issue") {
        result = await this.agent.improveIssue(issueOrPrNumber);
      } else {
        result = await this.agent.improvePr(issueOrPrNumber);
      }

      // Show critique and improvement
      const improvementText = this.agent.formatImprovement(result);
      console.log(improvementText);

      // Request approval
      const approval = autoApprove
        ? { approved: true }
        : await this.approval.requestApproval(
            `Apply this improvement to ${type} #${issueOrPrNumber}?`,
            "apply",
          );

      if (!approval.approved) {
        console.log(
          `\n✗ Improvement rejected. Feedback: ${approval.feedback || "none"}\n`,
        );
        return;
      }

      // Update on GitHub
      if (!this.github) {
        console.log("\n⚠️  GitHub not configured. Cannot update. Use env vars.\n");
        return;
      }

      let url: string;
      if (type === "issue") {
        url = await this.github.updateIssue(
          issueOrPrNumber,
          result.improved.title,
          `## Problem\n${(result.improved as any).problemDescription}\n\n## Evidence\n${(result.improved as any).evidence.map((e: string) => `- ${e}`).join("\n")}\n\n## Acceptance Criteria\n${(result.improved as any).acceptanceCriteria.map((c: string) => `- [ ] ${c}`).join("\n")}`,
        );
      } else {
        url = await this.github.updateIssue(
          issueOrPrNumber,
          result.improved.title,
          `## Summary\n${(result.improved as any).summary}\n\n## Files Affected\n${(result.improved as any).filesAffected.map((f: string) => `- ${f}`).join("\n")}\n\n## Behavior Change\n${(result.improved as any).behaviorChange}\n\n## Test Plan\n${(result.improved as any).testPlan.map((t: string) => `- [ ] ${t}`).join("\n")}`,
        );
      }

      console.log(`\n✓ ${type} updated: ${url}\n`);
    } catch (error) {
      if (error instanceof Error) {
        console.error(`\n✗ Improvement failed: ${error.message}\n`);
      } else {
        console.error(`\n✗ Improvement failed with unknown error\n`);
      }
      throw error;
    } finally {
      this.approval.close();
    }
  }
}
