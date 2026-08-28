import { summarize, type Stack } from "./stack.js";

export type FileMap = Record<string, string>;

const SQL = ["postgresql", "mysql", "sqlite"];

/** Package manager + run commands implied by the runtime. */
function runtimeCmds(runtime: string) {
  if (runtime === "bun")
    return { pm: "bun", install: "bun install", exec: "bunx", run: "bun run", node: "bun" };
  if (runtime === "deno")
    return { pm: "deno", install: "deno install", exec: "deno run -A npm:", run: "deno task", node: "deno run -A" };
  return { pm: "npm", install: "npm install", exec: "npx", run: "npm run", node: "node" };
}

function dbUrl(database: string) {
  switch (database) {
    case "postgresql":
      return "postgresql://postgres:postgres@localhost:5432/app";
    case "mysql":
      return "mysql://root:root@localhost:3306/app";
    case "sqlite":
      return "file:./data/app.db";
    case "mongodb":
      return "mongodb://localhost:27017/app";
    default:
      return "";
  }
}

// ---------------------------------------------------------------- dependencies

function deps(stack: Stack) {
  const d: Record<string, string> = {};
  const dev: Record<string, string> = {};

  dev.typescript = "^7.0.2";
  if (stack.runtime === "bun") dev["@types/bun"] = "latest";
  if (stack.runtime === "node") {
    dev["@types/node"] = "^26.4.0";
    dev.tsx = "^4.23.12";
  }

  // framework
  if (stack.framework === "hono") {
    d.hono = "^4.13.5";
    if (stack.runtime === "node") d["@hono/node-server"] = "^2.1.1";
  }
  if (stack.framework === "fastify") d.fastify = "^5.12.1";
  if (stack.framework === "express") {
    d.express = "^5.2.1";
    dev["@types/express"] = "^5.0.6";
  }
  if (stack.framework === "elysia") d.elysia = "^1.4.30";
  if (stack.framework === "nestjs") {
    Object.assign(d, {
      "@nestjs/common": "^12.0.1",
      "@nestjs/core": "^12.0.1",
      "@nestjs/platform-express": "^12.0.1",
      "reflect-metadata": "^0.2.2",
      rxjs: "^7.8.2",
    });
    dev["@nestjs/cli"] = "^12.0.0";
  }

  // validation
  if (stack.validation === "zod") d.zod = "^4.4.3";
  if (stack.validation === "valibot") d.valibot = "^1.4.2";
  if (stack.validation === "typebox") d["@sinclair/typebox"] = "^0.34.52";

  // db + orm
  if (stack.orm === "drizzle" && SQL.includes(stack.database)) {
    d["drizzle-orm"] = "^0.45.2";
    dev["drizzle-kit"] = "^0.31.10";
    if (stack.database === "postgresql") d.postgres = "^3.4.9";
    if (stack.database === "mysql") d.mysql2 = "^3.24.2";
    if (stack.database === "sqlite") d["@libsql/client"] = "^0.17.4";
  }
  if (stack.orm === "prisma" && stack.database !== "none") {
    d["@prisma/client"] = "^7.10.0";
    dev.prisma = "^7.10.0";
  }
  if (stack.orm === "typeorm" && stack.database !== "none") {
    d.typeorm = "^1.1.0";
    d["reflect-metadata"] = "^0.2.2";
    if (stack.database === "postgresql") d.pg = "^8.23.0";
    if (stack.database === "mysql") d.mysql2 = "^3.24.2";
  }
  if (stack.orm === "mongoose") d.mongoose = "^9.9.4";

  // auth
  if (stack.auth === "better-auth") d["better-auth"] = "^1.7.2";
  if (stack.auth === "jwt") d.jose = "^6.2.10";

  // cache / queue
  if (stack.cache !== "none") d.ioredis = "^6.0.0";
  if (stack.cache === "redis-bullmq") d.bullmq = "^6.3.1";

  // api docs (wired for hono / fastify, manual elsewhere)
  if (stack.apiDocs !== "none" && stack.framework === "hono") {
    d["@hono/zod-openapi"] = "^1.6.1";
    d[stack.apiDocs === "scalar" ? "@scalar/hono-api-reference" : "@hono/swagger-ui"] =
      stack.apiDocs === "scalar" ? "^0.11.16" : "^0.6.1";
  }
  if (stack.apiDocs !== "none" && stack.framework === "fastify") {
    d["@fastify/swagger"] = "^9.8.1";
    d[stack.apiDocs === "scalar" ? "@scalar/fastify-api-reference" : "@fastify/swagger-ui"] =
      stack.apiDocs === "scalar" ? "^1.66.1" : "^6.1.1";
  }

  // logger
  if (stack.logger === "pino") {
    d.pino = "^10.3.1";
    dev["pino-pretty"] = "^13.1.3";
  }
  if (stack.logger === "winston") d.winston = "^3.19.0";
  if (stack.logger === "consola") d.consola = "^3.4.2";

  // dates
  if (stack.dates === "dayjs") d.dayjs = "^1.11.23";
  if (stack.dates === "date-fns") d["date-fns"] = "^4.4.0";

  // testing
  if (stack.testing === "vitest") dev.vitest = "^4.1.11";
  if (stack.testing === "jest") {
    Object.assign(dev, { jest: "^30.4.2", "ts-jest": "^29.4.12", "@types/jest": "^30.0.0" });
  }

  // lint / format
  if (stack.lint === "oxlint-prettier") {
    dev.oxlint = "^1.80.0";
    dev.prettier = "^3.9.6";
  }
  if (stack.lint === "biome") dev["@biomejs/biome"] = "^2.5.11";
  if (stack.lint === "eslint-prettier") {
    Object.assign(dev, {
      eslint: "^10.9.1",
      "typescript-eslint": "^8.68.0",
      "@eslint/js": "^10.0.1",
      prettier: "^3.9.6",
      "eslint-config-prettier": "^10.1.8",
    });
  }

  // hooks
  if (stack.gitHooks === "husky") {
    dev.husky = "^9.1.7";
    dev["lint-staged"] = "^17.4.1";
  }
  if (stack.gitHooks === "lefthook") dev.lefthook = "^2.1.10";

  return { dependencies: sorted(d), devDependencies: sorted(dev) };
}

function sorted(o: Record<string, string>) {
  return Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
}

function scripts(stack: Stack) {
  const { run, exec } = runtimeCmds(stack.runtime);
  const s: Record<string, string> = {};

  if (stack.runtime === "bun") {
    s.dev = "bun run --hot src/index.ts";
    s.start = "bun run src/index.ts";
  } else if (stack.runtime === "deno") {
    s.dev = "deno run -A --watch src/index.ts";
    s.start = "deno run -A src/index.ts";
  } else {
    s.dev = "tsx watch src/index.ts";
    s.build = "tsc -p tsconfig.json";
    s.start = "node dist/index.js";
  }

  s.typecheck = "tsc --noEmit";

  if (stack.lint === "oxlint-prettier") {
    s.lint = "oxlint .";
    s.format = "prettier --write .";
  } else if (stack.lint === "biome") {
    s.lint = "biome check .";
    s.format = "biome check --write .";
  } else {
    s.lint = "eslint .";
    s.format = "prettier --write .";
  }

  if (stack.testing === "vitest") s.test = "vitest run";
  if (stack.testing === "bun-test") s.test = "bun test";
  if (stack.testing === "jest") s.test = "jest";

  if (stack.orm === "drizzle" && SQL.includes(stack.database)) {
    s["db:generate"] = `${exec} drizzle-kit generate`;
    s["db:migrate"] = `${exec} drizzle-kit migrate`;
    s["db:studio"] = `${exec} drizzle-kit studio`;
  }
  if (stack.orm === "prisma" && stack.database !== "none") {
    s["db:generate"] = "prisma generate";
    s["db:migrate"] = "prisma migrate dev";
    s["db:studio"] = "prisma studio";
  }
  if (stack.gitHooks === "husky") s.prepare = "husky";
  if (stack.gitHooks === "lefthook") s.prepare = `${run} lefthook install`;

  return s;
}

// ---------------------------------------------------------------- source files

function envFile(stack: Stack) {
  const lines = ["NODE_ENV=development", "PORT=3000", "LOG_LEVEL=debug"];
  if (stack.database !== "none") lines.push(`DATABASE_URL=${dbUrl(stack.database)}`);
  if (stack.cache !== "none") lines.push("REDIS_URL=redis://localhost:6379");
  if (stack.auth === "better-auth") {
    lines.push("BETTER_AUTH_SECRET=change-me-32-chars-minimum-secret");
    lines.push("BETTER_AUTH_URL=http://localhost:3000");
  }
  if (stack.auth === "jwt") lines.push("JWT_SECRET=change-me-32-chars-minimum-secret");
  return lines.join("\n") + "\n";
}

function envSource(stack: Stack) {
  const fields = [
    `  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),`,
    `  PORT: z.coerce.number().int().positive().default(3000),`,
    `  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),`,
  ];
  if (stack.database !== "none") fields.push(`  DATABASE_URL: z.string().min(1),`);
  if (stack.cache !== "none") fields.push(`  REDIS_URL: z.string().min(1),`);
  if (stack.auth === "better-auth") {
    fields.push(`  BETTER_AUTH_SECRET: z.string().min(32),`);
    fields.push(`  BETTER_AUTH_URL: z.url(),`);
  }
  if (stack.auth === "jwt") fields.push(`  JWT_SECRET: z.string().min(32),`);

  return `import { z } from "zod";

/**
 * Fail fast at boot instead of at 3am with "undefined is not a string".
 */
const schema = z.object({
${fields.join("\n")}
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment:", z.treeifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
export type Env = typeof env;
`;
}

function loggerSource(stack: Stack) {
  if (stack.logger === "winston")
    return `import winston from "winston";
import { env } from "../env.js";

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});
`;
  if (stack.logger === "consola")
    return `import { consola } from "consola";
import { env } from "../env.js";

export const logger = consola.withTag("app");
consola.level = env.NODE_ENV === "production" ? 3 : 4;
`;
  return `import pino from "pino";
import { env } from "../env.js";

export const logger = pino({
  level: env.LOG_LEVEL,
  transport:
    env.NODE_ENV === "development"
      ? { target: "pino-pretty", options: { colorize: true } }
      : undefined,
});
`;
}

function dbSource(stack: Stack): FileMap {
  if (stack.database === "none" || stack.orm === "none") return {};

  if (stack.orm === "drizzle" && SQL.includes(stack.database)) {
    const client =
      stack.database === "postgresql"
        ? `import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../env.js";
import * as schema from "./schema.js";

const client = postgres(env.DATABASE_URL, { max: 10 });
export const db = drizzle(client, { schema });`
        : stack.database === "mysql"
          ? `import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { env } from "../env.js";
import * as schema from "./schema.js";

const pool = mysql.createPool(env.DATABASE_URL);
export const db = drizzle(pool, { schema, mode: "default" });`
          : `import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { env } from "../env.js";
import * as schema from "./schema.js";

const client = createClient({ url: env.DATABASE_URL });
export const db = drizzle(client, { schema });`;

    const table =
      stack.database === "postgresql"
        ? `import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;`
        : stack.database === "mysql"
          ? `import { mysqlTable, timestamp, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;`
          : `import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;`;

    const dialect =
      stack.database === "postgresql" ? "postgresql" : stack.database === "mysql" ? "mysql" : "turso";

    return {
      "src/db/index.ts": client + "\n",
      "src/db/schema.ts": table + "\n",
      "drizzle.config.ts": `import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "${dialect}",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
`,
    };
  }

  if (stack.orm === "prisma") {
    const provider =
      stack.database === "postgresql"
        ? "postgresql"
        : stack.database === "mysql"
          ? "mysql"
          : stack.database === "sqlite"
            ? "sqlite"
            : "mongodb";
    return {
      "prisma/schema.prisma": `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "${provider}"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(uuid())
  email     String   @unique
  name      String?
  createdAt DateTime @default(now())
}
`,
      "src/db/index.ts": `import { PrismaClient } from "@prisma/client";

export const db = new PrismaClient();
`,
    };
  }

  if (stack.orm === "mongoose") {
    return {
      "src/db/index.ts": `import mongoose from "mongoose";
import { env } from "../env.js";

export async function connectDb() {
  await mongoose.connect(env.DATABASE_URL);
}
`,
      "src/db/schema.ts": `import { Schema, model } from "mongoose";

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true },
    name: String,
  },
  { timestamps: true },
);

export const User = model("User", userSchema);
`,
    };
  }

  if (stack.orm === "typeorm") {
    return {
      "src/db/index.ts": `import "reflect-metadata";
import { DataSource } from "typeorm";
import { env } from "../env.js";
import { User } from "./schema.js";

export const dataSource = new DataSource({
  type: "${stack.database === "mysql" ? "mysql" : "postgres"}",
  url: env.DATABASE_URL,
  entities: [User],
  synchronize: env.NODE_ENV !== "production",
});
`,
      "src/db/schema.ts": `import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ unique: true })
  email!: string;

  @Column({ nullable: true })
  name?: string;

  @CreateDateColumn()
  createdAt!: Date;
}
`,
    };
  }

  return {};
}

function cacheSource(stack: Stack): FileMap {
  if (stack.cache === "none") return {};
  const files: FileMap = {
    "src/lib/redis.ts": `import { Redis } from "ioredis";
import { env } from "../env.js";

export const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
`,
  };
  if (stack.cache === "redis-bullmq") {
    files["src/lib/queue.ts"] = `import { Queue, Worker } from "bullmq";
import { redis } from "./redis.js";
import { logger } from "./logger.js";

export const emailQueue = new Queue("email", { connection: redis });

// Start this in a separate process in production.
export function startEmailWorker() {
  return new Worker(
    "email",
    async (job) => {
      logger.info({ jobId: job.id, data: job.data }, "processing email job");
    },
    { connection: redis },
  );
}
`;
  }
  return files;
}

function authSource(stack: Stack): FileMap {
  if (stack.auth === "jwt")
    return {
      "src/lib/auth.ts": `import { SignJWT, jwtVerify } from "jose";
import { env } from "../env.js";

const secret = new TextEncoder().encode(env.JWT_SECRET);

export async function signToken(payload: Record<string, unknown>, expiresIn = "7d") {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);
}

export async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, secret);
  return payload;
}
`,
    };

  if (stack.auth === "better-auth")
    return {
      "src/lib/auth.ts": `import { betterAuth } from "better-auth";
import { env } from "../env.js";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  emailAndPassword: { enabled: true },
  // database: see https://better-auth.com/docs/adapters for your ORM adapter
});
`,
    };

  return {};
}

function appSource(stack: Stack): FileMap {
  const isBun = stack.runtime === "bun";
  const files: FileMap = {};

  if (stack.framework === "hono") {
    const listen = isBun
      ? `export default { port: env.PORT, fetch: app.fetch };
logger.info(\`listening on :\${env.PORT}\`);`
      : stack.runtime === "deno"
        ? `Deno.serve({ port: env.PORT }, app.fetch);
logger.info(\`listening on :\${env.PORT}\`);`
        : `import { serve } from "@hono/node-server";

serve({ fetch: app.fetch, port: env.PORT }, () => {
  logger.info(\`listening on :\${env.PORT}\`);
});`;

    files["src/index.ts"] = `import { Hono } from "hono";
import { requestId } from "hono/request-id";
import { env } from "./env.js";
import { logger } from "./lib/logger.js";
import { health } from "./routes/health.js";
${stack.auth === "better-auth" ? `import { auth } from "./lib/auth.js";\n` : ""}
export const app = new Hono();

app.use("*", requestId());
app.route("/health", health);
${stack.auth === "better-auth" ? `app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));\n` : ""}
app.onError((err, c) => {
  logger.error({ err, requestId: c.get("requestId") }, "unhandled error");
  return c.json({ error: "Internal Server Error" }, 500);
});

app.notFound((c) => c.json({ error: "Not Found" }, 404));

${listen}
`;

    files["src/routes/health.ts"] = `import { Hono } from "hono";

export const health = new Hono().get("/", (c) =>
  c.json({ status: "ok", uptime: process.uptime() }),
);
`;
  }

  if (stack.framework === "fastify") {
    files["src/index.ts"] = `import Fastify from "fastify";
import { env } from "./env.js";
import { logger } from "./lib/logger.js";
import { health } from "./routes/health.js";

export const app = Fastify({ loggerInstance: logger as never });

await app.register(health, { prefix: "/health" });

app.setErrorHandler((err, _req, reply) => {
  logger.error({ err }, "unhandled error");
  reply.status(500).send({ error: "Internal Server Error" });
});

await app.listen({ port: env.PORT, host: "0.0.0.0" });
`;
    files["src/routes/health.ts"] = `import type { FastifyInstance } from "fastify";

export async function health(app: FastifyInstance) {
  app.get("/", async () => ({ status: "ok", uptime: process.uptime() }));
}
`;
  }

  if (stack.framework === "express") {
    files["src/index.ts"] = `import express from "express";
import { env } from "./env.js";
import { logger } from "./lib/logger.js";
import { health } from "./routes/health.js";

export const app = express();

app.use(express.json());
app.use("/health", health);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error({ err }, "unhandled error");
  res.status(500).json({ error: "Internal Server Error" });
});

app.listen(env.PORT, () => logger.info(\`listening on :\${env.PORT}\`));
`;
    files["src/routes/health.ts"] = `import { Router } from "express";

export const health = Router().get("/", (_req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});
`;
  }

  if (stack.framework === "elysia") {
    files["src/index.ts"] = `import { Elysia } from "elysia";
import { env } from "./env.js";
import { logger } from "./lib/logger.js";
import { health } from "./routes/health.js";

export const app = new Elysia()
  .use(health)
  .onError(({ error, code }) => {
    logger.error({ error, code }, "unhandled error");
    return { error: "Internal Server Error" };
  })
  .listen(env.PORT);

logger.info(\`listening on :\${env.PORT}\`);
`;
    files["src/routes/health.ts"] = `import { Elysia } from "elysia";

export const health = new Elysia().get("/health", () => ({
  status: "ok",
  uptime: process.uptime(),
}));
`;
  }

  if (stack.framework === "nestjs") {
    files["src/index.ts"] = `import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { env } from "./env.js";
import { logger } from "./lib/logger.js";

const app = await NestFactory.create(AppModule);
await app.listen(env.PORT);
logger.info(\`listening on :\${env.PORT}\`);
`;
    files["src/app.module.ts"] = `import { Module } from "@nestjs/common";
import { HealthController } from "./routes/health.js";

@Module({ controllers: [HealthController] })
export class AppModule {}
`;
    files["src/routes/health.ts"] = `import { Controller, Get } from "@nestjs/common";

@Controller("health")
export class HealthController {
  @Get()
  check() {
    return { status: "ok", uptime: process.uptime() };
  }
}
`;
  }

  return files;
}

function testSource(stack: Stack): FileMap {
  if (stack.testing === "none") return {};
  const importLine = stack.testing === "bun-test" ? `from "bun:test"` : `from "vitest"`;
  if (stack.testing === "jest")
    return {
      "jest.config.js": `export default {
  preset: "ts-jest/presets/default-esm",
  testEnvironment: "node",
  extensionsToTreatAsEsm: [".ts"],
};
`,
      "src/routes/health.test.ts": `import { describe, expect, it } from "@jest/globals";

describe("health", () => {
  it("reports uptime", () => {
    expect(process.uptime()).toBeGreaterThan(0);
  });
});
`,
    };

  const files: FileMap = {
    "src/routes/health.test.ts": `import { describe, expect, it } ${importLine};

describe("health", () => {
  it("reports uptime", () => {
    expect(process.uptime()).toBeGreaterThan(0);
  });
});
`,
  };
  if (stack.testing === "vitest")
    files["vitest.config.ts"] = `import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
`;
  return files;
}

function lintFiles(stack: Stack): FileMap {
  if (stack.lint === "biome")
    return {
      "biome.json": `{
  "$schema": "https://biomejs.dev/schemas/2.5.11/schema.json",
  "files": { "includes": ["src/**/*.ts", "*.ts", "*.json"] },
  "formatter": { "enabled": true, "indentStyle": "space", "indentWidth": 2, "lineWidth": 100 },
  "linter": { "enabled": true, "rules": { "recommended": true } }
}
`,
    };
  if (stack.lint === "eslint-prettier")
    return {
      "eslint.config.js": `import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettier from "eslint-config-prettier";

export default tseslint.config(
  { ignores: ["dist/**", "node_modules/**"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
);
`,
      ".prettierrc": `{
  "semi": true,
  "singleQuote": false,
  "printWidth": 100,
  "trailingComma": "all"
}
`,
    };
  return {
    ".oxlintrc.json": `{
  "$schema": "https://raw.githubusercontent.com/oxc-project/oxc/main/npm/oxlint/configuration_schema.json",
  "plugins": ["typescript", "unicorn", "import", "promise"],
  "categories": { "correctness": "error", "suspicious": "warn", "perf": "warn" },
  "ignorePatterns": ["dist", "node_modules", "drizzle"]
}
`,
    ".prettierrc": `{
  "semi": true,
  "singleQuote": false,
  "printWidth": 100,
  "trailingComma": "all"
}
`,
  };
}

function containerFiles(stack: Stack, name: string): FileMap {
  if (stack.container === "none") return {};

  const dockerfile =
    stack.runtime === "bun"
      ? `FROM oven/bun:1-alpine AS deps
WORKDIR /app
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile --production

FROM oven/bun:1-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
EXPOSE 3000
USER bun
CMD ["bun", "run", "src/index.ts"]
`
      : stack.runtime === "deno"
        ? `FROM denoland/deno:alpine
WORKDIR /app
COPY . .
RUN deno cache src/index.ts
EXPOSE 3000
USER deno
CMD ["run", "-A", "src/index.ts"]
`
        : `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
EXPOSE 3000
USER node
CMD ["node", "dist/index.js"]
`;

  const files: FileMap = {
    Dockerfile: dockerfile,
    ".dockerignore": "node_modules\ndist\n.git\n.env\n*.log\n",
  };

  if (stack.container !== "docker-compose") return files;

  const services: string[] = [
    `  app:
    build: .
    ports:
      - "\${PORT:-3000}:3000"
    env_file: .env
    environment:
      NODE_ENV: development
    depends_on:${
      stack.database === "postgresql" || stack.database === "mysql" || stack.database === "mongodb"
        ? "\n      db:\n        condition: service_healthy"
        : ""
    }${stack.cache !== "none" ? "\n      redis:\n        condition: service_started" : ""}${
      stack.database === "sqlite" || stack.database === "none"
        ? stack.cache === "none"
          ? " []"
          : ""
        : ""
    }`,
  ];

  if (stack.database === "postgresql")
    services.push(`  db:
    image: postgres:17-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: app
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10`);

  if (stack.database === "mysql")
    services.push(`  db:
    image: mysql:8
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: app
    ports:
      - "3306:3306"
    volumes:
      - mysqldata:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      interval: 5s
      retries: 10`);

  if (stack.database === "mongodb")
    services.push(`  db:
    image: mongo:8
    ports:
      - "27017:27017"
    volumes:
      - mongodata:/data/db
    healthcheck:
      test: ["CMD", "mongosh", "--eval", "db.adminCommand('ping')"]
      interval: 5s
      retries: 10`);

  if (stack.cache !== "none")
    services.push(`  redis:
    image: redis:8-alpine
    ports:
      - "6379:6379"
    volumes:
      - redisdata:/data`);

  const volumes: string[] = [];
  if (stack.database === "postgresql") volumes.push("  pgdata:");
  if (stack.database === "mysql") volumes.push("  mysqldata:");
  if (stack.database === "mongodb") volumes.push("  mongodata:");
  if (stack.cache !== "none") volumes.push("  redisdata:");

  files["docker-compose.yml"] =
    `name: ${name}\n\nservices:\n${services.join("\n\n")}\n` +
    (volumes.length ? `\nvolumes:\n${volumes.join("\n")}\n` : "");

  return files;
}

function ciFiles(stack: Stack): FileMap {
  if (stack.ci === "none") return {};
  const setup =
    stack.runtime === "bun"
      ? `      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: latest
      - run: bun install --frozen-lockfile`
      : stack.runtime === "deno"
        ? `      - uses: denoland/setup-deno@v2
        with:
          deno-version: v2.x`
        : `      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci`;

  const run = stack.runtime === "bun" ? "bun run" : stack.runtime === "deno" ? "deno task" : "npm run";
  const steps = [`      - run: ${run} lint`, `      - run: ${run} typecheck`];
  if (stack.testing !== "none") steps.push(`      - run: ${run} test`);

  return {
    ".github/workflows/ci.yml": `name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
${setup}
${steps.join("\n")}
`,
  };
}

function hookFiles(stack: Stack): FileMap {
  if (stack.gitHooks === "lefthook")
    return {
      "lefthook.yml": `pre-commit:
  parallel: true
  commands:
    lint:
      glob: "*.{ts,tsx}"
      run: ${runtimeCmds(stack.runtime).exec} oxlint {staged_files}
    typecheck:
      run: ${runtimeCmds(stack.runtime).exec} tsc --noEmit
`,
    };
  if (stack.gitHooks === "husky")
    return {
      ".husky/pre-commit": `${runtimeCmds(stack.runtime).exec} lint-staged\n`,
    };
  return {};
}

function tsconfig(stack: Stack) {
  const node = stack.runtime === "node";
  return `{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "${node ? "NodeNext" : "ESNext"}",
    "moduleResolution": "${node ? "NodeNext" : "Bundler"}",
    "types": [${stack.runtime === "bun" ? '"bun"' : node ? '"node"' : ""}],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "verbatimModuleSyntax": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "isolatedModules": true,${
      stack.orm === "typeorm" || stack.framework === "nestjs"
        ? '\n    "experimentalDecorators": true,\n    "emitDecoratorMetadata": true,'
        : ""
    }
    "outDir": "dist",
    "rootDir": "."
  },
  "include": ["src/**/*.ts", "*.config.ts"],
  "exclude": ["node_modules", "dist"]
}
`;
}

function projectReadme(name: string, stack: Stack) {
  const { install, run } = runtimeCmds(stack.runtime);
  const steps = [`${install}`, `cp .env.example .env`];
  if (stack.container === "docker-compose" && stack.database !== "none")
    steps.push(`docker compose up -d ${stack.database !== "sqlite" ? "db" : ""}${stack.cache !== "none" ? " redis" : ""}`.trim());
  if (stack.orm === "drizzle" && SQL.includes(stack.database)) steps.push(`${run} db:generate && ${run} db:migrate`);
  if (stack.orm === "prisma" && stack.database !== "none") steps.push(`${run} db:migrate`);
  steps.push(`${run} dev`);

  return `# ${name}

Generated by [pe-be-template-mcp](https://www.npmjs.com/package/pe-be-template-mcp).

## Stack

${summarize(stack)}

## Getting started

\`\`\`bash
${steps.join("\n")}
\`\`\`

Then: http://localhost:3000/health

## Scripts

${Object.entries(scripts(stack))
  .map(([k, v]) => `- \`${run} ${k}\` - \`${v}\``)
  .join("\n")}

## Layout

\`\`\`
src/
  index.ts        app entry + error handling
  env.ts          validated environment (fails fast at boot)
  routes/         HTTP routes
  lib/            logger${stack.cache !== "none" ? ", redis" : ""}${stack.auth !== "none" ? ", auth" : ""}${
    stack.database !== "none" && stack.orm !== "none" ? "\n  db/             connection + schema" : ""
  }
\`\`\`
`;
}

// ---------------------------------------------------------------- entry point

export function buildFiles(name: string, stack: Stack): FileMap {
  const { dependencies, devDependencies } = deps(stack);

  const pkg: Record<string, unknown> = {
    name,
    version: "0.1.0",
    private: true,
    type: "module",
    scripts: scripts(stack),
    dependencies,
    devDependencies,
  };
  if (stack.gitHooks === "husky") {
    pkg["lint-staged"] = {
      "*.{ts,js,json,md}": stack.lint === "biome" ? ["biome check --write"] : ["prettier --write"],
      "*.ts": stack.lint === "eslint-prettier" ? ["eslint --fix"] : ["oxlint"],
    };
  }

  const files: FileMap = {
    "package.json": JSON.stringify(pkg, null, 2) + "\n",
    "tsconfig.json": tsconfig(stack),
    ".gitignore": `node_modules/\ndist/\n.env\n*.log\n.DS_Store\ncoverage/\n${
      stack.database === "sqlite" ? "data/\n" : ""
    }`,
    ".env.example": envFile(stack),
    "README.md": projectReadme(name, stack),
    "src/lib/logger.ts": loggerSource(stack),
    ...appSource(stack),
    ...dbSource(stack),
    ...cacheSource(stack),
    ...authSource(stack),
    ...testSource(stack),
    ...lintFiles(stack),
    ...containerFiles(stack, name),
    ...ciFiles(stack),
    ...hookFiles(stack),
  };

  // env.ts assumes zod; other validators get the same shape with their own API.
  if (stack.validation === "zod") files["src/env.ts"] = envSource(stack);
  else
    files["src/env.ts"] = `// TODO: port this to ${stack.validation}. Shape:
${envFile(stack)
  .trim()
  .split("\n")
  .map((l) => `//   ${l}`)
  .join("\n")}
export const env = process.env as unknown as Record<string, string>;
`;

  return files;
}
