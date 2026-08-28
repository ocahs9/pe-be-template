#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { askMode, askStack, fallbackQuestionnaire, supportsElicitation } from "./elicit.js";
import { CATEGORIES, DEFAULT_STACK, lintStack, resolveStack, summarize, type Stack } from "./stack.js";
import { buildFiles } from "./templates.js";

const VERSION = "0.1.0";

const server = new McpServer(
  { name: "pe-be-template", version: VERSION },
  {
    instructions:
      "Backend project scaffolding. Always call `start_setup` FIRST - it asks the human " +
      "(via an interactive pick list) whether to use the default stack or customize it, and " +
      "returns the resolved stack. Then call `scaffold` with that stack. Never guess the " +
      "stack on the user's behalf.",
  },
);

function text(body: string) {
  return { content: [{ type: "text" as const, text: body }] };
}

// ---------------------------------------------------------------- start_setup

server.registerTool(
  "start_setup",
  {
    title: "Start backend setup",
    description:
      "Entry point. Asks the human to pick the default stack or customize every item, using " +
      "an interactive pick list when the client supports it. Returns the resolved stack to " +
      "pass to `scaffold`.",
    inputSchema: {
      projectName: z.string().optional().describe("Project name, for the summary only."),
    },
  },
  async ({ projectName }) => {
    if (!supportsElicitation(server.server)) {
      return text(fallbackQuestionnaire());
    }

    const mode = await askMode(server.server);
    if (mode === null) return text("The user cancelled setup. Stop here and ask what they want instead.");

    let stack: Stack = DEFAULT_STACK;
    if (mode === "custom") {
      const custom = await askStack(server.server);
      if (custom === null) return text("The user cancelled stack selection. Stop here.");
      stack = custom;
    }

    const warnings = lintStack(stack);

    return text(
      `Stack confirmed by the user (${mode}):\n\n${summarize(stack)}\n\n` +
        (warnings.length ? `Warnings:\n${warnings.map((w) => `- ${w}`).join("\n")}\n\n` : "") +
        "Next: call `scaffold` with this exact stack object:\n\n```json\n" +
        JSON.stringify(stack, null, 2) +
        `\n\`\`\`\n\nProject name: ${projectName ?? "(ask the user)"}`,
    );
  },
);

// ---------------------------------------------------------- list_stack_options

server.registerTool(
  "list_stack_options",
  {
    title: "List stack options",
    description: "Every category, its choices and the default. Use it to answer 'what can I pick?'.",
    inputSchema: {},
  },
  async () =>
    text(
      CATEGORIES.map((c) => {
        const rows = c.choices
          .map((o) => `    - ${o.id}${o.id === c.fallback ? " (default)" : ""}: ${o.label} - ${o.hint}`)
          .join("\n");
        return `- **${c.key}** - ${c.question}\n${rows}`;
      }).join("\n\n"),
    ),
);

// ------------------------------------------------------------------- scaffold

server.registerTool(
  "scaffold",
  {
    title: "Scaffold the backend",
    description:
      "Writes the project files. Pass the stack returned by `start_setup`; omit it to use the " +
      "default stack. Refuses to touch existing files unless `overwrite` is true.",
    inputSchema: {
      projectName: z.string().min(1).describe("npm-safe project name, e.g. 'orders-api'."),
      targetDir: z
        .string()
        .describe("Absolute path of the directory to write into. It is created if missing."),
      stack: z
        .record(z.string())
        .optional()
        .describe("Resolved stack from `start_setup`. Omit for the default stack."),
      dryRun: z.boolean().optional().describe("List the files that would be written, write nothing."),
      overwrite: z.boolean().optional().describe("Allow overwriting existing files."),
    },
  },
  async ({ projectName, targetDir, stack: overrides, dryRun, overwrite }) => {
    let stack: Stack;
    try {
      stack = resolveStack(overrides ?? {});
    } catch (err) {
      return { isError: true, ...text((err as Error).message) };
    }

    if (!isAbsolute(targetDir)) {
      return { isError: true, ...text(`targetDir must be an absolute path, got "${targetDir}".`) };
    }

    const root = resolve(targetDir);
    const files = buildFiles(projectName, stack);
    const paths = Object.keys(files).sort();

    const clashes = paths.filter((p) => existsSync(join(root, p)));
    if (dryRun) {
      return text(
        `Dry run - ${paths.length} files for **${projectName}** in \`${root}\`:\n\n` +
          paths.map((p) => `- ${p}`).join("\n") +
          (clashes.length ? `\n\nAlready exist (need overwrite: true):\n${clashes.map((p) => `- ${p}`).join("\n")}` : ""),
      );
    }
    if (clashes.length && !overwrite) {
      return {
        isError: true,
        ...text(
          `Refusing to overwrite ${clashes.length} existing file(s):\n${clashes
            .map((p) => `- ${p}`)
            .join("\n")}\n\nRe-run with overwrite: true, or pick an empty targetDir.`,
        ),
      };
    }

    for (const [relative, content] of Object.entries(files)) {
      const full = join(root, relative);
      await mkdir(dirname(full), { recursive: true });
      await writeFile(full, content, "utf8");
    }

    const warnings = lintStack(stack);
    const install = stack.runtime === "bun" ? "bun install" : stack.runtime === "deno" ? "deno install" : "npm install";

    return text(
      `Wrote ${paths.length} files to \`${root}\`.\n\n${summarize(stack)}\n\n` +
        (warnings.length ? `Warnings:\n${warnings.map((w) => `- ${w}`).join("\n")}\n\n` : "") +
        `Next steps for the user:\n1. \`cd ${root}\`\n2. \`${install}\`\n3. \`cp .env.example .env\` and fill it in\n` +
        `4. \`git init && git add -A && git commit -m "chore: scaffold backend"\`\n\n` +
        "Read the generated README.md for the rest.",
    );
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
