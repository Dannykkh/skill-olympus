#!/usr/bin/env node
"use strict";

// Register at config-load time. OpenCode merges project and global JSON/JSONC
// before running the hook, so even a project-level { enabled: false } wins.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { opencodeConfigDir, read, digest, atomicWrite } = require("./scripts/install-state");
const { config: playwright } = require("./mcp-configs/playwright.json");

const runtime = path.join(os.homedir(), ".claude", ".olympus", "runtime-modules",
  "orchestrator", "mcp-server", "dist", "index.js");

function pluginSource() {
  const servers = {
    playwright: { type: "local", command: [playwright.command, ...playwright.args] },
    orchestrator: {
      type: "local",
      command: ["node", runtime],
      environment: { ORCHESTRATOR_WORKER_ID: "pm" },
    },
  };
  return `export default async function OlympusMcp() {
  return {
    async config(config) {
      config.mcp ??= {};
      const defaults = ${JSON.stringify(servers)};
      for (const [name, server] of Object.entries(defaults)) {
        if (!Object.hasOwn(config.mcp, name)) config.mcp[name] = server;
      }
    },
  };
}
`;
}

function run(mode) {
  if (process.argv.length !== 3 || !["--register", "--check", "--uninstall"].includes(mode)) {
    throw new Error("Usage: node install-mcp-opencode.js --register | --check | --uninstall");
  }
  const dir = path.join(opencodeConfigDir(), "plugins");
  const target = path.join(dir, "olympus-mcp.js");
  const stat = fs.lstatSync(dir, { throwIfNoEntry: false });
  if (stat && !stat.isDirectory()) throw new Error(`Expected a plugin directory: ${dir}`);
  const current = read(target);
  const marker = "// Managed by Olympus install-mcp-opencode.js sha256=";
  if (current) {
    const lineEnd = current.indexOf("\n");
    if (lineEnd < 0 || current.subarray(0, lineEnd).toString() !== marker + digest(current.subarray(lineEnd + 1))) {
      throw new Error(`Preserved an unmanaged or edited plugin: ${target}`);
    }
  }
  if (mode === "--uninstall") {
    if (current) fs.unlinkSync(target);
    console.log("OpenCode Olympus MCP plugin absent. Existing server settings preserved.");
    return;
  }
  if (!fs.statSync(runtime, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Orchestrator runtime missing: ${runtime}`);
  }
  const body = pluginSource();
  const expected = Buffer.from(marker + digest(body) + "\n" + body);
  if (!current?.equals(expected)) {
    if (mode === "--check") throw new Error(`Plugin missing or stale: ${target}`);
    if (current) atomicWrite(target, expected);
    else {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(target, expected, { flag: "wx", mode: 0o600 });
    }
  }
  if (mode === "--check") {
    // A previous install can have all expected files but target another Node ABI.
    const server = path.resolve(path.dirname(runtime), "..");
    try {
      const Database = require(path.join(server, "node_modules", "better-sqlite3"));
      new Database(":memory:").close();
    } catch {
      throw new Error(`Cannot load better-sqlite3 with Node ${process.version} (ABI ${process.versions.modules}) in ${server}. Check the Node version used to build Orchestrator.`);
    }
    console.log("OpenCode MCP plugin and local SQLite dependency verified. Server connections were not tested.");
  } else {
    console.log("OpenCode MCP plugin installed. Existing Playwright and Orchestrator settings take precedence.");
  }
}

try {
  run(process.argv[2]);
} catch (error) {
  console.error(`[opencode-mcp] ${error.message}`);
  process.exitCode = 1;
}
