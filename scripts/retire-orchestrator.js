#!/usr/bin/env node
"use strict";

// v8.0.0에서 Orchestrator MCP 서버를 없앴다. 이전 설치가 남긴 등록과 런타임을 치운다.
// 사용자가 직접 만든 같은 이름의 등록은 건드리지 않고, 우리가 배포한 경로를 가리키는 것만 해제한다.
// 등록이 남아 있으면 CLI가 없는 파일을 실행하게 되므로 런타임 폴더도 지우지 않는다.

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { homes } = require("./install-state");

const repoRoot = path.resolve(__dirname, "..");
const MANAGED_PATH = /(?:runtime-modules|source-skills|skills)\/orchestrator\/mcp-server\//i;

function readText(file) {
  try { return fs.readFileSync(file, "utf8"); } catch { return ""; }
}

function readServer(file) {
  try { return JSON.parse(readText(file)).mcpServers?.orchestrator; } catch { return undefined; }
}

function pointsToManagedRuntime(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
  return MANAGED_PATH.test(text.replace(/\\+/g, "/"));
}

function codexSection(file) {
  const lines = readText(file).split(/\r?\n/);
  const start = lines.findIndex((line) => /^\s*\[mcp_servers\.orchestrator\]/.test(line));
  if (start < 0) return "";
  const length = lines.slice(start + 1).findIndex((line) => /^\s*\[/.test(line));
  return lines.slice(start, length < 0 ? undefined : start + 1 + length).join("\n");
}

function runCli(command, overrides = {}) {
  const env = { ...process.env, ...overrides };
  delete env.CLAUDECODE;
  // npm이 만든 claude.cmd·codex.cmd는 셸을 거쳐야 실행된다. 인자는 모두 고정 문자열이다.
  spawnSync(command, { shell: true, env, stdio: "ignore", timeout: 30000, windowsHide: true });
}

function runNode(script, ...args) {
  spawnSync(process.execPath, [path.join(repoRoot, script), ...args], { stdio: "ignore", timeout: 30000, windowsHide: true });
}

// 계정별 폴더(CLAUDE_CONFIG_DIR)를 쓰는 환경에서도 기본 설정에 등록이 남아 있을 수 있어 둘 다 본다.
function claudeRegistrations() {
  return [...new Set([undefined, process.env.CLAUDE_CONFIG_DIR || undefined])].map((configDir) => {
    const file = path.join(configDir || os.homedir(), ".claude.json");
    return {
      label: "Claude", file,
      registered: () => pointsToManagedRuntime(readServer(file)),
      remove: () => runCli("claude mcp remove orchestrator -s user", { CLAUDE_CONFIG_DIR: configDir }),
    };
  });
}

function targets(roots) {
  const codexConfig = path.join(roots.codex, "config.toml");
  const antigravityConfig = path.join(roots.antigravity, "config", "mcp_config.json");
  const opencodePlugin = path.join(roots.opencode, "plugins", "olympus-mcp.js");
  return {
    // Claude 설치본의 런타임은 Grok과 OpenCode도 함께 쓴다.
    shared: {
      runtimeHome: roots.claude,
      registrations: [
        ...claudeRegistrations(),
        {
          label: "OpenCode", file: opencodePlugin,
          registered: () => pointsToManagedRuntime(readText(opencodePlugin)),
          remove: () => runNode("install-mcp-opencode.js", "--register"),
        },
      ],
    },
    codex: {
      runtimeHome: roots.codex,
      registrations: [{
        label: "Codex", file: codexConfig,
        registered: () => pointsToManagedRuntime(codexSection(codexConfig)),
        remove: () => runCli("codex mcp remove orchestrator"),
      }],
    },
    antigravity: {
      runtimeHome: path.join(roots.antigravity, "antigravity-cli"),
      registrations: [{
        label: "Antigravity", file: antigravityConfig,
        registered: () => pointsToManagedRuntime(readServer(antigravityConfig)),
        remove: () => runNode("install-mcp-antigravity.js", "--uninstall", "orchestrator"),
      }],
    },
  };
}

function retire({ runtimeHome, registrations }) {
  let remaining = false;
  for (const { label, file, registered, remove } of registrations) {
    if (!registered()) continue;
    remove();
    if (registered()) {
      remaining = true;
      console.warn(`[retire-orchestrator] WARN ${label}: remove the "orchestrator" MCP entry by hand: ${file}`);
    } else {
      console.log(`[retire-orchestrator] ${label}: removed the retired orchestrator MCP registration`);
    }
  }
  const modules = path.join(runtimeHome, ".olympus", "runtime-modules");
  const runtime = path.join(modules, "orchestrator");
  if (!fs.existsSync(runtime)) return;
  if (remaining) {
    console.warn(`[retire-orchestrator] WARN runtime kept while a registration still uses it: ${runtime}`);
    return;
  }
  try {
    fs.rmSync(runtime, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    if (fs.readdirSync(modules).length === 0) fs.rmdirSync(modules);
    console.log(`[retire-orchestrator] removed ${runtime}`);
  } catch (error) {
    // 실행 중인 서버가 네이티브 모듈을 잡고 있으면 Windows에서 지울 수 없다. 다음 설치 때 다시 지운다.
    console.warn(`[retire-orchestrator] WARN runtime in use, retry after closing CLI sessions: ${runtime} (${error.code || error.message})`);
  }
}

const selected = new Set((process.argv[2] || "").split(",").filter(Boolean));
if (!selected.size) {
  console.error("Usage: node scripts/retire-orchestrator.js claude,codex,antigravity,grok,opencode");
  process.exit(1);
}
const all = targets(homes());
if (["claude", "grok", "opencode"].some((name) => selected.has(name))) retire(all.shared);
if (selected.has("codex")) retire(all.codex);
if (selected.has("antigravity")) retire(all.antigravity);
