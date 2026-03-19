export type RiskLevel = "low" | "medium" | "high";

export type ChangeCategory =
  | "feature"
  | "bugfix"
  | "refactor"
  | "docs"
  | "chore"
  | "unknown";

export type ReviewDecision = "create_issue" | "create_pr" | "no_action";

export interface PlanStep {
  id: number;
  title: string;
  status: "pending" | "done";
  notes?: string;
}

export interface ToolEvent {
  tool: string;
  input: Record<string, unknown>;
  outputSummary: string;
  timestamp: string;
}

export interface ReflectionNote {
  confidence: number;
  strengths: string[];
  blindSpots: string[];
  nextChecks: string[];
}

export interface DiffEvidence {
  file: string;
  snippet: string;
  rationale: string;
}

export interface ReviewResult {
  category: ChangeCategory;
  risk: RiskLevel;
  decision: ReviewDecision;
  summary: string;
  issues: string[];
  improvements: string[];
  evidence: DiffEvidence[];
  justification: string;
  plan: PlanStep[];
  tools: ToolEvent[];
  reflection: ReflectionNote;
}

export interface IssueDraft {
  type: "issue";
  title: string;
  problemDescription: string;
  evidence: string[];
  acceptanceCriteria: string[];
  riskLevel: RiskLevel;
}

export interface PrDraft {
  type: "pr";
  title: string;
  summary: string;
  filesAffected: string[];
  behaviorChange: string;
  testPlan: string[];
  riskLevel: RiskLevel;
}

export type Draft = IssueDraft | PrDraft;

export interface CritiqueResult {
  missingInformation: string[];
  vagueLanguage: string[];
  acceptanceCriteriaGaps: string[];
}

export interface ImprovementResult {
  critique: CritiqueResult;
  improved: Draft;
  plan: PlanStep[];
  tools: ToolEvent[];
  reflection: ReflectionNote;
}

export interface GithubTarget {
  owner: string;
  repo: string;
}

export interface LlmClient {
  complete(prompt: string, system?: string): Promise<string>;
}
