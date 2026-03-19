/**
 * Agent-to-Agent (A2A) communication patterns.
 * Allows agents to pass context and results to one another.
 */

export interface A2AMessage {
  from: string;
  to: string;
  type: string;
  data: Record<string, unknown>;
  timestamp: string;
}

export class A2ARouter {
  private handlers: Map<
    string,
    (msg: A2AMessage) => Promise<Record<string, unknown>>
  > = new Map();

  register(
    channel: string,
    handler: (msg: A2AMessage) => Promise<Record<string, unknown>>,
  ): void {
    this.handlers.set(channel, handler);
  }

  async send(msg: A2AMessage): Promise<Record<string, unknown>> {
    const handler = this.handlers.get(msg.to);
    if (!handler) {
      throw new Error(`No handler registered for agent: ${msg.to}`);
    }
    return handler(msg);
  }
}

/**
 * Example: ReviewChangesAgent sends result to DraftCreateAgent
 */
export function createA2ARouter() {
  const router = new A2ARouter();

  router.register("draft-agent", async (msg) => {
    // DraftCreateAgent receives reviewed changes
    if (msg.type === "review-complete") {
      const review = msg.data;
      return { received: true, review };
    }
    return {};
  });

  router.register("improve-agent", async (msg) => {
    // ImproveAgent receives draft
    if (msg.type === "draft-ready") {
      const draft = msg.data;
      return { received: true, draft };
    }
    return {};
  });

  return router;
}
