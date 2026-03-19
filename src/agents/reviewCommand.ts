import { ReviewChangesAgent } from "./reviewChangesAgent.js";
import { ApprovalFlow } from "../core/approvalFlow.js";
import { createA2ARouter } from "../core/a2aRouter.js";

export class ReviewCommand {
  private agent = new ReviewChangesAgent();
  private approval = new ApprovalFlow();
  private a2a = createA2ARouter();

  async execute(fromCommit?: string, toCommit?: string): Promise<void> {
    console.log("🔍 Starting change review...\n");

    try {
      const result = await this.agent.reviewChanges(fromCommit, toCommit);

      // Log execution details
      console.log("\n📋 EXECUTION PLAN:");
      result.plan.forEach((step) => {
        const status = step.status === "done" ? "✓" : "○";
        console.log(`${status} ${step.title}`);
        if (step.notes) console.log(`  → ${step.notes}`);
      });

      console.log("\n🔧 TOOLS EXECUTED:");
      result.tools.forEach((event) => {
        console.log(`  • ${event.tool}: ${event.outputSummary}`);
      });

      console.log("\n💭 REFLECTION:");
      console.log(
        `Confidence: ${(result.reflection.confidence * 100).toFixed(0)}%`,
      );
      console.log(`Strengths: ${result.reflection.strengths.join(", ")}`);
      console.log(`Blind spots: ${result.reflection.blindSpots.join(", ")}`);
      console.log(`Next checks: ${result.reflection.nextChecks.join(", ")}`);

      // Display review result
      console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
      console.log("REVIEW RESULT", "━".repeat(40));
      console.log(`Category: ${result.category}`);
      console.log(`Risk: ${result.risk}`);
      console.log(`Decision: ${result.decision}`);
      console.log(`Summary: ${result.summary}`);

      if (result.issues.length > 0) {
        console.log(`\nIssues Found:`);
        result.issues.forEach((i) => console.log(`  ✗ ${i}`));
      }

      if (result.improvements.length > 0) {
        console.log(`\nSuggested Improvements:`);
        result.improvements.forEach((i) => console.log(`  ✓ ${i}`));
      }

      if (result.evidence.length > 0) {
        console.log(`\nEvidence:`);
        result.evidence.slice(0, 3).forEach((e) => {
          console.log(`  📄 ${e.file}`);
          console.log(`     ${e.snippet.split("\n")[0]}`);
        });
      }

      console.log(`\nJustification: ${result.justification}`);
      console.log("━".repeat(52));

      // Send result to other agents via A2A
      await this.a2a.send({
        from: "review-agent",
        to: "draft-agent",
        type: "review-complete",
        data: { result },
        timestamp: new Date().toISOString(),
      });

      console.log("\n✓ Review complete. Result sent to draft agent.\n");
    } catch (error) {
      if (error instanceof Error) {
        console.error(`\n✗ Review failed: ${error.message}\n`);
      } else {
        console.error(`\n✗ Review failed with unknown error\n`);
      }
      throw error;
    } finally {
      this.approval.close();
    }
  }
}
