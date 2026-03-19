import { config } from "../config.js";
import { LlmClient } from "../types.js";

export class HeuristicLlm implements LlmClient {
  async complete(prompt: string, system?: string): Promise<string> {
    console.log("\n[HEURISTIC MODE - Local Reasoning]");
    console.log(`System: ${system ?? "default"}\n`);

    // Simulate reasoning about the prompt
    if (prompt.includes("risk") || prompt.includes("Risk")) {
      const riskMatch = prompt.match(/risk\s*:\s*(\w+)/i);
      if (riskMatch?.[1]) {
        return `Based on the diff analysis:\n- Risk Level: ${riskMatch[1]}\n- Confidence: medium (heuristic reasoning)`;
      }
    }

    if (prompt.includes("draft") || prompt.includes("issue")) {
      return `Draft Title: Suggested Improvement\nDraft Body: Based on the provided context, here is a structured draft.`;
    }

    if (prompt.includes("critique") || prompt.includes("improvement")) {
      return `Critique Points:\n1. Vague acceptance criteria\n2. Missing test coverage details\n\nSuggested Improvements: [structured version] `;
    }

    return "Analysis complete. (Heuristic mode - LLM not configured)";
  }
}

export class OpenAiClient implements LlmClient {
  private baseUrl: string;
  private apiKey: string;
  private model: string;

  constructor(baseUrl?: string, apiKey?: string, model?: string) {
    this.baseUrl = baseUrl ?? config.llmBaseUrl;
    this.apiKey = apiKey ?? config.llmApiKey ?? "";
    this.model = model ?? config.llmModel;

    if (!this.apiKey) {
      throw new Error("LLM_API_KEY is required for OpenAI provider");
    }
  }

  async complete(prompt: string, system?: string): Promise<string> {
    const messages: Array<{ role: string; content: string }> = [];
    if (system) {
      messages.push({ role: "system", content: system });
    }
    messages.push({ role: "user", content: prompt });

    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({ model: this.model, messages, temperature: 0.7 }),
    });

    if (!response.ok) {
      throw new Error(`LLM API error: ${response.statusText}`);
    }

    const json = (await response.json()) as {
      choices: Array<{ message: { content: string } }>;
    };
    return json.choices[0].message.content;
  }
}

export function getLlmClient(): LlmClient {
  if (config.llmProvider === "openai") {
    return new OpenAiClient();
  }
  return new HeuristicLlm();
}
