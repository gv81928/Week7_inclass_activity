import { execSync } from "child_process";
import { DiffEvidence } from "../types.js";

export class GitClient {
  constructor(private repoPath: string = ".") {}

  private exec(cmd: string): string {
    return execSync(cmd, {
      cwd: this.repoPath,
      encoding: "utf-8",
    });
  }

  getCurrentBranch(): string {
    return this.exec("git rev-parse --abbrev-ref HEAD").trim();
  }

  getCommitDate(commit: string): string {
    return this.exec(`git log -1 --format=%ai ${commit}`).trim();
  }

  /**
   * Get diff between two commits or HEAD and staging
   */
  getDiff(
    fromCommit?: string,
    toCommit?: string,
  ): string {
    let cmd;
    if (fromCommit && toCommit) {
      cmd = `git diff ${fromCommit}..${toCommit}`;
    } else if (fromCommit) {
      cmd = `git diff ${fromCommit}`;
    } else {
      cmd = "git diff HEAD";
    }
    return this.exec(cmd);
  }

  /**
   * Get list of changed files in a diff range
   */
  getChangedFiles(
    fromCommit?: string,
    toCommit?: string,
  ): string[] {
    let cmd;
    if (fromCommit && toCommit) {
      cmd = `git diff --name-only ${fromCommit}..${toCommit}`;
    } else if (fromCommit) {
      cmd = `git diff --name-only ${fromCommit}`;
    } else {
      cmd = "git diff --name-only HEAD";
    }
    return this.exec(cmd)
      .trim()
      .split("\n")
      .filter((f) => f.length > 0);
  }

  /**
   * Snippet a specific file from a commit
   */
  showFile(path: string, commit?: string): string {
    const ref = commit ? `${commit}:` : "";
    return this.exec(`git show ${ref}${path}`);
  }

  /**
   * Extract evidence snippets from diff
   */
  extractEvidenceFromDiff(diff: string): DiffEvidence[] {
    const evidence: DiffEvidence[] = [];
    const chunks = diff.split(/^diff --git/m).slice(1);

    for (const chunk of chunks) {
      const lines = chunk.split("\n");
      const fileMatch = lines[0]?.match(/a\/(.*?)\s+b\/(.*)/);
      if (!fileMatch) continue;

      const file = fileMatch[1];
      let snippet = "";
      let foundHunk = false;

      for (let i = 0; i < Math.min(lines.length, 20); i++) {
        const line = lines[i];
        if (!line) continue;

        if (line.startsWith("@@")) {
          foundHunk = true;
        }

        if (foundHunk && (line.startsWith("+") || line.startsWith("-"))) {
          snippet += line + "\n";
          if (snippet.length > 300) break;
        }
      }

      if (snippet) {
        evidence.push({
          file,
          snippet: snippet.slice(0, 200) + (snippet.length > 200 ? "..." : ""),
          rationale: `Change in ${file}`,
        });
      }
    }

    return evidence;
  }
}
