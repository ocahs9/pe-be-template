import type { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CATEGORIES, DEFAULT_STACK, type Stack } from "./stack.js";

/**
 * MCP elicitation: the server asks the *human* a question mid-tool-call and the
 * client (Claude Code, Cursor, ...) renders it as a pick list. Clients that
 * don't advertise the capability get a text fallback that the assistant reads
 * out and asks on our behalf - same outcome, one extra turn.
 */
export function supportsElicitation(server: Server): boolean {
  return Boolean(server.getClientCapabilities()?.elicitation);
}

type ElicitResult = { action: string; content?: Record<string, unknown> };

/** Step 1: default vs custom. */
export async function askMode(server: Server): Promise<"default" | "custom" | null> {
  const result = (await server.elicitInput({
    message:
      "Backend template setup - pick your stack.\n\n" +
      "• default : Bun + Hono + PostgreSQL + Drizzle + Zod + Better Auth + Redis + Vitest + Oxlint + Pino + Docker + GitHub Actions\n" +
      "• custom  : choose every item yourself",
    requestedSchema: {
      type: "object",
      properties: {
        mode: {
          type: "string",
          title: "Stack",
          description: "Use the recommended default stack, or customize each item.",
          enum: ["default", "custom"],
          enumNames: ["Default (recommended)", "Custom (choose each item)"],
          default: "default",
        },
      },
      required: ["mode"],
    },
  })) as ElicitResult;

  if (result.action !== "accept") return null;
  return result.content?.mode === "custom" ? "custom" : "default";
}

/** Step 2 (custom only): one field per category, each with its own pick list. */
export async function askStack(server: Server): Promise<Stack | null> {
  const properties: Record<
    string,
    { type: "string"; title: string; description: string; enum: string[]; enumNames: string[]; default: string }
  > = {};
  for (const category of CATEGORIES) {
    properties[category.key] = {
      type: "string",
      title: category.label,
      description: category.question,
      enum: category.choices.map((c) => c.id),
      enumNames: category.choices.map((c) => (c.hint ? `${c.label} - ${c.hint}` : c.label)),
      default: category.fallback,
    };
  }

  const result = (await server.elicitInput({
    message: "Custom stack - pick each item (leave a field alone to keep the recommended default).",
    requestedSchema: { type: "object", properties, required: [] },
  })) as ElicitResult;

  if (result.action !== "accept") return null;

  const stack: Stack = { ...DEFAULT_STACK };
  for (const category of CATEGORIES) {
    const value = result.content?.[category.key];
    if (typeof value === "string" && category.choices.some((c) => c.id === value)) {
      stack[category.key] = value;
    }
  }
  return stack;
}

/** Text the assistant reads aloud when the client can't render pick lists. */
export function fallbackQuestionnaire(): string {
  const lines = [
    "This client does not support interactive prompts, so ask the user directly.",
    "",
    "**Question 1 - ask this first, verbatim:**",
    "> Use the *default* stack, or *customize* each item?",
    "> 1. Default (recommended): Bun + Hono + PostgreSQL + Drizzle + Zod + Better Auth + Redis + Vitest + Oxlint + Pino + Docker + GitHub Actions",
    "> 2. Custom: choose every item yourself",
    "",
    'If they pick default, call `scaffold` with no `stack` argument.',
    "If they pick custom, ask each question below **one at a time**, wait for an answer, then call `scaffold`",
    "with a `stack` object of the chosen ids.",
    "",
  ];
  for (const [i, category] of CATEGORIES.entries()) {
    lines.push(`**Q${i + 2}. ${category.question}** (key: \`${category.key}\`)`);
    for (const choice of category.choices) {
      const isDefault = choice.id === category.fallback ? " ← default" : "";
      lines.push(`  - \`${choice.id}\` - ${choice.label}${choice.hint ? `: ${choice.hint}` : ""}${isDefault}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}
