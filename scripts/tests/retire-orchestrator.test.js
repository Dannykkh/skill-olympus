// 옛 설치본의 Orchestrator 등록과 런타임을 치우되, 사용자가 직접 만든 등록은 남기는지 확인한다.
const test = require("node:test");
const { isolatedHomeEnv } = require("./isolated-home-env");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pruneStaleAssets } = require("../prune-stale-assets");

const script = path.resolve(__dirname, "../retire-orchestrator.js");

// 실제 CLI 대신 설정 파일에서 orchestrator 항목만 지우는 가짜 CLI를 쓴다.
const CLI_SHIM = `
const fs = require("fs"), path = require("path");
const [cli, ...args] = process.argv.slice(2);
fs.appendFileSync(process.env.CLI_CALLS_FILE, [cli, ...args].join(" ") + "\\n");
if (process.env.CLI_FAILS === "1") process.exit(1);
const home = process.env.USERPROFILE || process.env.HOME;
if (cli === "claude") {
  const file = path.join(process.env.CLAUDE_CONFIG_DIR || home, ".claude.json");
  const config = JSON.parse(fs.readFileSync(file, "utf8"));
  delete config.mcpServers.orchestrator;
  fs.writeFileSync(file, JSON.stringify(config));
} else {
  const file = path.join(process.env.CODEX_HOME, "config.toml");
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/\\[mcp_servers\\.orchestrator\\][\\s\\S]*?\\n(?=\\[)/, ""));
}
`;

function fixture(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "retire-orchestrator 한국어 "));
  t.after(() => fs.rmSync(home, { recursive: true, force: true, maxRetries: 3 }));
  const bin = path.join(home, "bin");
  const calls = path.join(home, "calls.log");
  const at = (...parts) => path.join(home, ...parts);
  const write = (file, text) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  };
  write(path.join(bin, "shim.js"), CLI_SHIM);
  for (const cli of ["claude", "codex"]) {
    if (process.platform === "win32") write(path.join(bin, `${cli}.cmd`), `@node "%~dp0shim.js" ${cli} %*\r\n`);
    else {
      write(path.join(bin, cli), `#!/bin/sh\nexec node "$(dirname "$0")/shim.js" ${cli} "$@"\n`);
      fs.chmodSync(path.join(bin, cli), 0o755);
    }
  }
  const runtimes = {
    claude: at(".claude", ".olympus", "runtime-modules", "orchestrator"),
    codex: at(".codex", ".olympus", "runtime-modules", "orchestrator"),
    antigravity: at(".gemini", "antigravity-cli", ".olympus", "runtime-modules", "orchestrator"),
  };
  for (const dir of Object.values(runtimes)) write(path.join(dir, "mcp-server", "dist", "index.js"), "// old\n");
  const entry = (cli) => path.join(runtimes[cli], "mcp-server", "dist", "index.js").replace(/\\/g, "/");
  const run = (targets, extra = {}) => {
    const result = spawnSync(process.execPath, [script, targets], {
      env: isolatedHomeEnv(home, {
        CODEX_HOME: at(".codex"),
        ANTIGRAVITY_HOME: at(".gemini"),
        OPENCODE_CONFIG_DIR: at("opencode"),
        CLI_CALLS_FILE: calls,
        PATH: `${bin}${path.delimiter}${process.env.PATH || ""}`,
        ...extra,
      }),
      encoding: "utf8", windowsHide: true, timeout: 60000,
    });
    assert.equal(result.status, 0, result.stdout + result.stderr);
    return result.stdout + result.stderr;
  };
  return { at, write, runtimes, entry, run, calls: () => (fs.existsSync(calls) ? fs.readFileSync(calls, "utf8") : "") };
}

test("managed registrations and runtimes are removed from every CLI, once", (t) => {
  const { at, write, runtimes, entry, run, calls } = fixture(t);
  // 기본 설정과 계정별 설정(CLAUDE_CONFIG_DIR) 양쪽에 등록된 경우
  const claudeConfigs = [at(".claude.json"), at(".claude", ".claude.json")];
  for (const file of claudeConfigs) {
    write(file, JSON.stringify({ keep: 1, mcpServers: { orchestrator: { command: "node", args: [entry("claude")] }, mine: { command: "x" } } }));
  }
  write(at(".codex", "config.toml"), `model = "m"\n[mcp_servers.orchestrator]\ncommand = "node"\nargs = ["${entry("codex")}"]\n[mcp_servers.mine]\ncommand = "x"\n`);
  const antigravityServer = { command: "node", args: [entry("antigravity")] };
  write(at(".gemini", "config", "mcp_config.json"), JSON.stringify({ mcpServers: { orchestrator: antigravityServer, mine: { command: "x" } } }));
  write(at(".gemini", "antigravity-cli", ".olympus-mcp-manifest.json"), JSON.stringify({ managedServers: { orchestrator: antigravityServer } }));
  const body = `export default async () => ({ runtime: ${JSON.stringify(entry("claude"))} });\n`;
  write(at("opencode", "plugins", "olympus-mcp.js"),
    `// Managed by Olympus install-mcp-opencode.js sha256=${crypto.createHash("sha256").update(body).digest("hex")}\n${body}`);

  run("claude,codex,antigravity,grok,opencode");
  for (const dir of Object.values(runtimes)) assert.equal(fs.existsSync(path.dirname(dir)), false, dir);
  for (const file of claudeConfigs) {
    assert.deepEqual(JSON.parse(fs.readFileSync(file, "utf8")), { keep: 1, mcpServers: { mine: { command: "x" } } }, file);
  }
  assert.equal(fs.readFileSync(at(".codex", "config.toml"), "utf8"), 'model = "m"\n[mcp_servers.mine]\ncommand = "x"\n');
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(at(".gemini", "config", "mcp_config.json"), "utf8")).mcpServers), ["mine"]);
  const plugin = fs.readFileSync(at("opencode", "plugins", "olympus-mcp.js"), "utf8");
  assert.doesNotMatch(plugin, /orchestrator/);
  assert.match(plugin, /playwright/);

  const before = calls();
  assert.equal(run("claude,codex,antigravity,grok,opencode"), "");
  assert.equal(calls(), before, "a clean install must not call any CLI");
});

test("a registration the user wrote for another server stays, and only the old runtime goes", (t) => {
  const { at, write, runtimes, run, calls } = fixture(t);
  const mine = JSON.stringify({ mcpServers: { orchestrator: { command: "node", args: ["D:/work/my-orchestrator/server.js"] } } });
  const toml = '[mcp_servers.orchestrator]\ncommand = "my-orchestrator"\n';
  write(at(".claude.json"), mine);
  write(at(".gemini", "config", "mcp_config.json"), mine);
  write(at(".codex", "config.toml"), toml);
  run("claude,codex,antigravity");
  assert.equal(calls(), "");
  assert.equal(fs.readFileSync(at(".claude.json"), "utf8"), mine);
  assert.equal(fs.readFileSync(at(".gemini", "config", "mcp_config.json"), "utf8"), mine);
  assert.equal(fs.readFileSync(at(".codex", "config.toml"), "utf8"), toml);
  for (const dir of Object.values(runtimes)) assert.equal(fs.existsSync(dir), false, dir);
});

test("a registration that cannot be removed keeps the runtime it starts and warns", (t) => {
  const { at, write, runtimes, entry, run } = fixture(t);
  write(at(".claude.json"), JSON.stringify({ mcpServers: { orchestrator: { command: "node", args: [entry("claude")] } } }));
  const output = run("claude", { CLI_FAILS: "1" });
  assert.match(output, /WARN Claude: remove the "orchestrator" MCP entry by hand/);
  assert.equal(fs.existsSync(runtimes.claude), true);
});

test("only the selected CLI is cleaned", (t) => {
  const { runtimes, run } = fixture(t);
  run("codex");
  assert.equal(fs.existsSync(runtimes.codex), false);
  assert.equal(fs.existsSync(runtimes.claude), true);
  assert.equal(fs.existsSync(runtimes.antigravity), true);
});

test("prune moves our old workpm and orchestrator skills but not a user's skill of the same name", (t) => {
  const { at, write } = fixture(t);
  write(at("a", "skills", "orchestrator", "SKILL.md"), "---\nname: orchestrator\n---\n/daedalus --mcp로 실행\n");
  write(at("a", "skills", "workpm", "SKILL.md"), "---\nname: workpm\n---\n# Daedalus\n");
  write(at("b", "skills", "orchestrator", "SKILL.md"), "---\nname: orchestrator\n---\nMy own release conductor.\n");
  assert.deepEqual(pruneStaleAssets(at("a")).moved.map((item) => item.name).sort(), ["orchestrator", "workpm"]);
  assert.deepEqual(pruneStaleAssets(at("b")).moved, []);
  assert.equal(fs.existsSync(at("b", "skills", "orchestrator", "SKILL.md")), true);
});
