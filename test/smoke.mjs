// Smallest thing that fails if the server or the generators break.
// Run: node test/smoke.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const entry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const child = spawn(process.execPath, [entry], { stdio: ["pipe", "pipe", "inherit"] });

let buffer = "";
const pending = new Map();
child.stdout.on("data", (chunk) => {
  buffer += chunk;
  let index;
  while ((index = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, index).trim();
    buffer = buffer.slice(index + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    const resolve = pending.get(msg.id);
    if (resolve) {
      pending.delete(msg.id);
      resolve(msg);
    }
  }
});

let nextId = 1;
function rpc(method, params) {
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
  });
}

const init = await rpc("initialize", {
  protocolVersion: "2025-06-18",
  // no elicitation capability -> exercises the text fallback path
  capabilities: {},
  clientInfo: { name: "smoke", version: "0" },
});
assert.equal(init.result.serverInfo.name, "pe-be-template");
child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");

const tools = await rpc("tools/list", {});
assert.deepEqual(
  tools.result.tools.map((t) => t.name).sort(),
  ["list_stack_options", "scaffold", "start_setup"],
);

const fallback = await rpc("tools/call", { name: "start_setup", arguments: {} });
assert.match(fallback.result.content[0].text, /does not support interactive prompts/);

const root = mkdtempSync(join(tmpdir(), "pe-be-"));
try {
  // default stack
  const out = await rpc("tools/call", {
    name: "scaffold",
    arguments: { projectName: "orders-api", targetDir: join(root, "default") },
  });
  assert.ok(!out.result.isError, out.result.content?.[0]?.text);
  const pkg = JSON.parse(readFileSync(join(root, "default", "package.json"), "utf8"));
  assert.equal(pkg.name, "orders-api");
  assert.ok(pkg.dependencies.hono && pkg.dependencies["drizzle-orm"] && pkg.dependencies.zod);
  assert.ok(readFileSync(join(root, "default", "docker-compose.yml"), "utf8").includes("postgres:17"));

  // overwrite guard
  const clash = await rpc("tools/call", {
    name: "scaffold",
    arguments: { projectName: "orders-api", targetDir: join(root, "default") },
  });
  assert.ok(clash.result.isError, "second scaffold must refuse to overwrite");

  // a custom stack that exercises the other branches
  const custom = await rpc("tools/call", {
    name: "scaffold",
    arguments: {
      projectName: "legacy-api",
      targetDir: join(root, "custom"),
      stack: {
        runtime: "node",
        framework: "express",
        database: "mysql",
        orm: "prisma",
        cache: "none",
        testing: "jest",
        lint: "biome",
        logger: "winston",
        gitHooks: "none",
      },
    },
  });
  assert.ok(!custom.result.isError, custom.result.content?.[0]?.text);
  const customPkg = JSON.parse(readFileSync(join(root, "custom", "package.json"), "utf8"));
  assert.ok(customPkg.dependencies.express && customPkg.devDependencies.tsx);
  assert.equal(customPkg.scripts.test, "jest");
  assert.ok(!customPkg.dependencies.ioredis);
  assert.ok(readFileSync(join(root, "custom", "prisma/schema.prisma"), "utf8").includes('provider = "mysql"'));

  // invalid choice is rejected, not silently ignored
  const bad = await rpc("tools/call", {
    name: "scaffold",
    arguments: { projectName: "x", targetDir: join(root, "bad"), stack: { framework: "spring" } },
  });
  assert.ok(bad.result.isError);
} finally {
  rmSync(root, { recursive: true, force: true });
  child.kill();
}

console.log("smoke ok");
