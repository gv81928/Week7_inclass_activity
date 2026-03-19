import { DraftCreateAgent } from "./draftCreateAgent.js";
import { GithubClient } from "../integrations/githubClient.js";
import { ApprovalFlow } from "../core/approvalFlow.js";

export class DraftCreateCommand {
  private agent = new DraftCreateAgent();
  private approval = new ApprovalFlow();
  private github: GithubClient | null = null;

  constructor() {
    try {
      this.github = new GithubClient();
    } catch (e) {
      // GitHub not configured; can still test drafting
      console.log("⚠️  GitHub not configured. Drafts can be reviewed but not created.\n");
    }
  }

  async execute(instruction: string, autoApprove: boolean = false): Promise<void> {
    console.log("✍️  Starting draft creation...\n");

    try {
      const draft = await this.agent.draftFromInstruction(instruction);

      // Show draft
      const draftText = this.agent.formatDraftForApproval(draft);
      console.log(draftText);

      // Request approval
      const approval = autoApprove
        ? { approved: true }
        : await this.approval.requestApproval(
            "Ready to create this on GitHub?",
            "create",
          );

      if (!approval.approved) {
        console.log(`\n✗ Draft rejected. Feedback: ${approval.feedback || "none"}\n`);
        return;
      }

      // Create on GitHub
      if (!this.github) {
        console.log("\n⚠️  GitHub not configured. Cannot create. Use env vars.\n");
        return;
      }

      let url: string;
      if (draft.type === "issue") {
        url = await this.github.createIssue(draft);
        console.log(`\n✓ Issue created: ${url}\n`);
      } else {
        url = await this.github.createPr(draft);
        console.log(`\n✓ PR created: ${url}\n`);
      }
    } catch (error) {
      if (error instanceof Error) {
        console.error(`\n✗ Draft/create failed: ${error.message}\n`);
      } else {
        console.error(`\n✗ Draft/create failed with unknown error\n`);
      }
      throw error;
    } finally {
      this.approval.close();
    }
  }
}
