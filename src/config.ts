import dotenv from "dotenv";

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}

export const config = {
  githubToken: process.env.GITHUB_TOKEN,
  githubOwner: process.env.GITHUB_OWNER,
  githubRepo: process.env.GITHUB_REPO,
  githubBaseBranch: process.env.GITHUB_BASE_BRANCH ?? "main",
  llmProvider: process.env.LLM_PROVIDER ?? "heuristic",
  llmApiKey: process.env.LLM_API_KEY,
  llmBaseUrl: process.env.LLM_BASE_URL ?? "https://api.openai.com/v1",
  llmModel: process.env.LLM_MODEL ?? "gpt-4o-mini",
  mcpServerCmd: process.env.MCP_GITHUB_SERVER_CMD,
  mcpServerArgs: (process.env.MCP_GITHUB_SERVER_ARGS ?? "")
    .split(" ")
    .map((part) => part.trim())
    .filter(Boolean),
};

export function getGithubTarget() {
  return {
    owner: required("GITHUB_OWNER"),
    repo: required("GITHUB_REPO"),
  };
}
