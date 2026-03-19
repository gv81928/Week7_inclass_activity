import * as readline from "readline";

export interface UserInput {
  approved: boolean;
  feedback?: string;
}

export class ApprovalFlow {
  private rl: readline.Interface;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
  }

  async requestApproval(
    draftContent: string,
    actionType: string = "create",
  ): Promise<UserInput> {
    return new Promise((resolve) => {
      console.log(draftContent);
      console.log(`\nDo you want to ${actionType} this? (yes/no)`);

      this.rl.question("> ", (answer) => {
        const approved = answer.toLowerCase().startsWith("y");
        if (approved) {
          resolve({ approved: true });
        } else {
          this.rl.question(
            "\nWhy are you rejecting? (optional feedback): ",
            (feedback) => {
              resolve({
                approved: false,
                feedback: feedback || undefined,
              });
            },
          );
        }
      });
    });
  }

  async askChoice<T>(
    prompt: string,
    choices: Array<{ label: string; value: T }>,
  ): Promise<T> {
    return new Promise((resolve) => {
      console.log(`\n${prompt}`);
      choices.forEach((c, i) => console.log(`${i + 1}. ${c.label}`));

      this.rl.question("> ", (answer) => {
        const idx = parseInt(answer) - 1;
        if (idx >= 0 && idx < choices.length) {
          resolve(choices[idx].value);
        } else {
          console.log("Invalid choice");
          resolve(choices[0].value);
        }
      });
    });
  }

  async askText(prompt: string, defaultValue?: string): Promise<string> {
    return new Promise((resolve) => {
      const fullPrompt = defaultValue ? `${prompt} [${defaultValue}]: ` : `${prompt}: `;
      this.rl.question(fullPrompt, (answer) => {
        resolve(answer || defaultValue || "");
      });
    });
  }

  close(): void {
    this.rl.close();
  }
}
