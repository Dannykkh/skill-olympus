const test = require("node:test");
const { isolatedHomeEnv } = require("./isolated-home-env");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const installer = path.resolve(__dirname, "../../install-mcp-opencode.js");

function fixture(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "opencode-mcp 한국어 "));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const config = path.join(home, "custom config");
  const plugin = path.join(config, "plugins", "olympus-mcp.js");
  const runtime = path.join(home, ".claude/.olympus/runtime-modules/orchestrator/mcp-server/dist/index.js");
  fs.mkdirSync(path.dirname(runtime), { recursive: true });
  fs.writeFileSync(runtime, "");
  const sqlite = path.resolve(path.dirname(runtime), "../node_modules/better-sqlite3/index.js");
  fs.mkdirSync(path.dirname(sqlite), { recursive: true });
  fs.writeFileSync(sqlite, 'module.exports = class { constructor(file) { if (file !== ":memory:") throw Error(); } close() {} };');
  fs.mkdirSync(config);
  const run = (...args) => spawnSync(process.execPath, [installer, ...args], {
    env: isolatedHomeEnv(home, { OPENCODE_CONFIG_DIR: config }),
    cwd: home, encoding: "utf8", windowsHide: true,
  });
  return { config, plugin, runtime, sqlite, run };
}

test("OpenCode applies MCP defaults only for missing names and leaves the user's JSONC untouched", async (t) => {
  const { config, plugin, runtime, run } = fixture(t);
  const file = path.join(config, "opencode.jsonc");
  const original = '{\r\n // prefer project settings\r\n "mcp": {"playwright": {"enabled":false}},\r\n}\r\n';
  fs.writeFileSync(file, original);
  assert.equal(run("--check").status, 1);
  assert.equal(fs.existsSync(plugin), false);
  const result = run("--register");
  assert.equal(result.status, 0, result.stderr);
  const source = fs.readFileSync(plugin);
  assert.equal(run("--register").status, 0);
  assert.equal(run("--check").status, 0);
  assert.deepEqual(fs.readFileSync(plugin), source);
  const pluginModule = await import("data:text/javascript;base64," + source.toString("base64"));
  const hooks = await pluginModule.default();
  const fresh = {};
  await hooks.config(fresh);
  assert.deepEqual(fresh.mcp, {
    playwright: { type: "local", command: ["npx", "-y", "@playwright/mcp@latest"] },
    orchestrator: { type: "local", command: ["node", runtime], environment: { ORCHESTRATOR_WORKER_ID: "pm" } },
  });
  const merged = { mcp: { playwright: { enabled: false }, custom: { type: "remote", url: "https://example.org" } } };
  await hooks.config(merged);
  assert.deepEqual(merged.mcp.playwright, { enabled: false });
  assert.deepEqual(merged.mcp.orchestrator, fresh.mcp.orchestrator);
  merged.mcp.orchestrator = { type: "local", command: ["custom"] };
  await hooks.config(merged);
  assert.deepEqual(merged.mcp.orchestrator.command, ["custom"]);
  assert.equal(merged.mcp.custom.url, "https://example.org");
  fs.unlinkSync(runtime);
  assert.equal(run("--check").status, 1);
  assert.equal(run("--uninstall").status, 0);
  assert.equal(run("--uninstall").status, 0);
  assert.equal(fs.existsSync(plugin), false);
  assert.equal(fs.readFileSync(file, "utf8"), original);
  assert.equal(fs.existsSync(path.join(config, "opencode.json")), false);
});

test("OpenCode preserves foreign and edited MCP plugins on registration, check and removal", (t) => {
  const { plugin, run } = fixture(t);
  assert.equal(run("--register").status, 0);
  const managed = fs.readFileSync(plugin, "utf8");
  for (const contents of [managed + "// user edit", "export default async () => ({});"]) {
    fs.writeFileSync(plugin, contents);
    for (const mode of ["--register", "--check", "--uninstall"]) {
      const result = run(mode);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /Preserved/);
      assert.equal(fs.readFileSync(plugin, "utf8"), contents);
    }
  }
});

test("OpenCode rejects implicit registration and a missing runtime before creating the plugin", (t) => {
  const { plugin, runtime, run } = fixture(t);
  assert.equal(run().status, 1);
  assert.equal(run("--register", "--uninstall").status, 1);
  fs.unlinkSync(runtime);
  const result = run("--register");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /runtime missing/);
  assert.equal(fs.existsSync(path.dirname(plugin)), false);
});

test("OpenCode check reports a stale native SQLite dependency without changing the shared runtime", (t) => {
  const { sqlite, plugin, run } = fixture(t);
  assert.equal(run("--register").status, 0);
  const original = fs.readFileSync(plugin);
  const broken = 'module.exports = class { constructor() { throw Error("invalid ABI"); } };';
  fs.writeFileSync(sqlite, broken);
  const result = run("--check");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /better-sqlite3.*ABI/);
  assert.equal(fs.readFileSync(sqlite, "utf8"), broken);
  assert.deepEqual(fs.readFileSync(plugin), original);
});

test("OpenCode refuses to write through a linked plugins directory", (t) => {
  const { config, plugin, run } = fixture(t);
  const elsewhere = path.join(config, "other");
  fs.mkdirSync(elsewhere);
  fs.symlinkSync(elsewhere, path.dirname(plugin), process.platform === "win32" ? "junction" : "dir");
  assert.equal(run("--register").status, 1);
  assert.deepEqual(fs.readdirSync(elsewhere), []);
});
