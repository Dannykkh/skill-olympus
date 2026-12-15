const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { isolatedHomeEnv } = require("./isolated-home-env");

const repoRoot = path.resolve(__dirname, "..", "..");
const installSh = path.join(repoRoot, "install.sh");

function findBash() {
  const candidates = [];
  if (process.env.BASH_PATH) candidates.push(process.env.BASH_PATH);
  if (process.platform === "win32") {
    for (const base of [process.env.ProgramFiles, process.env.ProgramW6432]) {
      if (base) candidates.push(path.join(base, "Git", "bin", "bash.exe"));
    }
  } else {
    candidates.push("/bin/bash", "/usr/bin/bash");
  }

  return candidates.find((candidate) => {
    if (!candidate || (!path.isAbsolute(candidate) && !fs.existsSync(candidate))) {
      return false;
    }
    return spawnSync(candidate, ["--version"], { stdio: "ignore" }).status === 0;
  });
}

function shellPath(filePath) {
  const normalized = filePath.replaceAll("\\", "/");
  const drivePath = normalized.match(/^([A-Za-z]):\/(.*)$/);
  return drivePath
    ? `/${drivePath[1].toLowerCase()}/${drivePath[2]}`
    : normalized;
}

function writeExecutable(filePath, contents) {
  fs.writeFileSync(filePath, contents, "utf8");
  fs.chmodSync(filePath, 0o755);
}

function seedOrchestratorRuntime(home) {
  const serverRoot = path.join(
    home,
    ".olympus",
    "runtime-modules",
    "orchestrator",
    "mcp-server",
  );
  fs.mkdirSync(path.join(serverRoot, "dist"), { recursive: true });
  fs.mkdirSync(path.join(serverRoot, "node_modules", "@modelcontextprotocol", "sdk"), {
    recursive: true,
  });
  fs.mkdirSync(path.join(serverRoot, "node_modules", "better-sqlite3"), {
    recursive: true,
  });
  fs.writeFileSync(path.join(serverRoot, "dist", "index.js"), "// fixture\n");
  fs.writeFileSync(
    path.join(serverRoot, "node_modules", "@modelcontextprotocol", "sdk", "package.json"),
    "{}\n",
  );
  fs.writeFileSync(
    path.join(serverRoot, "node_modules", "better-sqlite3", "package.json"),
    "{}\n",
  );
}

function runIsolatedInstaller(bash, args, options = {}) {
  const {
    createGrokHome = false,
    failPrune = false,
    failVerify = false,
    failCodexMcp = false,
    failOpenCodeMcp = false,
    failClaudeOrchestrator = false,
    useCodexHomeOverride = false,
  } = options;
  const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), "ccc-install-sh-test-"));
  const shimDir = path.join(tempHome, "bin");
  const mcpCallsFile = path.join(tempHome, "mcp-calls.log");
  const cliCallsFile = path.join(tempHome, "cli-calls.log");
  const nodeCallsFile = path.join(tempHome, "node-calls.log");
  const codexHome = useCodexHomeOverride
    ? path.join(tempHome, "custom-codex-home")
    : path.join(tempHome, ".codex");

  try {
    fs.mkdirSync(shimDir, { recursive: true });
    const realNode = shellPath(process.execPath).replaceAll("'", "'\\''");
    writeExecutable(
      path.join(shimDir, "node"),
      `#!/usr/bin/env bash
printf '%s\\n' "$*" >> "$NODE_CALLS_FILE"
case "\${1:-}" in
  */install-select.js) exec '${realNode}' "$@" ;;
  */install-state.js) [ "\${2:-}" = "begin" ] && echo '-' ;;
  */install-mcp*.js) printf '%s\\n' "$*" >> "$MCP_CALLS_FILE"
    if [[ "$1" == */install-mcp-codex.js && "$FAIL_CODEX_MCP" == 1 ]]; then exit 42; fi
    if [[ "$1" == */install-mcp-opencode.js && "$FAIL_OPENCODE_MCP" == 1 ]]; then exit 42; fi ;;
  */verify-install.js) [ "\${FAIL_VERIFY:-0}" = "1" ] && exit 87 ;;
  */prune-stale-assets.js) [ "\${FAIL_PRUNE:-0}" = "1" ] && exit 86 ;;
esac
exit 0
`,
    );
    for (const command of ["agy", "jq"]) {
      writeExecutable(path.join(shimDir, command), "#!/usr/bin/env bash\nexit 0\n");
    }
    // The installer registers the orchestrator by calling the CLIs directly (`claude mcp add`,
    // `codex mcp add`), not through the install-mcp*.js adapters, so record those calls too.
    for (const command of ["claude", "codex"]) {
      writeExecutable(
        path.join(shimDir, command),
        [
          "#!/usr/bin/env bash",
          `printf '%s %s\\n' '${command}' "$*" >> "$CLI_CALLS_FILE"`,
          ...(command === "claude" && failClaudeOrchestrator ? ['if [[ "$*" == "mcp add orchestrator "* ]]; then exit 42; fi'] : []),
          "exit 0\n",
        ].join("\n"),
      );
    }
    writeExecutable(
      path.join(shimDir, "npm"),
      "#!/usr/bin/env bash\necho 'unexpected npm invocation' >&2\nexit 97\n",
    );

    seedOrchestratorRuntime(path.join(tempHome, ".claude"));
    seedOrchestratorRuntime(codexHome);
    seedOrchestratorRuntime(path.join(tempHome, ".gemini", "antigravity-cli"));
    if (createGrokHome) fs.mkdirSync(path.join(tempHome, ".grok"), { recursive: true });
    fs.mkdirSync(path.join(tempHome, ".config", "devin"), { recursive: true });

    const env = isolatedHomeEnv(tempHome, {
      HOME: shellPath(tempHome),
      ANTIGRAVITY_HOME: shellPath(path.join(tempHome, ".gemini")),
      GROK_HOME: shellPath(path.join(tempHome, ".grok")),
      OPENCODE_CONFIG_DIR: path.join(tempHome, ".config", "opencode"),
      DEVIN_CONFIG_DIR: shellPath(path.join(tempHome, ".config", "devin")),
      FAIL_PRUNE: failPrune ? "1" : "0",
      FAIL_VERIFY: failVerify ? "1" : "0",
      FAIL_CODEX_MCP: failCodexMcp ? "1" : "0",
      FAIL_OPENCODE_MCP: failOpenCodeMcp ? "1" : "0",
      NODE_CALLS_FILE: shellPath(nodeCallsFile),
      MCP_CALLS_FILE: shellPath(mcpCallsFile),
      CLI_CALLS_FILE: shellPath(cliCallsFile),
      OLYMPUS_UPDATE_CHECK_DISABLE: "1",
      PATH: `${shimDir}${path.delimiter}${process.env.PATH || ""}`,
    });
    if (useCodexHomeOverride) env.CODEX_HOME = shellPath(codexHome);
    else delete env.CODEX_HOME;

    const result = spawnSync(
      bash,
      ["--noprofile", "--norc", "-u", shellPath(installSh), ...args],
      // Git Bash process startup varies on Windows; keep the installer assertions unchanged.
      { cwd: repoRoot, env, encoding: "utf8", timeout: process.platform === "win32" ? 120_000 : 30_000 },
    );
    return {
      ...result,
      nodeCalls: fs.existsSync(nodeCallsFile)
        ? fs.readFileSync(nodeCallsFile, "utf8").trim().split(/\r?\n/)
        : [],
      mcpCalls: fs.existsSync(mcpCallsFile)
        ? fs.readFileSync(mcpCallsFile, "utf8").trim().split(/\r?\n/)
        : [],
      cliCalls: fs.existsSync(cliCallsFile)
        ? fs.readFileSync(cliCallsFile, "utf8").trim().split(/\r?\n/)
        : [],
    };
  } finally {
    fs.rmSync(tempHome, { recursive: true, force: true });
  }
}

const bash = findBash();

test("OpenCode-only install.sh syncs shared skills without changing other CLI settings", { skip: !bash }, () => {
  const result = runIsolatedInstaller(bash, ["--llm", "opencode", "--include-source-only-skills"], { createGrokHome: true });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /\[OpenCode\]/);
  assert.doesNotMatch(result.stdout, /\[(?:Claude|Grok|Devin|Codex|Antigravity)\]/);
  assert.match(result.nodeCalls.join("\n"), /sync-claude-skills\.js .*--include-source-only-skills/);
  assert.match(result.nodeCalls.join("\n"), /scripts\/install-opencode\.js/);
  assert.doesNotMatch(result.nodeCalls.join("\n"), /install-claude-md\.js|install-hooks-config\.js|mnemo\/install\.js/);
  assert.deepEqual(result.mcpCalls, []);
  assert.deepEqual(result.cliCalls, []);
});

test("OpenCode MCP registration failure stops install.sh from reporting success", { skip: !bash }, () => {
  const result = runIsolatedInstaller(bash, ["--llm", "opencode", "--register-mcp"], { failOpenCodeMcp: true });
  const output = result.stdout + result.stderr;
  assert.equal(result.status, 1, output);
  assert.match(output, /OpenCode MCP 등록을 완료하지 못했습니다/);
  assert.doesNotMatch(output, /설치 완료!/);
});

test("install.sh reports a failed Claude Orchestrator registration", { skip: !bash }, () => {
  const result = runIsolatedInstaller(bash, ["--llm", "claude", "--register-mcp"], { failClaudeOrchestrator: true });
  const output = `${result.stdout}\n${result.stderr}`;
  assert.equal(result.status, 1, output);
  assert.match(output, /Claude MCP 등록을 완료하지 못했습니다.*Orchestrator: 등록 실패/);
  assert.doesNotMatch(output, /설치 완료!/);
});

test("install.sh reports a failed Codex MCP registration", { skip: !bash }, () => {
  const result = runIsolatedInstaller(bash, ["--llm", "codex", "--register-mcp"], { failCodexMcp: true });
  const output = `${result.stdout}\n${result.stderr}`;
  assert.equal(result.error, undefined, output);
  assert.equal(result.status, 1, output);
  assert.match(output, /MCP: 설치 실패/);
  assert.doesNotMatch(output, /설치 완료!/);
});

test("install.sh returns failure after an unsuccessful Codex MCP removal", { skip: !bash }, () => {
  const result = runIsolatedInstaller(bash, ["--uninstall"], { failCodexMcp: true });
  const output = `${result.stdout}\n${result.stderr}`;
  assert.equal(result.error, undefined, output);
  assert.equal(result.status, 1, output);
  assert.match(output, /Codex MCP 제거를 완료하지 못했습니다/);
  assert.match(result.nodeCalls.join("\n"), /scripts\/install-opencode\.js --uninstall/);
  assert.match(result.mcpCalls.join("\n"), /install-mcp-opencode\.js --uninstall/);
  assert.doesNotMatch(output, /^  제거 완료!/m);
});

test("install.sh does not announce completion when final verification fails", { skip: !bash }, () => {
  const result = runIsolatedInstaller(bash, ["--llm", "codex"], { failVerify: true });
  const output = `${result.stdout || ""}\n${result.stderr || ""}`;
  assert.notEqual(result.status, 0, output);
  assert.match(output, /설치 검증 실패/);
  assert.doesNotMatch(output, /설치 완료!/);
});

test(
  "install.sh --help exits before changing runtime homes",
  { skip: bash ? false : "bash is unavailable" },
  () => {
    const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), "ccc-install-sh-help-test-"));
    const shimDir = path.join(tempHome, "bin");

    try {
      fs.mkdirSync(shimDir, { recursive: true });
      writeExecutable(
        path.join(shimDir, "node"),
        "#!/usr/bin/env bash\necho 'unexpected node invocation' >&2\nexit 93\n",
      );
      const env = isolatedHomeEnv(tempHome, {
        HOME: shellPath(tempHome),
        CODEX_HOME: shellPath(path.join(tempHome, ".codex")),
        ANTIGRAVITY_HOME: shellPath(path.join(tempHome, ".gemini")),
        PATH: `${shimDir}${path.delimiter}${process.env.PATH || ""}`,
      });
      const result = spawnSync(
        bash,
        ["--noprofile", "--norc", "-u", shellPath(installSh), "--help"],
        { cwd: repoRoot, env, encoding: "utf8", timeout: 30_000 },
      );
      const output = `${result.stdout || ""}\n${result.stderr || ""}`;

      assert.equal(result.status, 0, output);
      assert.match(output, /Usage: bash install\.sh \[options\]/);
      assert.doesNotMatch(output, /unexpected node invocation|Skills 설치 중|설치 완료/);
      assert.match(output, /--llm .*opencode/);
      for (const runtimeHome of [".claude", ".codex", ".gemini", ".grok", ".config/opencode"]) {
        assert.equal(fs.existsSync(path.join(tempHome, runtimeHome)), false);
      }
    } finally {
      fs.rmSync(tempHome, { recursive: true, force: true });
    }
  },
);

// A registered stdio MCP server is started by the CLI at every session start, so the
// installers register nothing unless --register-mcp is passed. A plain reinstall must also
// leave existing registrations alone: `mcp remove` + `mcp add` would drop the user's own
// changes to the entry (for example Codex `enabled = false`).
for (const scenario of [
  {
    name: "default selection and CODEX_HOME fallback",
    args: [],
    override: false,
    registersMcp: false,
  },
  {
    name: "--all selection and CODEX_HOME override",
    args: ["--all"],
    override: true,
    registersMcp: false,
  },
  {
    name: "--all --register-mcp selection",
    args: ["--all", "--register-mcp"],
    override: true,
    registersMcp: true,
  },
]) {
  test(
    `install.sh isolates ${scenario.name}`,
    { skip: bash ? false : "bash is unavailable" },
    () => {
      const result = runIsolatedInstaller(bash, scenario.args, {
        useCodexHomeOverride: scenario.override,
      });
      const output = `${result.stdout || ""}\n${result.stderr || ""}`;

      assert.equal(result.error, undefined, output);
      assert.equal(result.status, 0, output);
      assert.match(output, /LLM: claude,codex,antigravity,grok,opencode/);
      assert.equal(result.nodeCalls.filter((call) => call.includes("sync-claude-skills.js")).length, 1);
      assert.match(result.nodeCalls.join("\n"), /scripts\/install-opencode\.js/);
      assert.match(result.nodeCalls.join("\n"), /devin-mnemo\/install\.js/);
      assert.doesNotMatch(output, /unbound variable/);
      assert.doesNotMatch(output, /unexpected npm invocation/);

      const codexSummary = output.match(
        /\n  \[Codex\]\n([\s\S]*?)(?:\n  \[(?:Antigravity|Grok)\]|\n  If a same-name asset)/,
      );
      assert.ok(codexSummary, output);
      const cliMcpCalls = result.cliCalls.filter((call) => /\bmcp (?:add|remove)\b/.test(call));

      if (!scenario.registersMcp) {
        assert.deepEqual(
          result.mcpCalls,
          [],
          `The default install changed MCP registration:\n${result.mcpCalls.join("\n")}`,
        );
        assert.deepEqual(
          cliMcpCalls,
          [],
          `The default install called a CLI to change MCP registration:\n${cliMcpCalls.join("\n")}`,
        );
        assert.match(codexSummary[1], /- MCP: 등록 안 함\(--register-mcp 로 등록\)/);
        assert.match(codexSummary[1], /- Orchestrator: 빌드 완료, 등록 안 함/);
        assert.match(output, /\[안내\] MCP 서버는 등록하지 않았습니다/);
        return;
      }

      for (const adapter of ["install-mcp.js", "install-mcp-codex.js", "install-mcp-antigravity.js"]) {
        assert.ok(
          result.mcpCalls.some((call) => call.endsWith(`/${adapter} playwright`)),
          `Missing default Playwright registration: ${adapter}\n${result.mcpCalls.join("\n")}`,
        );
      }
      assert.ok(
        result.mcpCalls.some((call) => /\/install-mcp-antigravity\.js --orchestrator /.test(call)),
        `Missing Antigravity orchestrator registration:\n${result.mcpCalls.join("\n")}`,
      );
      assert.doesNotMatch(result.mcpCalls.join("\n"), /context7|chrome-devtools/);
      assert.match(result.mcpCalls.join("\n"), /install-mcp-opencode\.js --register/);
      assert.ok(
        cliMcpCalls.some((call) => /^claude mcp add orchestrator --scope user /.test(call)),
        `Missing Claude orchestrator registration:\n${result.cliCalls.join("\n")}`,
      );
      assert.ok(
        cliMcpCalls.some((call) => /^codex mcp add .*\borchestrator\b/.test(call)),
        `Missing Codex orchestrator registration:\n${result.cliCalls.join("\n")}`,
      );
      assert.match(codexSummary[1], /- Orchestrator: 등록 완료/);
      assert.doesNotMatch(output, /\[안내\] MCP 서버는 등록하지 않았습니다/);
    },
  );
}

for (const scenario of [
  {
    name: "Claude",
    args: ["--llm", "claude"],
    expected: "Claude stale asset 정리 실패",
  },
  {
    name: "Grok compatibility",
    args: ["--llm", "grok"],
    createGrokHome: true,
    expected: "Grok 호환 stale asset 정리 실패",
  },
]) {
  test(
    `install.sh stops when ${scenario.name} stale-asset pruning fails`,
    { skip: bash ? false : "bash is unavailable" },
    () => {
      const result = runIsolatedInstaller(bash, scenario.args, {
        createGrokHome: scenario.createGrokHome,
        failPrune: true,
      });
      const output = `${result.stdout || ""}\n${result.stderr || ""}`;

      assert.equal(result.error, undefined, output);
      assert.equal(result.status, 1, output);
      assert.match(output, new RegExp(scenario.expected));
      assert.doesNotMatch(output, /설치 완료!/);
    },
  );
}
