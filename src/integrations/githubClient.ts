import { Octokit } from "@octokit/rest";
import { config, getGithubTarget } from "../config.js";
import { Draft, IssueDraft, PrDraft } from "../types.js";

export class GithubClient {
  private octokit: Octokit;
  private owner: string;
  private repo: string;

  constructor() {
    if (!config.githubToken) {
      throw new Error("GITHUB_TOKEN is required");
    }
    this.octokit = new Octokit({ auth: config.githubToken });
    const target = getGithubTarget();
    this.owner = target.owner;
    this.repo = target.repo;
  }

  /**
   * Create an issue on GitHub
   */
  async createIssue(draft: IssueDraft): Promise<string> {
    const body = [
      "## Problem",
      draft.problemDescription,
      "",
      "## Evidence",
      draft.evidence.map((e) => `- ${e}`).join("\n"),
      "",
      "## Acceptance Criteria",
      draft.acceptanceCriteria.map((c) => `- [ ] ${c}`).join("\n"),
      "",
      `**Risk Level:** ${draft.riskLevel}`,
    ].join("\n");

    const response = await this.octokit.issues.create({
      owner: this.owner,
      repo: this.repo,
      title: draft.title,
      body,
      labels: ["auto-generated", draft.riskLevel],
    });

    return response.data.html_url;
  }

  /**
   * Create a PR on GitHub
   */
  async createPr(draft: PrDraft): Promise<string> {
    const currentBranch = config.githubBaseBranch;
    const body = [
      "## Summary",
      draft.summary,
      "",
      "## Files Affected",
      draft.filesAffected.map((f) => `- ${f}`).join("\n"),
      "",
      "## Behavior Change",
      draft.behaviorChange,
      "",
      "## Test Plan",
      draft.testPlan.map((t) => `- [ ] ${t}`).join("\n"),
      "",
      `**Risk Level:** ${draft.riskLevel}`,
    ].join("\n");

    // Note: This assumes a feature branch exists with the same name as main
    // In real usage, you'd create/push the branch first
    const response = await this.octokit.pulls.create({
      owner: this.owner,
      repo: this.repo,
      title: draft.title,
      body,
      head: currentBranch,
      base: currentBranch,
    });

    return response.data.html_url;
  }

  /**
   * Fetch an existing issue
   */
  async getIssue(issueNumber: number) {
    const response = await this.octokit.issues.get({
      owner: this.owner,
      repo: this.repo,
      issue_number: issueNumber,
    });
    return response.data;
  }

  /**
   * Fetch an existing PR
   */
  async getPullRequest(prNumber: number) {
    const response = await this.octokit.pulls.get({
      owner: this.owner,
      repo: this.repo,
      pull_number: prNumber,
    });
    return response.data;
  }

  /**
   * Update an issue
   */
  async updateIssue(issueNumber: number, title: string, body: string) {
    const response = await this.octokit.issues.update({
      owner: this.owner,
      repo: this.repo,
      issue_number: issueNumber,
      title,
      body,
    });
    return response.data.html_url;
  }
}
