export type Choice = { id: string; label: string; hint: string };

export type Category = {
  key: string;
  label: string;
  question: string;
  fallback: string; // the default choice id
  choices: Choice[];
};

/**
 * The catalog. `fallback` of every category = the default ("just give me the
 * best modern stack") answer. Custom mode lets the user override each one.
 */
export const CATEGORIES: Category[] = [
  {
    key: "runtime",
    label: "Runtime",
    question: "Which JavaScript runtime?",
    fallback: "bun",
    choices: [
      { id: "bun", label: "Bun", hint: "fastest install + built-in bundler/test/env. Default." },
      { id: "node", label: "Node.js 22 LTS", hint: "widest hosting and ecosystem support" },
      { id: "deno", label: "Deno 2", hint: "secure by default, npm compatible" },
    ],
  },
  {
    key: "framework",
    label: "HTTP framework",
    question: "Which HTTP framework?",
    fallback: "hono",
    choices: [
      { id: "hono", label: "Hono", hint: "tiny, Web-standard, runs on node/bun/edge. Default." },
      { id: "fastify", label: "Fastify", hint: "battle-tested Node perf and plugin ecosystem" },
      { id: "nestjs", label: "NestJS", hint: "opinionated DI/modules, good for large teams" },
      { id: "elysia", label: "Elysia", hint: "Bun-native, end-to-end type safety" },
      { id: "express", label: "Express 5", hint: "boring and everywhere" },
    ],
  },
  {
    key: "database",
    label: "Database",
    question: "Which database?",
    fallback: "postgresql",
    choices: [
      { id: "postgresql", label: "PostgreSQL 17", hint: "the default answer for most products" },
      { id: "mysql", label: "MySQL 8", hint: "if your infra already speaks MySQL" },
      { id: "sqlite", label: "SQLite / libSQL", hint: "single file, great for MVP and edge" },
      { id: "mongodb", label: "MongoDB", hint: "document store" },
      { id: "none", label: "None", hint: "stateless service" },
    ],
  },
  {
    key: "orm",
    label: "ORM / query layer",
    question: "Which ORM or query layer?",
    fallback: "drizzle",
    choices: [
      { id: "drizzle", label: "Drizzle ORM", hint: "TS-first, SQL-shaped, no codegen daemon. Default." },
      { id: "prisma", label: "Prisma", hint: "best DX and Studio, heavier runtime" },
      { id: "typeorm", label: "TypeORM", hint: "decorator/entity style, pairs with NestJS" },
      { id: "mongoose", label: "Mongoose", hint: "for MongoDB" },
      { id: "none", label: "None", hint: "raw driver or no DB" },
    ],
  },
  {
    key: "validation",
    label: "Validation",
    question: "Which schema validation library?",
    fallback: "zod",
    choices: [
      { id: "zod", label: "Zod", hint: "de-facto standard, huge ecosystem. Default." },
      { id: "valibot", label: "Valibot", hint: "same idea, far smaller bundle" },
      { id: "typebox", label: "TypeBox", hint: "JSON-Schema native, fastest with Ajv" },
    ],
  },
  {
    key: "auth",
    label: "Auth",
    question: "Which auth approach?",
    fallback: "better-auth",
    choices: [
      { id: "better-auth", label: "Better Auth", hint: "self-hosted sessions + OAuth + 2FA. Default." },
      { id: "jwt", label: "JWT via jose", hint: "stateless tokens you control end to end" },
      { id: "none", label: "None", hint: "internal service, or auth at the gateway" },
    ],
  },
  {
    key: "cache",
    label: "Cache / queue",
    question: "Cache and background jobs?",
    fallback: "redis",
    choices: [
      { id: "redis", label: "Redis (ioredis)", hint: "cache + rate limit. Default." },
      { id: "redis-bullmq", label: "Redis + BullMQ", hint: "adds a real job queue with retries" },
      { id: "none", label: "None", hint: "add it when you actually need it" },
    ],
  },
  {
    key: "apiDocs",
    label: "API docs",
    question: "How should the API be documented?",
    fallback: "scalar",
    choices: [
      { id: "scalar", label: "OpenAPI + Scalar", hint: "generated from your schemas. Default." },
      { id: "swagger", label: "OpenAPI + Swagger UI", hint: "the familiar one" },
      { id: "none", label: "None", hint: "no docs endpoint" },
    ],
  },
  {
    key: "testing",
    label: "Testing",
    question: "Which test runner?",
    fallback: "vitest",
    choices: [
      { id: "vitest", label: "Vitest", hint: "fast, Jest-compatible API. Default." },
      { id: "bun-test", label: "bun:test", hint: "zero deps if you run on Bun" },
      { id: "jest", label: "Jest", hint: "if the org standard says so" },
      { id: "none", label: "None", hint: "add later" },
    ],
  },
  {
    key: "lint",
    label: "Lint / format",
    question: "Which lint and format toolchain?",
    fallback: "oxlint-prettier",
    choices: [
      { id: "oxlint-prettier", label: "Oxlint + Prettier", hint: "orders of magnitude faster than ESLint. Default." },
      { id: "biome", label: "Biome", hint: "one Rust binary for lint + format" },
      { id: "eslint-prettier", label: "ESLint + Prettier", hint: "maximum plugin coverage" },
    ],
  },
  {
    key: "logger",
    label: "Logger",
    question: "Which logger?",
    fallback: "pino",
    choices: [
      { id: "pino", label: "Pino", hint: "structured JSON, fastest. Default." },
      { id: "winston", label: "Winston", hint: "transport-heavy setups" },
      { id: "consola", label: "Consola", hint: "pretty dev output, minimal" },
    ],
  },
  {
    key: "dates",
    label: "Date handling",
    question: "Which date library?",
    fallback: "dayjs",
    choices: [
      { id: "dayjs", label: "Day.js", hint: "2kB, Moment-like API. Default." },
      { id: "date-fns", label: "date-fns", hint: "tree-shakeable functions" },
      { id: "none", label: "None", hint: "native Date only" },
    ],
  },
  {
    key: "container",
    label: "Containerization",
    question: "Container setup?",
    fallback: "docker-compose",
    choices: [
      { id: "docker-compose", label: "Dockerfile + compose", hint: "app + db + redis locally. Default." },
      { id: "dockerfile", label: "Dockerfile only", hint: "deploy target provides the services" },
      { id: "none", label: "None", hint: "no container files" },
    ],
  },
  {
    key: "ci",
    label: "CI",
    question: "CI pipeline?",
    fallback: "github-actions",
    choices: [
      { id: "github-actions", label: "GitHub Actions", hint: "lint + typecheck + test on PR. Default." },
      { id: "none", label: "None", hint: "no CI files" },
    ],
  },
  {
    key: "gitHooks",
    label: "Git hooks",
    question: "Pre-commit hooks?",
    fallback: "husky",
    choices: [
      { id: "husky", label: "Husky + lint-staged", hint: "the standard. Default." },
      { id: "lefthook", label: "Lefthook", hint: "single binary, parallel hooks" },
      { id: "none", label: "None", hint: "no hooks" },
    ],
  },
];

export type Stack = Record<string, string>;

export const DEFAULT_STACK: Stack = Object.fromEntries(
  CATEGORIES.map((c) => [c.key, c.fallback]),
);

export function resolveStack(overrides: Stack = {}): Stack {
  const stack: Stack = { ...DEFAULT_STACK };
  for (const category of CATEGORIES) {
    const value = overrides[category.key];
    if (value === undefined) continue;
    if (!category.choices.some((choice) => choice.id === value)) {
      throw new Error(
        `Invalid value "${value}" for ${category.key}. Allowed: ` +
          category.choices.map((c) => c.id).join(", "),
      );
    }
    stack[category.key] = value;
  }
  return stack;
}

/** Combinations that technically build but will bite later. */
export function lintStack(stack: Stack): string[] {
  const warnings: string[] = [];
  const sql = ["postgresql", "mysql", "sqlite"].includes(stack.database);
  if (stack.database === "mongodb" && !["mongoose", "none"].includes(stack.orm))
    warnings.push(`MongoDB works with "mongoose" or "none", not "${stack.orm}".`);
  if (sql && stack.orm === "mongoose")
    warnings.push("Mongoose is MongoDB-only; pick drizzle, prisma or typeorm.");
  if (stack.database === "none" && stack.orm !== "none")
    warnings.push(`ORM "${stack.orm}" is set but database is "none" - the ORM files are skipped.`);
  if (stack.testing === "bun-test" && stack.runtime !== "bun")
    warnings.push("bun:test requires the Bun runtime.");
  if (stack.framework === "elysia" && stack.runtime !== "bun")
    warnings.push("Elysia is Bun-native; expect friction on node/deno.");
  if (stack.auth === "better-auth" && stack.database === "none")
    warnings.push("Better Auth needs a database to store sessions.");
  return warnings;
}

export function summarize(stack: Stack): string {
  return CATEGORIES.map((c) => {
    const choice = c.choices.find((x) => x.id === stack[c.key]);
    return `- **${c.label}**: ${choice ? choice.label : stack[c.key]}`;
  }).join("\n");
}
