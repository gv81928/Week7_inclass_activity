import { PlanStep } from "../types.js";

export class Planner {
  private nextId = 1;

  makePlan(taskName: string, tasks: string[]): PlanStep[] {
    return tasks.map((title) => ({
      id: this.nextId++,
      title: `${taskName}: ${title}`,
      status: "pending",
    }));
  }

  markDone(plan: PlanStep[], titleIncludes: string, notes?: string): void {
    const step = plan.find((p) => p.title.includes(titleIncludes) && p.status === "pending");
    if (!step) {
      return;
    }
    step.status = "done";
    step.notes = notes;
  }
}
