import { ToolEvent } from "../types.js";

export class ToolExecutor {
  readonly events: ToolEvent[] = [];

  async run<T>(
    tool: string,
    input: Record<string, unknown>,
    runner: () => Promise<T>,
    summarize: (result: T) => string,
  ): Promise<T> {
    const result = await runner();
    this.events.push({
      tool,
      input,
      outputSummary: summarize(result),
      timestamp: new Date().toISOString(),
    });
    return result;
  }
}
