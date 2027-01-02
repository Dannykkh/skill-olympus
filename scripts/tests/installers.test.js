const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const {
  appendTurn: appendAntigravityTurn,
  latestTurn: latestAntigravityTurn,
} = require("../../skills/antigravity-mnemo/hooks/save-turn");
const { pruneStaleAssets } = require("../prune-stale-assets");
const { isolatedHomeEnv } = require("./isolated-home-env");
const {
  DEFAULT_COMMON_RUNTIME_SKILLS,
  DEFAULT_DISABLED_BROAD_CODING_SKILLS,
  DEFAULT_RUNTIME_SKILL_ALLOWLIST,
  RUNTIME_SKILL_ADDITIONS,
  RUNTIME_SKILL_EXCLUSIONS,
  selectRuntimeSkills,
} = require("../skill-install-policy");

const repoRoot = path.resolve(__dirname, "..", "..");
const installBat = path.join(repoRoot, "install.bat");
const installAntigravityMcp = path.join(repoRoot, "install-mcp-antigravity.js");
const generateCatalogs = path.join(repoRoot, "scripts", "generate-catalogs.js");
const installHooksConfig = path.join(repoRoot, "install-hooks-config.js");
const syncClaudeSkills = path.join(repoRoot, "scripts", "sync-claude-skills.js");
const syncCodexAssets = path.join(repoRoot, "scripts", "sync-codex-assets.js");
const syncAntigravityAssets = path.join(repoRoot, "scripts", "sync-antigravity-assets.js");
const installAntigravityMnemo = path.join(repoRoot, "skills", "antigravity-mnemo", "install.js");
const expectedSourceOnlySkillCount = fs.existsSync(
  path.join(repoRoot, "skills", "deploymonitor", "SKILL.md"),
)
  ? 78
  : 77;
const expectedSourceOnlySkillPattern = new RegExp(
  `source-only 스킬: ${expectedSourceOnlySkillCount}개`,
);

const temporaryHomes = new Set();

function makeTempHome(prefix) {
  const tempHome = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temporaryHomes.add(tempHome);
  return tempHome;
}

test.afterEach(() => {
  for (const tempHome of temporaryHomes) {
    fs.rmSync(tempHome, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    });
    temporaryHomes.delete(tempHome);
  }
});

function findFileWithContent(root, expectedContent, requiredPathPart = "") {
  if (!fs.existsSync(root)) return null;
  const stack = [root];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const candidate = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(candidate);
      } else if (
        candidate.includes(requiredPathPart) &&
        fs.readFileSync(candidate, "utf8") === expectedContent
      ) {
        return candidate;
      }
    }
  }
  return null;
}

// v8.0.0에서 없앤 Orchestrator는 어느 홈에도 배포되지 않고, 옛 설치본의 런타임도 남지 않아야 한다.
function assertOrchestratorRetired(home, runtimeName, libraryHome = home) {
  for (const leftover of [
    path.join(libraryHome, ".olympus", "source-skills", "orchestrator"),
    path.join(libraryHome, ".olympus", "source-skills", "workpm"),
    path.join(home, ".olympus", "runtime-modules"),
    path.join(home, "skills", "orchestrator"),
    path.join(home, "skills", "workpm"),
  ]) assert.equal(fs.existsSync(leftover), false, `${runtimeName}: ${leftover}`);
}

function assertReviewPolicyInstallation(home, catalog, libraryHome = home) {
  const sharedRule = "references/business-rule-consistency.md";
  for (const [name, status, root] of [
    ["consistency-audit", "active", path.join(home, "skills")],
    ["code-reviewer", "source-only", path.join(libraryHome, ".olympus", "source-skills")],
  ]) {
    const row = catalog.split("\n").find(
      (line) => line.startsWith(`| ${name} | ${status} |`),
    );
    assert.ok(row, `Missing ${status} catalog entry for ${name}`);
    const installedEntry = path.normalize(row.split("|").at(-2).trim());
    assert.equal(installedEntry, path.join(root, name, "SKILL.md"));
    assert.ok(
      fs.readFileSync(installedEntry, "utf8").includes(sharedRule),
      `${name} must use the shared rule`,
    );
    if (name !== "code-reviewer") continue;
    const security = "references/security-audit.md";
    const maintenance = "references/security-maintenance.md";
    assert.ok(row.includes("최신 보안 권고"), "The catalog must route advisory-only requests");
    for (const rule of [sharedRule, security, maintenance]) {
      assert.ok(fs.readFileSync(installedEntry, "utf8").includes(rule), `Unlinked policy ${rule}`);
      assert.deepEqual(
        fs.readFileSync(path.join(path.dirname(installedEntry), rule)),
        fs.readFileSync(path.join(repoRoot, "skills", name, rule)),
        `Catalog must resolve the current ${rule}`,
      );
    }
    assertServerContractConsumers(home, catalog, security, maintenance, path.dirname(installedEntry));
  }
}

function assertServerContractConsumers(home, catalog, security, maintenance, reviewerRoot) {
  const entries = catalog.split("\n").filter((line) => line.startsWith("| aegis | active |"));
  assert.equal(entries.length, 1, "Standalone security review must be directly discoverable");
  for (const alias of ["/aegis", "아이기스"]) {
    assert.ok(entries[0].includes(alias), `Catalog must expose the ${alias} alias`);
  }
  const aegisEntry = path.normalize(entries[0].split("|").at(-2).trim());
  assert.equal(aegisEntry, path.join(home, "skills", "aegis", "SKILL.md"));
  assert.deepEqual(fs.readFileSync(aegisEntry), fs.readFileSync(path.join(repoRoot, "skills", "aegis", "SKILL.md")));
  const contract = fs.readFileSync(path.join(reviewerRoot, security), "utf8");
  assert.ok(contract.includes(`(${path.basename(maintenance)})`), "Direct audits must read the advisory policy");
  // 전체 감사가 읽는 분류 목록도 설치본에 같이 있어야 한다.
  const specialist = "specialists/security.md";
  assert.ok(contract.includes(`(../${specialist})`), "Full audits must read the security categories");
  assert.deepEqual(
    fs.readFileSync(path.join(reviewerRoot, specialist)),
    fs.readFileSync(path.join(repoRoot, "skills", "code-reviewer", specialist)),
  );
  const section = contract.match(/^## API 직접 호출·서버 검증 계약\s+([\s\S]*?)(?=^## )/m);
  assert.ok(section, "Missing shared server contract section");
  const ids = new Set(Array.from(section[1].matchAll(/^\| ([A-Z]+-[A-Z]+) \|/gm), (m) => m[1]));
  for (const id of [
    "API-AUTH", "API-OBJECT", "API-FIELD", "DB-QUERY", "DB-ACCESS",
    "AUTH-LOGIN", "AUTH-CREDENTIAL", "AUTH-SESSION", "FILE-UPLOAD", "FILE-EXEC",
  ]) {
    assert.ok(ids.has(id), `Missing installed security control ${id}`);
  }
  const team = catalog.includes("| agent-team-codex | active |") ? "agent-team-codex" : "agent-team";
  const server = ["aegis", team, "zephermine", "iris", "api-tester", "minos", "argos"];
  const advice = ["aegis", team, "zephermine", "iris", "argos", "clio"];
  for (const skill of new Set([...server, ...advice])) {
    const source = fs.readFileSync(path.join(home, "skills", skill, "SKILL.md"), "utf8");
    // Both team adapters must load the rule before dispatch, even without a final review.
    const instructions = skill === team ? source.split("## Workflow")[0] : source;
    if (server.includes(skill)) assert.ok(instructions.includes(security), `${skill} must load the server contract`);
    if (advice.includes(skill)) assert.ok(instructions.includes(maintenance), `${skill} must read the advisory policy`);
    const referenced = new Set(Array.from(
      instructions.matchAll(/`((?:API|DB|AUTH|FILE|INPUT)-[A-Z]+)`/g), (match) => match[1],
    ));
    if (skill === "aegis") {
      assert.deepEqual(referenced, ids, "Full Aegis review must cover every installed server control");
      // 전체 ID가 있어도 영역 하나만 고르면 빠질 수 있어 해당 행을 따로 확인한다.
      for (const [area, id] of [["DB", "INPUT-SINK"], ["업로드·웹셸 방지", "DB-ACCESS"]]) {
        const row = instructions.split("\n").find((line) => line.startsWith(`| ${area} |`));
        assert.ok(row?.includes(`\`${id}\``), `Aegis ${area} review must cover ${id}`);
      }
    }
    for (const id of referenced) {
      assert.ok(ids.has(id), `${skill} references unknown security control ${id}`);
    }
  }
}

// Atlas and all Mnemo adapters in this home must share the same review logic.
function assertAtlasInstallation(home, catalog, ...adapters) {
  const row = catalog.split("\n").find((line) => line.startsWith("| atlas | active |"));
  assert.ok(row, "Missing active catalog entry for atlas");
  const installedEntry = path.normalize(row.split("|").at(-2).trim());
  assert.equal(installedEntry, path.join(home, "skills", "atlas", "SKILL.md"));
  const shared = "scripts/component_review.py";
  for (const relative of ["scripts/atlas_work.py", shared, "references/reader-brief.md"]) {
    assert.deepEqual(
      fs.readFileSync(path.join(path.dirname(installedEntry), relative)),
      fs.readFileSync(path.join(repoRoot, "skills", "atlas", relative)),
      `atlas ${relative} must be installed with the skill`,
    );
  }
  for (const name of adapters) {
    assert.deepEqual(
      fs.readFileSync(path.join(home, "skills", name, shared)),
      fs.readFileSync(path.join(home, "skills", "atlas", shared)),
      `${name} and Atlas must use the same component review module`,
    );
  }
}

test("install.bat --help exits before changing runtime homes", () => {
  if (process.platform !== "win32") {
    test.skip("Windows-only installer test");
    return;
  }

  const tempHome = makeTempHome("ccc-install-help-test-");
  const env = isolatedHomeEnv(tempHome, {
    CODEX_HOME: path.join(tempHome, ".codex"),
    ANTIGRAVITY_HOME: path.join(tempHome, ".gemini"),
    OLYMPUS_UPDATE_CHECK_DISABLE: "1",
  });

  try {
    const command = `call "${installBat}" --help`;
    const result = spawnSync("cmd.exe", ["/d", "/c", command], {
      cwd: repoRoot,
      env,
      encoding: "utf8",
      timeout: 30_000,
      windowsVerbatimArguments: true,
    });
    const output = `${result.stdout || ""}\n${result.stderr || ""}`;

    assert.equal(result.status, 0, output);
    assert.match(output, /Usage: install\.bat \[options\]/);
    assert.doesNotMatch(output, /Installing Skills|Installation complete/);
    for (const runtimeHome of [".claude", ".codex", ".gemini", ".grok"]) {
      assert.equal(fs.existsSync(path.join(tempHome, runtimeHome)), false);
    }
  } finally {
    fs.rmSync(tempHome, { recursive: true, force: true });
  }
});

test("codex-only install.bat succeeds without a preexisting .claude directory", () => {
  if (process.platform !== "win32") {
    test.skip("Windows-only installer test");
    return;
  }

  const tempHome = makeTempHome("ccc-install-test-");
  const env = isolatedHomeEnv(tempHome, {
    // Codex CLI on Windows does not consistently derive its state directory
    // from a replaced USERPROFILE. Pin CODEX_HOME so installer tests cannot
    // rewrite the developer's real ~/.codex/config.toml.
    CODEX_HOME: path.join(tempHome, ".codex"),
  });
  // Grok has no independent Olympus sync target and reads ~/.claude through
  // compat.claude. A Codex-only selection must still prepare that shared home
  // when Grok is installed.
  fs.mkdirSync(path.join(tempHome, ".grok"), { recursive: true });
  const externalSkillPaths = [".codex", ".agents"].map((home) =>
    path.join(tempHome, home, "skills", "external-duplicate", "SKILL.md"),
  );
  for (const skillPath of externalSkillPaths) {
    fs.mkdirSync(path.dirname(skillPath), { recursive: true });
    fs.writeFileSync(skillPath, "---\nname: external-duplicate\ndescription: fixture\n---\n");
  }
  const projectManifestPath = path.join(
    repoRoot,
    ".agents",
    ".codex-sync-manifest.json",
  );
  const projectManifestBefore = fs.existsSync(projectManifestPath)
    ? fs.readFileSync(projectManifestPath)
    : null;

  try {

  // NoDefaultCurrentDirectoryInExePath=1 환경에서는 cmd가 cwd에서 .bat를 찾지 않으므로
  // 상대 이름이 아니라 절대경로로 호출해야 한다 (gotcha 036).
  const command = `echo.| call "${installBat}" --llm codex`;
  const result = spawnSync("cmd.exe", ["/d", "/c", command], {
    cwd: repoRoot,
    env,
    encoding: "utf8",
    timeout: 120000,
    // Node 기본 이스케이프가 command 안의 따옴표를 \"로 바꿔 cmd가 못 읽음 -> 원문 그대로 전달
    windowsVerbatimArguments: true,
  });

  assert.equal(
    result.status,
    0,
    `install.bat failed\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );
  // 처음 설치에서 백업이 생기면, 동기화가 비교하기 전에 Mnemo 설치기가 사본을 쓴 것이다.
  // 그 순서에서는 사용자가 고친 사본도 백업 없이 덮인다.
  assert.equal(fs.existsSync(path.join(env.CODEX_HOME, "_olympus-preserved")), false, result.stdout);
  const dedupConfig = fs.readFileSync(path.join(env.CODEX_HOME, "config.toml"), "utf8");
  assert.match(result.stdout, /Global rules and memory notice/);
  assert.match(result.stdout, /MNEMO_DISABLE=1 disables saving hooks only/);
  assert.match(result.stdout, /\[codex-dedup\] disabled=1/);
  assert.doesNotMatch(
    dedupConfig,
    /\[mcp_servers\./,
    "the default install registered a Codex MCP server (registration is opt-in: --register-mcp)",
  );
  assert.ok(dedupConfig.includes(JSON.stringify(externalSkillPaths[1].replace(/\\/g, "/"))));
  assert.ok(externalSkillPaths.every((skillPath) => fs.existsSync(skillPath)));

  assert.equal(
    fs.existsSync(path.join(tempHome, ".codex", "hooks", "save-turn.ps1")),
    true,
    "Codex save-turn hook was not installed",
  );

  const agentsMd = fs.readFileSync(
    path.join(tempHome, ".codex", "AGENTS.md"),
    "utf8",
  );
  assert.match(
    agentsMd,
    /^\| `\/agent-team`, `\/poseidon`, 포세이돈, poseidon \| `agent-team-codex` \|$/m,
    "Codex agent-team alias did not resolve to agent-team-codex",
  );
  assert.match(
    agentsMd,
    /## 코드 탐색과 구현/,
    "Codex global instructions did not include the compact implementation boundary",
  );
  assert.equal(
    fs.existsSync(path.join(tempHome, ".codex", "skills", "zephermine", "SKILL.md")),
    true,
    "Codex global skill was not installed",
  );
  assert.equal(
    fs.existsSync(path.join(tempHome, ".codex", "skills", "react-dev", "SKILL.md")),
    false,
    "Broad React guide should not be installed by default",
  );
  assert.equal(
    fs.existsSync(
      path.join(tempHome, ".codex", "skills", "test-driven-development", "SKILL.md"),
    ),
    false,
    "Broad TDD guide should not be installed by default",
  );
  const codexManifest = JSON.parse(
    fs.readFileSync(path.join(tempHome, ".codex", ".codex-sync-manifest.json"), "utf8"),
  );
  const allRepoSkillNames = fs
    .readdirSync(path.join(repoRoot, "skills"), { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        fs.existsSync(path.join(repoRoot, "skills", entry.name, "SKILL.md")),
    )
    .map((entry) => entry.name)
    .sort();
  const expectedCodexSkills = selectRuntimeSkills(
    allRepoSkillNames,
    RUNTIME_SKILL_EXCLUSIONS.codex,
  ).skillNames;
  assert.deepEqual(codexManifest.managedSkills, expectedCodexSkills);
  assert.equal(codexManifest.managedSkills.length, 24);
  const codexSkillsCatalog = fs.readFileSync(
    path.join(tempHome, ".codex", "SKILLS-CATALOG.md"),
    "utf8",
  );
  assert.match(codexSkillsCatalog, /기본 활성 스킬: 24개/);
  assert.match(codexSkillsCatalog, expectedSourceOnlySkillPattern);
  assert.match(codexSkillsCatalog, /\.olympus\/source-skills\/docx\/SKILL\.md/);
  assertOrchestratorRetired(path.join(tempHome, ".codex"), "Codex");
  const grokCompatRules = fs.readFileSync(
    path.join(tempHome, ".claude", "CLAUDE.md"),
    "utf8",
  );
  assert.match(grokCompatRules, /## 코드 탐색과 구현/);
  assert.match(grokCompatRules, /일반 구현은 프로젝트 코드·설정·테스트와 네이티브 기능을 우선/);
  const grokCompatCatalog = fs.readFileSync(
    path.join(tempHome, ".claude", "SKILLS-CATALOG.md"),
    "utf8",
  );
  assert.match(grokCompatCatalog, /기본 활성 스킬: 25개/);
  assert.match(grokCompatCatalog, expectedSourceOnlySkillPattern);
  assert.match(grokCompatCatalog, /\.olympus\/source-skills\/docx\/SKILL\.md/);
  assertReviewPolicyInstallation(path.join(tempHome, ".claude"), grokCompatCatalog);
  assertAtlasInstallation(path.join(tempHome, ".claude"), grokCompatCatalog, "mnemo", "grok-mnemo");
  assertOrchestratorRetired(path.join(tempHome, ".claude"), "Claude/Grok");
  assert.equal(fs.existsSync(path.join(tempHome, ".claude", "agents")), false);
  assert.equal(
    fs.existsSync(path.join(repoRoot, ".agents", "skills", "zephermine", "SKILL.md")),
    false,
    "Codex skill was duplicated into the repository .agents/skills directory",
  );
  assert.equal(
    fs.existsSync(path.join(tempHome, ".codex", "agents")),
    false,
    "Codex sync created a custom-agent directory although no agent sources ship",
  );
  assert.equal(
    fs.existsSync(path.join(repoRoot, ".agents", "agents")),
    false,
    "Codex agents were duplicated into the repository .agents/agents directory",
  );

  const optInResult = spawnSync(
    process.execPath,
    [
      syncCodexAssets,
      "--include-broad-coding-skills",
      "--include-broad-coding-agents",
    ],
    { cwd: repoRoot, env, encoding: "utf8", timeout: 120000 },
  );
  assert.equal(
    optInResult.status,
    0,
    `Codex broad-skill opt-in failed\nstdout:\n${optInResult.stdout}\nstderr:\n${optInResult.stderr}`,
  );
  assert.equal(
    fs.existsSync(path.join(tempHome, ".codex", "skills", "react-dev", "SKILL.md")),
    true,
    "Broad React guide was not restored by opt-in",
  );
  // 옛 에이전트 옵트인 플래그는 받아들이되 아무것도 설치하지 않는다.
  assert.match(optInResult.stderr, /ignored --include-broad-coding-agents/);
  assert.equal(fs.existsSync(path.join(tempHome, ".codex", "agents")), false);

  const defaultResult = spawnSync(process.execPath, [syncCodexAssets], {
    cwd: repoRoot,
    env,
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(defaultResult.status, 0);
  assert.doesNotMatch(defaultResult.stderr, /duplicate-skill config block was edited/);
  assert.match(defaultResult.stdout, /\[codex-dedup\] disabled=1/);
  assert.equal(
    fs.existsSync(path.join(tempHome, ".codex", "skills", "react-dev", "SKILL.md")),
    false,
    "Returning to default policy did not remove the opt-in guide",
  );

  const retiredAgentFlagsResult = spawnSync(
    process.execPath,
    [
      syncCodexAssets,
      "--include-project-agents",
      "--include-source-only-agents",
    ],
    { cwd: repoRoot, env, encoding: "utf8", timeout: 120000 },
  );
  assert.equal(retiredAgentFlagsResult.status, 0);
  assert.match(retiredAgentFlagsResult.stderr, /ignored --include-project-agents/);
  assert.equal(
    fs.existsSync(path.join(repoRoot, ".agents", "agents")),
    false,
    "Retired project-agent flag created a repository agent mirror",
  );

  // A stale directory must still be removed when a mismatched manifest has
  // already forgotten that it was managed (the real project/global split).
  const staleSkillDir = path.join(tempHome, ".codex", "skills", "react-dev");
  fs.mkdirSync(staleSkillDir, { recursive: true });
  fs.writeFileSync(path.join(staleSkillDir, "SKILL.md"), "stale managed copy");
  for (const name of RUNTIME_SKILL_EXCLUSIONS.codex) {
    const staleExcludedDir = path.join(tempHome, ".codex", "skills", name);
    fs.mkdirSync(staleExcludedDir, { recursive: true });
    fs.writeFileSync(path.join(staleExcludedDir, "SKILL.md"), "stale incompatible copy");
  }
  const staleCleanupResult = spawnSync(process.execPath, [syncCodexAssets], {
    cwd: repoRoot,
    env,
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(staleCleanupResult.status, 0);
  assert.equal(
    fs.existsSync(staleSkillDir),
    false,
    "Policy cleanup trusted a stale manifest and left a disabled guide installed",
  );
  assert.ok(
    findFileWithContent(
      path.join(tempHome, ".codex", "_olympus-preserved"),
      "stale managed copy",
      `${path.sep}skills${path.sep}`,
    ),
    "Policy cleanup removed a same-name custom skill without preserving it",
  );
  for (const name of RUNTIME_SKILL_EXCLUSIONS.codex) {
    assert.equal(
      fs.existsSync(path.join(tempHome, ".codex", "skills", name)),
      false,
      `Codex retained incompatible skill ${name}`,
    );
  }

  const staleAgentPath = path.join(
    tempHome,
    ".codex",
    "agents",
    "chronos-worker.md",
  );
  fs.mkdirSync(path.dirname(staleAgentPath), { recursive: true });
  fs.writeFileSync(staleAgentPath, "stale managed copy");
  const staleAgentCleanupResult = spawnSync(process.execPath, [syncCodexAssets], {
    cwd: repoRoot,
    env,
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(staleAgentCleanupResult.status, 0);
  assert.equal(
    fs.existsSync(staleAgentPath),
    false,
    "Legacy cleanup left a retired Olympus agent in CODEX_HOME/agents",
  );
  assert.ok(
    findFileWithContent(
      path.join(tempHome, ".codex", "_pruned-stale-olympus"),
      "stale managed copy",
      `${path.sep}agents${path.sep}`,
    ),
    "Legacy cleanup removed a retired agent copy without a backup",
  );
  } finally {
    if (projectManifestBefore === null) {
      fs.rmSync(projectManifestPath, { force: true });
    } else {
      fs.mkdirSync(path.dirname(projectManifestPath), { recursive: true });
      fs.writeFileSync(projectManifestPath, projectManifestBefore);
    }
  }
});

// MCP registration is opt-in: a registered stdio MCP server starts with every CLI session.
for (const scenario of [
  { name: "writes the current Google CLI layout", extraArgs: "", registersMcp: false },
  {
    name: "registers the default MCP server with --register-mcp",
    extraArgs: " --register-mcp",
    registersMcp: true,
  },
]) {
test(`Antigravity-only install.bat ${scenario.name}`, () => {
  if (process.platform !== "win32") {
    test.skip("Windows-only installer test");
    return;
  }

  const tempHome = makeTempHome("ccc-antigravity-bat-test-");
  const shimDir = path.join(tempHome, "bin");
  const googleHome = path.join(tempHome, ".gemini");
  fs.mkdirSync(shimDir, { recursive: true });
  fs.writeFileSync(path.join(shimDir, "agy.cmd"), "@exit /b 0\r\n", "utf8");
  // The installer must not need a dependency install.
  fs.writeFileSync(path.join(shimDir, "npm.cmd"), "@exit /b 97\r\n", "utf8");
  const env = isolatedHomeEnv(tempHome, {
    ANTIGRAVITY_HOME: googleHome,
    CODEX_HOME: path.join(tempHome, ".codex"),
    OLYMPUS_UPDATE_CHECK_DISABLE: "1",
    PATH: `${shimDir}${path.delimiter}${process.env.PATH || ""}`,
  });

  try {
    const command = `echo.| call "${installBat}" --llm antigravity${scenario.extraArgs}`;
    const result = spawnSync("cmd.exe", ["/d", "/c", command], {
      cwd: repoRoot,
      env,
      encoding: "utf8",
      timeout: 120000,
      windowsVerbatimArguments: true,
    });
    const output = `${result.stdout || ""}\n${result.stderr || ""}`;
    assert.equal(result.error, undefined, output);
    assert.equal(result.status, 0, output);
    // 처음 설치에서 백업이 생기면, 동기화가 비교하기 전에 Mnemo 설치기가 사본을 쓴 것이다.
    assert.equal(fs.existsSync(path.join(googleHome, "_olympus-preserved")), false, output);

    assert.equal(
      fs.existsSync(path.join(googleHome, "antigravity-cli", "skills", "antigravity", "SKILL.md")),
      false,
      output,
    );
    assert.equal(
      fs.existsSync(
        path.join(
          googleHome,
          "antigravity-cli",
          "skills",
          ".olympus",
          "source-skills",
          "antigravity",
          "SKILL.md",
        ),
      ),
      true,
      "The Antigravity review adapter should remain available through the source-only catalog",
    );
    assert.equal(
      fs.existsSync(
        path.join(googleHome, "antigravity-cli", "skills", "antigravity-mnemo", "SKILL.md"),
      ),
      true,
    );
    assert.equal(
      fs.existsSync(path.join(googleHome, "antigravity-cli", "skills", "gemini", "SKILL.md")),
      false,
    );
    assert.equal(
      fs.existsSync(path.join(googleHome, "config", "hooks", "antigravity-hook.js")),
      true,
    );
    assert.equal(
      fs.existsSync(path.join(googleHome, "config", "hooks", "olympus-save-turn.js")),
      true,
    );

    const hooks = JSON.parse(
      fs.readFileSync(path.join(googleHome, "config", "hooks.json"), "utf8"),
    );
    assert.equal(
      hooks["olympus-core"].PreToolUse[0].matcher,
      "write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content",
    );
    assert.match(hooks["olympus-core"].Stop[0].command, /antigravity-hook\.js"? chronos$/);
    assert.match(
      hooks["olympus-antigravity-mnemo"].Stop[0].command,
      /olympus-save-turn\.js/,
    );

    const rules = fs.readFileSync(path.join(googleHome, "GEMINI.md"), "utf8");
    assert.match(rules, /ANTIGRAVITY-MNEMO:START/);
    for (const command of [
      "/goal",
      "/plan",
      "/grill-me",
      "/teamwork-preview",
      "/learn",
      "/schedule",
      "/browser",
    ]) {
      assert.ok(rules.includes(command), `installed Antigravity rules omit ${command}`);
    }
    const mcpConfigPath = path.join(googleHome, "config", "mcp_config.json");
    const mcpServers = fs.existsSync(mcpConfigPath)
      ? JSON.parse(fs.readFileSync(mcpConfigPath, "utf8")).mcpServers || {}
      : {};
    if (scenario.registersMcp) {
      assert.ok(mcpServers.playwright, output);
      assert.equal(Object.prototype.hasOwnProperty.call(mcpServers, "context7"), false);
      assert.match(output, /- MCP: Installed/);
      assert.doesNotMatch(output, /\[NOTE\] MCP servers were not registered/);
    } else {
      assert.deepEqual(Object.keys(mcpServers), [], "the default install registered MCP servers");
      assert.match(output, /- MCP: Not registered - pass --register-mcp to register/);
      assert.match(output, /\[NOTE\] MCP servers were not registered \(default\)/);
    }
    assert.match(output, /\[Antigravity\]/);
    assert.doesNotMatch(output, /not recognized as an internal or external command/i);
  } finally {
    fs.rmSync(tempHome, { recursive: true, force: true });
  }
});
}

// 묶음 수를 하나 줄였을 때 보호 훅과 반복 훅이 조용히 빠진 적이 있다. 설치기가 실제로 넘기는 묶음으로 확인한다.
test("the bundles the installer selects configure every Claude hook", () => {
  const home = makeTempHome("ccc-bundle-hooks-test-");
  const selected = spawnSync(process.execPath, [path.join(repoRoot, "install-select.js"), "--llm", "claude"], { encoding: "utf8" });
  assert.equal(selected.status, 0, selected.stderr);
  const bundles = selected.stdout.trim().split(/\r?\n/)[1];
  const settingsPath = path.join(home, "settings.json");
  const result = spawnSync(process.execPath, [
    path.join(repoRoot, "install-hooks-config.js"), path.join(home, "hooks"), settingsPath,
    "--bash", "--components", bundles, "--llms", "claude",
  ], { encoding: "utf8", env: isolatedHomeEnv(home) });
  assert.equal(result.status, 0, result.stderr);
  const settings = fs.readFileSync(settingsPath, "utf8");
  for (const hook of ["check-new-file", "protect-files", "validate-api", "loop-stop", "orchestrator-detector", "save-conversation"]) {
    assert.ok(settings.includes(hook), `${hook} is missing for bundles ${bundles}`);
  }
});

// `mcp remove` + `mcp add` rewrites the entry - on Codex that drops a user's
// `enabled = false`. A plain reinstall must therefore not call either command.
for (const scenario of [
  { name: "leaves MCP registration alone by default", extraArgs: "", registersMcp: false },
  {
    name: "registers Playwright with --register-mcp",
    extraArgs: " --register-mcp",
    registersMcp: true,
  },
  {
    name: "reports a failed Codex registration with --register-mcp",
    extraArgs: " --register-mcp",
    registersMcp: true,
    failPlaywright: true,
  },
  {
    name: "reports a failed Claude Playwright registration",
    extraArgs: " --register-mcp",
    registersMcp: true,
    failClaude: true,
  },
]) {
test(`Claude and Codex install.bat ${scenario.name}`, () => {
  if (process.platform !== "win32") {
    test.skip("Windows-only installer test");
    return;
  }

  const tempHome = makeTempHome("ccc-bat-mcp-optin-test-");
  const shimDir = path.join(tempHome, "bin");
  const callsFile = path.join(tempHome, "cli-calls.log");
  const codexHome = path.join(tempHome, ".codex");
  fs.mkdirSync(shimDir, { recursive: true });
  for (const cli of ["claude", "codex"]) {
    fs.writeFileSync(
      path.join(shimDir, `${cli}.cmd`),
      [
        `@echo ${cli} %*>>"%CLI_CALLS_FILE%"`,
        ...(cli === "claude" && scenario.failClaude ? ['@if "%1 %2 %3"=="mcp add --scope" exit /b 42'] : []),
        ...(cli === "codex" ? [
          '@if "%1 %2"=="mcp list" echo []',
          '@if "%1 %2"=="mcp get" exit /b 1',
          ...(scenario.failPlaywright ? ['@if "%1 %2 %3"=="mcp add playwright" exit /b 42'] : []),
        ] : []),
        '@exit /b 0',
      ].join("\r\n"),
      "utf8",
    );
  }
  // An older install left a built runtime. It must go away without a dependency install.
  fs.writeFileSync(path.join(shimDir, "npm.cmd"), "@exit /b 97\r\n", "utf8");
  for (const home of [path.join(tempHome, ".claude"), codexHome]) {
    const serverRoot = path.join(home, ".olympus", "runtime-modules", "orchestrator", "mcp-server");
    for (const [relativePath, content] of [
      [path.join("dist", "index.js"), "// fixture\n"],
      [path.join("node_modules", "better-sqlite3", "package.json"), "{}\n"],
    ]) {
      fs.mkdirSync(path.dirname(path.join(serverRoot, relativePath)), { recursive: true });
      fs.writeFileSync(path.join(serverRoot, relativePath), content, "utf8");
    }
  }
  const env = isolatedHomeEnv(tempHome, {
    ANTIGRAVITY_HOME: path.join(tempHome, ".gemini"),
    CODEX_HOME: codexHome,
    CLI_CALLS_FILE: callsFile,
    OLYMPUS_UPDATE_CHECK_DISABLE: "1",
    PATH: `${shimDir}${path.delimiter}${process.env.PATH || ""}`,
  });

  try {
    const command = `echo.| call "${installBat}" --llm claude,codex${scenario.extraArgs}`;
    const result = spawnSync("cmd.exe", ["/d", "/c", command], {
      cwd: repoRoot,
      env,
      encoding: "utf8",
      timeout: 120000,
      windowsVerbatimArguments: true,
    });
    const output = `${result.stdout || ""}\n${result.stderr || ""}`;
    assert.equal(result.error, undefined, output);
    assert.equal(result.status, scenario.failClaude || scenario.failPlaywright ? 1 : 0, output);
    assert.doesNotMatch(output, /was unexpected at this time|not recognized as an internal/i);
    assertOrchestratorRetired(path.join(tempHome, ".claude"), "Claude");
    assertOrchestratorRetired(codexHome, "Codex");

    const cliCalls = fs.existsSync(callsFile)
      ? fs.readFileSync(callsFile, "utf8").trim().split(/\r?\n/)
      : [];
    const mcpChanges = cliCalls.filter((call) => /\bmcp (?:add|remove)\b/.test(call));

    if (scenario.registersMcp) {
      assert.ok(mcpChanges.some((call) => /^codex mcp add playwright /.test(call)), output);
      assert.ok(!mcpChanges.some((call) => /\borchestrator\b/.test(call)), output);
      if (scenario.failClaude) {
        assert.match(output, /Requested Claude MCP registration did not complete\. Playwright: Install failed/);
        assert.doesNotMatch(output, /Installation complete!/);
        return;
      }
      if (scenario.failPlaywright) {
        assert.match(output, /MCP: Install failed/);
        assert.doesNotMatch(output, /Installation complete!/);
        return;
      }
      assert.doesNotMatch(output, /\[NOTE\] MCP servers were not registered/);
    } else {
      assert.deepEqual(
        mcpChanges,
        [],
        `The default install changed MCP registration:\n${mcpChanges.join("\n")}`,
      );
      assert.match(output, /- MCP: Not registered - pass --register-mcp to register/);
      assert.match(output, /\[NOTE\] MCP servers were not registered \(default\)/);
    }
  } finally {
    fs.rmSync(tempHome, { recursive: true, force: true });
  }
});
}

test("Codex global sync does not apply project-manifest ownership to another home", () => {
  const tempHome = makeTempHome("ccc-codex-home-scope-test-");
  const codexHome = path.join(tempHome, ".codex");
  const projectManifestPath = path.join(
    repoRoot,
    ".agents",
    ".codex-sync-manifest.json",
  );
  const projectManifestBefore = fs.existsSync(projectManifestPath)
    ? fs.readFileSync(projectManifestPath)
    : null;
  const localSkill = path.join(
    codexHome,
    "skills",
    "cross-home-local",
    "SKILL.md",
  );
  fs.mkdirSync(path.dirname(localSkill), { recursive: true });
  fs.writeFileSync(localSkill, "cross-home local skill", "utf8");
  fs.mkdirSync(path.dirname(projectManifestPath), { recursive: true });
  fs.writeFileSync(
    projectManifestPath,
    JSON.stringify({ managedSkills: ["cross-home-local"] }),
    "utf8",
  );

  try {
    const result = spawnSync(process.execPath, [syncCodexAssets], {
      cwd: repoRoot,
      env: { ...process.env, CODEX_HOME: codexHome },
      encoding: "utf8",
      timeout: 120000,
    });
    assert.equal(
      result.status,
      0,
      `Codex sync failed\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
    );
    assert.equal(
      fs.readFileSync(localSkill, "utf8"),
      "cross-home local skill",
      "Project manifest ownership leaked into a different Codex home",
    );
    const globalManifest = JSON.parse(
      fs.readFileSync(path.join(codexHome, ".codex-sync-manifest.json"), "utf8"),
    );
    assert.equal(globalManifest.scope, "codex-home");
    assert.equal(globalManifest.scopeRoot, codexHome);
    const catalog = fs.readFileSync(path.join(codexHome, "SKILLS-CATALOG.md"), "utf8");
    assertReviewPolicyInstallation(codexHome, catalog);
    assertAtlasInstallation(codexHome, catalog, "codex-mnemo");
  } finally {
    if (projectManifestBefore === null) {
      fs.rmSync(projectManifestPath, { force: true });
    } else {
      fs.writeFileSync(projectManifestPath, projectManifestBefore);
    }
  }
});

test("Claude source-only policy preserves user-owned skill overrides without adding entries", () => {
  const tempHome = makeTempHome("ccc-skill-policy-test-");
  const settingsPath = path.join(tempHome, "settings.json");
  fs.writeFileSync(
    settingsPath,
    JSON.stringify({
      skillOverrides: {
        "react-dev": "off",
        "dotnet-coding-standards": "on",
        "systematic-debugging": "off",
      },
    }),
  );

  const result = spawnSync(
    process.execPath,
    [
      installHooksConfig,
      path.join(tempHome, "hooks"),
      settingsPath,
      "--windows",
      "--components",
      "mnemo",
      "--llms",
      "claude",
    ],
    { encoding: "utf8", timeout: 30000 },
  );

  assert.equal(
    result.status,
    0,
    `install-hooks-config failed\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );

  const settings = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
  assert.equal(settings.skillOverrides["react-dev"], "off");
  assert.equal(settings.skillOverrides["dotnet-coding-standards"], "on");
  assert.equal(settings.skillOverrides["systematic-debugging"], "off");
  assert.equal(Object.keys(settings.skillOverrides).length, 3);
});

test("Antigravity hook config preserves unrelated groups and rejects the retired target", () => {
  const tempHome = makeTempHome("ccc-antigravity-hooks-test-");
  const hooksDir = path.join(tempHome, "config", "hooks");
  const configPath = path.join(tempHome, "config", "hooks.json");
  fs.mkdirSync(hooksDir, { recursive: true });
  fs.writeFileSync(path.join(hooksDir, "antigravity-hook.js"), "// fixture\n", "utf8");
  fs.writeFileSync(
    configPath,
    JSON.stringify({ thirdParty: { Stop: [{ type: "command", command: "node third-party.js" }] } }),
    "utf8",
  );

  const install = spawnSync(process.execPath, [
    installHooksConfig,
    hooksDir,
    configPath,
    "--bash",
    "--components",
    "all",
    "--target",
    "antigravity",
  ], { encoding: "utf8", timeout: 30000 });
  assert.equal(install.status, 0, install.stderr);
  const configured = JSON.parse(fs.readFileSync(configPath, "utf8"));
  assert.ok(configured.thirdParty);
  const edits = new RegExp(`^(?:${configured["olympus-core"].PreToolUse[0].matcher})$`);
  for (const name of ["edit_file", "write_file", "write_to_file", "replace_file_content", "multi_replace_file_content"]) {
    assert.match(name, edits);
  }
  for (const name of ["read_file", "run_command"]) assert.doesNotMatch(name, edits);
  assert.match(configured["olympus-core"].PreToolUse[0].hooks[0].command, /antigravity-hook\.js"? safety$/);
  assert.match(configured["olympus-core"].Stop[0].command, /antigravity-hook\.js"? chronos$/);

  const retired = spawnSync(process.execPath, [
    installHooksConfig,
    hooksDir,
    configPath,
    "--bash",
    "--target",
    "gemini",
  ], { encoding: "utf8", timeout: 30000 });
  assert.notEqual(retired.status, 0);
  assert.match(retired.stderr, /retired.*antigravity/i);

  const uninstall = spawnSync(process.execPath, [
    installHooksConfig,
    hooksDir,
    configPath,
    "--uninstall",
    "--target",
    "antigravity",
  ], { encoding: "utf8", timeout: 30000 });
  assert.equal(uninstall.status, 0, uninstall.stderr);
  const remaining = JSON.parse(fs.readFileSync(configPath, "utf8"));
  assert.deepEqual(Object.keys(remaining), ["thirdParty"]);
});

function writeMcpCliFixture(home, name, script) {
  const bin = path.join(home, "bin");
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, "fixture.js"), script);
  if (process.platform === "win32") {
    fs.writeFileSync(path.join(bin, name + ".cmd"), '@node "%~dp0fixture.js" %*\r\n@exit /b %errorlevel%\r\n');
  } else {
    fs.writeFileSync(path.join(bin, name), '#!/bin/sh\nexec node "$(dirname "$0")/fixture.js" "$@"\n', { mode: 0o755 });
  }
  return bin;
}

test("Claude MCP only changes the requested scope when another scope shadows it", () => {
  const home = makeTempHome("ccc-claude-mcp-scope-");
  const bin = writeMcpCliFixture(home, "claude", `
    const fs = require("node:fs");
    const [, action, ...args] = process.argv.slice(2);
    const entries = JSON.parse(fs.readFileSync(process.env.REGISTRY, "utf8"));
    if (action === "get") {
      const effective = ["local", "project", "user"].find(key => key in entries);
      if (!effective) process.exit(1);
      console.log("Scope: " + effective + " config\\nCommand: node\\nArgs: --version");
    } else if (action === "remove") {
      const scope = args[args.indexOf("-s") + 1];
      if (scope === process.env.FAIL_REMOVE) process.exit(1);
      delete entries[scope];
      fs.writeFileSync(process.env.REGISTRY, JSON.stringify(entries));
    } else if (action === "add") {
      const scope = args[args.indexOf("--scope") + 1];
      if (scope in entries) {
        console.error("MCP server playwright already exists in " + (scope === "project" ? ".mcp.json" : scope + " config"));
        process.exit(1);
      }
      entries[scope] = "packaged";
      fs.writeFileSync(process.env.REGISTRY, JSON.stringify(entries));
    }
  `);
  const registry = path.join(home, "scopes.json");
  const env = isolatedHomeEnv(home, { PATH: bin + path.delimiter + process.env.PATH, REGISTRY: registry });
  const run = (...args) => spawnSync(process.execPath, [path.join(repoRoot, "install-mcp.js"), ...args, "playwright"],
    { cwd: home, env, encoding: "utf8" });
  const read = () => JSON.parse(fs.readFileSync(registry, "utf8"));
  const personal = { local: "personal-local", project: "personal-project" };
  fs.writeFileSync(registry, JSON.stringify(personal));
  assert.equal(run().status, 0);
  assert.deepEqual(read(), { ...personal, user: "packaged" });

  fs.writeFileSync(registry, JSON.stringify({ ...personal, user: "personal-user" }));
  for (const scope of ["user", "project"]) {
    const before = read();
    assert.equal(run("--scope", scope).status, 0);
    assert.deepEqual(read(), before);
    env.FAIL_REMOVE = scope;
    assert.equal(run("--scope", scope, "--force").status, 1);
    assert.deepEqual(read(), before);
    delete env.FAIL_REMOVE;
    assert.equal(run("--scope", scope, "--force").status, 0);
    assert.deepEqual(read(), { ...before, [scope]: "packaged" });
  }
});

test("Codex MCP reports partial registration, removal and unreadable registry failures", () => {
  const home = makeTempHome("ccc-codex-mcp-status-");
  const bin = writeMcpCliFixture(home, "codex", `
    const fs = require("node:fs");
    const [, , , action, name] = process.argv;
    const state = JSON.parse(fs.readFileSync(process.env.REGISTRY, "utf8"));
    if (action === "list") console.log(JSON.stringify(state.map(name => ({ name }))));
    if (action === "get" && !state.includes(name)) process.exit(1);
    if (action === "add" || action === "remove") {
      if (name === process.env.FAIL_SERVER) process.exit(42);
      const next = action === "add" ? [...state, name] : state.filter(item => item !== name);
      fs.writeFileSync(process.env.REGISTRY, JSON.stringify(next));
    }
  `);
  const registry = path.join(home, "registry.json");
  fs.writeFileSync(registry, "[]");
  const env = isolatedHomeEnv(home, {
    CODEX_HOME: path.join(home, ".codex"), PATH: bin + path.delimiter + process.env.PATH,
    REGISTRY: registry, FAIL_SERVER: "context7",
  });
  const run = (...args) => spawnSync(process.execPath, [path.join(repoRoot, "install-mcp-codex.js"), ...args],
    { cwd: home, env, encoding: "utf8" });

  const partial = run("--all");
  assert.equal(partial.status, 1);
  assert.match(partial.stderr, /context7 install failed/);
  assert.deepEqual(JSON.parse(fs.readFileSync(registry, "utf8")), ["playwright"]);
  env.FAIL_SERVER = "";
  assert.equal(run("--all").status, 0);
  assert.deepEqual(JSON.parse(fs.readFileSync(registry, "utf8")).sort(), ["context7", "playwright"]);
  assert.equal(run("playwright", "unknown-server").status, 1);

  env.FAIL_SERVER = "context7";
  assert.equal(run("--uninstall", "context7", "playwright").status, 1);
  assert.deepEqual(JSON.parse(fs.readFileSync(registry, "utf8")), ["context7"]);
  assert.equal(run("--uninstall", "playwright").status, 0);

  fs.writeFileSync(registry, "unreadable fixture");
  for (const args of [["playwright"], ["--uninstall", "playwright"], ["--list"]]) {
    const result = run(...args);
    assert.equal(result.status, 1);
    assert.doesNotMatch(result.stdout, /not installed/);
    assert.doesNotMatch(result.stderr, /unreadable fixture/);
    if (args[0] === "--list") assert.match(result.stdout, /status unknown\s+playwright/);
    assert.equal(fs.readFileSync(registry, "utf8"), "unreadable fixture");
  }
});

test("Antigravity MCP adapter owns only the entries it installs", () => {
  const googleHome = makeTempHome("ccc-antigravity-mcp-test-");
  const env = { ...process.env, ANTIGRAVITY_HOME: googleHome };
  const configPath = path.join(googleHome, "config", "mcp_config.json");
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  fs.writeFileSync(
    configPath,
    JSON.stringify({ mcpServers: { personal: { command: "personal-mcp" } } }),
    "utf8",
  );

  const install = spawnSync(process.execPath, [installAntigravityMcp, "context7", "playwright"], {
    cwd: repoRoot,
    env,
    encoding: "utf8",
    timeout: 30000,
  });
  assert.equal(install.status, 0, install.stderr);
  let config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  assert.deepEqual(config.mcpServers.personal, { command: "personal-mcp" });
  assert.equal(config.mcpServers.context7.command, "npx");
  assert.equal(config.mcpServers.playwright.command, "npx");

  config.mcpServers.context7.args.push("--user-modified");
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), "utf8");
  const uninstall = spawnSync(
    process.execPath,
    [installAntigravityMcp, "--uninstall", "context7", "playwright"],
    { cwd: repoRoot, env, encoding: "utf8", timeout: 30000 },
  );
  assert.equal(uninstall.status, 0, uninstall.stderr);
  config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  assert.ok(config.mcpServers.context7, "modified managed entry should be preserved");
  assert.equal(Object.prototype.hasOwnProperty.call(config.mcpServers, "playwright"), false);
  assert.deepEqual(config.mcpServers.personal, { command: "personal-mcp" });
});

for (const [filename, field] of [
  ["config/mcp_config.json", "mcpServers"],
  ["antigravity-cli/.olympus-mcp-manifest.json", "managedServers"],
]) {
  test(`Antigravity MCP preserves both files when ${filename} is unreadable or invalid`, () => {
    const home = makeTempHome("ccc-antigravity-mcp-invalid-");
    const config = path.join(home, "config", "mcp_config.json");
    const manifest = path.join(home, "antigravity-cli", ".olympus-mcp-manifest.json");
    const broken = path.join(home, filename);
    const other = broken === config ? manifest : config;
    const env = { ...process.env, ANTIGRAVITY_HOME: home };
    fs.mkdirSync(path.dirname(config));
    fs.mkdirSync(path.dirname(manifest));
    const valid = Buffer.from(JSON.stringify({
      [broken === config ? "managedServers" : "mcpServers"]: { context7: { command: "existing" } },
    }));
    fs.writeFileSync(other, valid);
    const invalidInputs = [
      '{"fixture-private-value":', "[]", "null", JSON.stringify({ [field]: [] }),
      JSON.stringify({ [field]: null }),
      Buffer.concat([Buffer.from('{"label":"'), Buffer.from([0xff]), Buffer.from('"}')]),
    ];
    if (broken === manifest) invalidInputs.push('{"updatedAt":"legacy"}');
    for (const input of invalidInputs) {
      const original = Buffer.from(input);
      for (const args of [["playwright"], ["--uninstall", "context7"]]) {
        fs.writeFileSync(broken, original);
        const result = spawnSync(process.execPath, [installAntigravityMcp, ...args], { env, encoding: "utf8" });
        assert.equal(result.status, 1);
        assert.ok(result.stderr.includes(broken), result.stderr);
        assert.doesNotMatch(result.stderr, /fixture-private-value/);
        assert.deepEqual(fs.readFileSync(broken), original);
        assert.deepEqual(fs.readFileSync(other), valid);
      }
    }
    fs.unlinkSync(broken);
    fs.mkdirSync(broken);
    const unreadable = spawnSync(process.execPath, [installAntigravityMcp, "playwright"], { env, encoding: "utf8" });
    assert.equal(unreadable.status, 1);
    assert.ok(unreadable.stderr.includes(broken), unreadable.stderr);
    assert.ok(fs.statSync(broken).isDirectory());
    assert.deepEqual(fs.readFileSync(other), valid);
  });
}

test("Antigravity MCP initializes missing state and retains existing UTF-8 settings", () => {
  const home = makeTempHome("ccc-antigravity-mcp-init-");
  const env = { ...process.env, ANTIGRAVITY_HOME: home };
  const config = path.join(home, "config", "mcp_config.json");
  const manifest = path.join(home, "antigravity-cli", ".olympus-mcp-manifest.json");
  fs.mkdirSync(path.dirname(config));
  fs.writeFileSync(config, '\uFEFF{"label":"기존 설정"}', "utf8");
  const install = spawnSync(process.execPath, [installAntigravityMcp, "playwright"], { env, encoding: "utf8" });
  assert.equal(install.status, 0, install.stderr);
  const state = JSON.parse(fs.readFileSync(config, "utf8"));
  assert.equal(state.label, "기존 설정");
  assert.deepEqual(JSON.parse(fs.readFileSync(manifest, "utf8")).managedServers.playwright, state.mcpServers.playwright);
});

test("Antigravity Mnemo parses camelCase transcripts, redacts private blocks, and deduplicates", async () => {
  const tempRoot = makeTempHome("ccc-antigravity-turn-test-");
  const transcriptPath = path.join(tempRoot, "transcript.jsonl");
  fs.writeFileSync(transcriptPath, [
    JSON.stringify({ step_index: 1, source: "USER_EXPLICIT", type: "USER_INPUT", content: "질문 <private>secret</private>" }),
    JSON.stringify({ step_index: 2, source: "MODEL", type: "THOUGHT", content: "internal reasoning" }),
    JSON.stringify({ step_index: 3, source: "MODEL", type: "MESSAGE", content: { text: "최종 답변" } }),
    "",
  ].join("\n"), "utf8");
  const payload = { conversationId: "conversation-1", transcriptPath };
  const turn = latestAntigravityTurn(payload);
  assert.equal(turn.userText, "질문 [PRIVATE]");
  assert.equal(turn.assistantText, "최종 답변");
  assert.equal(turn.order, 3);

  await appendAntigravityTurn(tempRoot, payload, turn);
  await appendAntigravityTurn(tempRoot, payload, turn);
  const date = new Date().toLocaleDateString("en-CA");
  const saved = fs.readFileSync(
    path.join(tempRoot, "conversations", `${date}-antigravity.md`),
    "utf8",
  );
  assert.equal((saved.match(/## \[.*?\] User/g) || []).length, 1);
  assert.equal((saved.match(/## \[.*?\] Assistant/g) || []).length, 1);
  assert.match(saved, /질문 \[PRIVATE\]/);
  assert.doesNotMatch(saved, /secret|internal reasoning/);
  assert.equal(fs.existsSync(path.join(tempRoot, "MEMORY.md")), true);
});

test("Antigravity core hook blocks protected files and drives Chronos through Stop", () => {
  const adapter = path.join(repoRoot, "hooks", "antigravity-hook.js");
  const safety = spawnSync(process.execPath, [adapter, "safety"], {
    cwd: repoRoot,
    input: JSON.stringify({
      workspacePaths: [repoRoot],
      toolCall: { args: { filePath: ".env" } },
    }),
    encoding: "utf8",
    timeout: 30000,
  });
  assert.equal(safety.status, 0, safety.stderr);
  assert.equal(JSON.parse(safety.stdout).decision, "deny");

  const tempRoot = makeTempHome("ccc-antigravity-chronos-test-");
  const stateDir = path.join(tempRoot, ".chronos");
  const statePath = path.join(stateDir, "loop-state.md");
  const transcriptPath = path.join(tempRoot, "transcript.jsonl");
  fs.mkdirSync(stateDir, { recursive: true });
  fs.writeFileSync(statePath, [
    "---",
    "iteration: 0",
    "max_iterations: 2",
    "completion_promise: null",
    "session_id: conversation-1",
    "---",
    "계속 검증하고 수정한다.",
    "",
  ].join("\n"), "utf8");
  fs.writeFileSync(
    transcriptPath,
    `${JSON.stringify({ source: "MODEL", type: "MESSAGE", content: "아직 진행 중" })}\n`,
    "utf8",
  );
  const payload = JSON.stringify({
    conversationId: "conversation-1",
    workspacePaths: [tempRoot],
    transcriptPath,
  });
  const continued = spawnSync(process.execPath, [adapter, "chronos"], {
    cwd: repoRoot,
    input: payload,
    encoding: "utf8",
    timeout: 30000,
  });
  assert.equal(continued.status, 0, continued.stderr);
  const continuedResult = JSON.parse(continued.stdout);
  assert.equal(continuedResult.decision, "continue");
  assert.match(continuedResult.reason, /계속 검증하고 수정한다\./);
  assert.equal(Object.hasOwn(continuedResult, "systemMessage"), false);
  assert.match(fs.readFileSync(statePath, "utf8"), /^iteration: 1$/m);

  fs.writeFileSync(
    transcriptPath,
    `${JSON.stringify({ source: "MODEL", type: "MESSAGE", content: "Chronos Complete" })}\n`,
    "utf8",
  );
  const completed = spawnSync(process.execPath, [adapter, "chronos"], {
    cwd: repoRoot,
    input: payload,
    encoding: "utf8",
    timeout: 30000,
  });
  assert.equal(completed.status, 0, completed.stderr);
  assert.equal(JSON.parse(completed.stdout).decision, "allow");
  assert.equal(fs.existsSync(statePath), false);
});

test("shared runtime skill policy is fail-closed with narrow and full opt-ins", () => {
  assert.equal(DEFAULT_DISABLED_BROAD_CODING_SKILLS.length, 8);
  assert.deepEqual(DEFAULT_COMMON_RUNTIME_SKILLS, [
    "aegis",
    "api-tester",
    "argos",
    "atlas",
    "auto-continue-loop",
    "biz-strategy",
    "ceo",
    "clio",
    "consistency-audit",
    "design-plan",
    "explain",
    "hestia",
    "iris",
    "ko-en-translator",
    "minos",
    "recipe",
    "release-notes",
    "seo-audit",
    "themis",
    "video-maker",
    "zephermine",
    "zeus",
  ]);
  assert.equal(DEFAULT_RUNTIME_SKILL_ALLOWLIST.length, 28);
  assert.deepEqual(RUNTIME_SKILL_ADDITIONS.codex, [
    "agent-team-codex",
    "codex-mnemo",
  ]);

  const all = [
    "zephermine",
    "react-dev",
    "test-driven-development",
    "future-skill",
    "mnemo",
  ];
  const defaults = selectRuntimeSkills(all, ["mnemo"]);
  assert.deepEqual(defaults.skillNames, ["zephermine"]);
  assert.deepEqual(defaults.runtimeExcludedNames, ["mnemo"]);
  assert.deepEqual(defaults.defaultDisabledNames, [
    "react-dev",
    "test-driven-development",
    "future-skill",
  ]);

  const broadOptIn = selectRuntimeSkills(all, ["mnemo"], false, true);
  assert.deepEqual(broadOptIn.skillNames, [
    "zephermine",
    "react-dev",
    "test-driven-development",
  ]);
  assert.deepEqual(broadOptIn.defaultDisabledNames, ["future-skill"]);

  const fullOptIn = selectRuntimeSkills(all, ["mnemo"], true);
  assert.deepEqual(fullOptIn.skillNames, [
    "zephermine",
    "react-dev",
    "test-driven-development",
    "future-skill",
  ]);
  assert.deepEqual(fullOptIn.defaultDisabledNames, []);

  for (const runtime of ["claude", "codex", "antigravity", "grok", "opencode"]) {
    const selection = selectRuntimeSkills(
      DEFAULT_RUNTIME_SKILL_ALLOWLIST,
      RUNTIME_SKILL_EXCLUSIONS[runtime],
    );
    assert.equal(selection.skillNames.length, runtime === "claude" ? 25 : 24);
    for (const required of [
      ...DEFAULT_COMMON_RUNTIME_SKILLS,
      ...RUNTIME_SKILL_ADDITIONS[runtime],
    ]) {
      assert.equal(
        selection.skillNames.includes(required),
        true,
        `${runtime} is missing ${required}`,
      );
    }
  }
});

test("Claude skill sync installs only the allowlist and catalogs source-only paths", () => {
  const tempHome = makeTempHome("ccc-claude-skills-test-");
  const localSkill = path.join(tempHome, "skills", "local-only", "SKILL.md");
  fs.mkdirSync(path.dirname(localSkill), { recursive: true });
  fs.writeFileSync(localSkill, "---\nname: local-only\ndescription: local\n---\n");
  const customDocx = path.join(tempHome, "skills", "docx", "SKILL.md");
  fs.mkdirSync(path.dirname(customDocx), { recursive: true });
  fs.writeFileSync(customDocx, "custom same-name docx skill", "utf8");

  const defaultResult = spawnSync(process.execPath, [syncClaudeSkills, tempHome], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(
    defaultResult.status,
    0,
    `Claude skill sync failed\nstdout:\n${defaultResult.stdout}\nstderr:\n${defaultResult.stderr}`,
  );

  const managed = JSON.parse(
    fs.readFileSync(path.join(tempHome, ".claude-skills-sync-manifest.json"), "utf8"),
  ).managedSkills;
  assert.equal(managed.length, 25);
  assert.equal(fs.existsSync(path.join(tempHome, "skills", "zephermine", "SKILL.md")), true);
  assert.equal(fs.existsSync(path.join(tempHome, "skills", "docx", "SKILL.md")), false);
  assert.equal(fs.existsSync(localSkill), true);
  assert.ok(
    findFileWithContent(
      path.join(tempHome, "_olympus-preserved"),
      "custom same-name docx skill",
    ),
    "Claude sync removed a same-name user skill without preserving it",
  );

  const catalog = fs.readFileSync(path.join(tempHome, "SKILLS-CATALOG.md"), "utf8");
  assert.match(catalog, /기본 활성 스킬: 25개/);
  assert.match(catalog, expectedSourceOnlySkillPattern);
  assert.match(catalog, /\| zephermine \| active \|/);
  assert.match(catalog, /\| docx \| source-only \|/);
  assertReviewPolicyInstallation(tempHome, catalog);
  assertAtlasInstallation(tempHome, catalog, "mnemo", "grok-mnemo");
  assert.match(
    catalog,
    new RegExp(
      path.join(tempHome, ".olympus", "source-skills", "docx", "SKILL.md")
        .replace(/\\/g, "/")
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    ),
  );
  assert.equal(
    fs.existsSync(
      path.join(tempHome, ".olympus", "source-skills", "docx", "SKILL.md"),
    ),
    true,
  );
  assertOrchestratorRetired(tempHome, "Claude");

  const fullResult = spawnSync(
    process.execPath,
    [syncClaudeSkills, tempHome, "--include-source-only-skills"],
    { cwd: repoRoot, encoding: "utf8", timeout: 120000 },
  );
  assert.equal(fullResult.status, 0);
  assert.equal(fs.existsSync(path.join(tempHome, "skills", "docx", "SKILL.md")), true);

  const restoredDefault = spawnSync(process.execPath, [syncClaudeSkills, tempHome], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(restoredDefault.status, 0);
  assert.equal(fs.existsSync(path.join(tempHome, "skills", "docx")), false);
  assert.equal(fs.existsSync(localSkill), true);
});

test("Antigravity sync installs skills and hooks without custom agents and ignores retired agent flags", () => {
  const googleHome = makeTempHome("ccc-antigravity-no-agents-test-");
  const env = { ...process.env, ANTIGRAVITY_HOME: googleHome };
  const cliHome = path.join(googleHome, "antigravity-cli");
  const agentsHome = path.join(googleHome, "config", "agents");
  const skillsHome = path.join(cliHome, "skills");

  const defaultResult = spawnSync(process.execPath, [syncAntigravityAssets], {
    cwd: repoRoot,
    env,
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(
    defaultResult.status,
    0,
    `Default Antigravity sync failed\nstdout:\n${defaultResult.stdout}\nstderr:\n${defaultResult.stderr}`,
  );
  const manifest = JSON.parse(
    fs.readFileSync(path.join(cliHome, ".olympus-sync-manifest.json"), "utf8"),
  );
  assert.equal(manifest.managedSkills.length, 24);
  assert.equal("managedAgents" in manifest, false);
  const skillsCatalog = fs.readFileSync(path.join(cliHome, "SKILLS-CATALOG.md"), "utf8");
  assert.match(skillsCatalog, /기본 활성 스킬: 24개/);
  assert.match(skillsCatalog, expectedSourceOnlySkillPattern);
  const resources = path.join(skillsHome, ".olympus");
  assert.equal(fs.readFileSync(path.join(resources, "SKILLS-CATALOG.md"), "utf8"), skillsCatalog);
  assert.equal(fs.existsSync(path.join(resources, "SKILL.md")), false);
  const dormantRows = skillsCatalog.split("\n").filter(line => line.includes("| source-only |"));
  assert.ok(dormantRows.length >= 77);
  for (const row of dormantRows) {
    const [, name, , , entry] = row.split("|").map(cell => cell.trim());
    assert.equal(path.normalize(entry), path.join(resources, "source-skills", name, "SKILL.md"));
    assert.equal(fs.existsSync(entry), true);
    assert.equal(fs.existsSync(path.join(skillsHome, name, "SKILL.md")), false);
  }
  assertReviewPolicyInstallation(cliHome, skillsCatalog, skillsHome);
  assertAtlasInstallation(cliHome, skillsCatalog, "antigravity-mnemo");
  assertOrchestratorRetired(cliHome, "Antigravity", skillsHome);
  assert.equal(
    fs.existsSync(path.join(googleHome, "config", "hooks", "antigravity-hook.js")),
    true,
  );
  assert.equal(fs.existsSync(agentsHome), false, "Antigravity sync created a custom-agent directory");
  assert.equal(fs.existsSync(path.join(cliHome, "AGENTS-CATALOG.md")), false);

  for (const name of RUNTIME_SKILL_EXCLUSIONS.antigravity) {
    const staleExcludedDir = path.join(skillsHome, name);
    fs.mkdirSync(staleExcludedDir, { recursive: true });
    fs.writeFileSync(path.join(staleExcludedDir, "SKILL.md"), "stale incompatible copy");
  }
  const legacyLibrary = path.join(cliHome, ".olympus", "source-skills");
  fs.mkdirSync(legacyLibrary, { recursive: true });
  fs.writeFileSync(path.join(legacyLibrary, "local.md"), "user edit");
  const retiredFlagResult = spawnSync(
    process.execPath,
    [syncAntigravityAssets, "--include-source-only-agents"],
    { cwd: repoRoot, env, encoding: "utf8", timeout: 120000 },
  );
  assert.equal(retiredFlagResult.status, 0);
  assert.match(retiredFlagResult.stderr, /ignored --include-source-only-agents/);
  assert.equal(fs.existsSync(legacyLibrary), false);
  const backup = path.join(googleHome, "_olympus-preserved");
  const localEdit = fs.readdirSync(backup, { recursive: true }).find(name => name.endsWith("local.md"));
  assert.equal(fs.readFileSync(path.join(backup, localEdit), "utf8"), "user edit");
  assert.equal(fs.existsSync(agentsHome), false);
  for (const name of RUNTIME_SKILL_EXCLUSIONS.antigravity) {
    assert.equal(
      fs.existsSync(path.join(skillsHome, name)),
      false,
      `Antigravity retained incompatible skill ${name}`,
    );
  }
  const unlink = spawnSync(process.execPath, [syncAntigravityAssets, "--unlink"], { cwd: repoRoot, env, encoding: "utf8" });
  assert.equal(unlink.status, 0, unlink.stderr);
  assert.equal(fs.existsSync(resources), false);
  assert.equal(fs.readFileSync(path.join(backup, localEdit), "utf8"), "user edit");
});

test("Antigravity sync migrates legacy Gemini layouts and preserves modified assets", () => {
  const googleHome = makeTempHome("ccc-antigravity-legacy-sync-");
  const legacySkills = path.join(googleHome, "skills");
  fs.mkdirSync(legacySkills, { recursive: true });
  fs.cpSync(
    path.join(repoRoot, "skills", "design-plan"),
    path.join(legacySkills, "design-plan"),
    { recursive: true },
  );
  fs.cpSync(
    path.join(repoRoot, "skills", "pdf"),
    path.join(legacySkills, "pdf"),
    { recursive: true },
  );
  fs.appendFileSync(
    path.join(legacySkills, "pdf", "SKILL.md"),
    "\nuser legacy customization\n",
    "utf8",
  );
  fs.writeFileSync(
    path.join(googleHome, ".gemini-sync-manifest.json"),
    JSON.stringify({
      managedSkills: ["design-plan", "pdf"],
      managedAgents: [],
      managedHooks: [],
      managedSupportDirectories: [],
      managedAssetHashes: { skills: {}, agents: {}, hooks: {}, supportDirectories: {} },
    }),
    "utf8",
  );
  fs.writeFileSync(
    path.join(googleHome, "SKILLS-CATALOG.md"),
    "# Legacy\n\n설치 과정에서 자동 생성\n",
    "utf8",
  );

  const result = spawnSync(process.execPath, [syncAntigravityAssets], {
    cwd: repoRoot,
    env: { ...process.env, ANTIGRAVITY_HOME: googleHome },
    encoding: "utf8",
    timeout: 120000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(path.join(googleHome, ".gemini-sync-manifest.json")), false);
  assert.equal(fs.existsSync(path.join(legacySkills, "design-plan")), false);
  assert.equal(fs.existsSync(path.join(legacySkills, "pdf")), false);
  assert.equal(
    fs.existsSync(
      path.join(googleHome, "antigravity-cli", "skills", "design-plan", "SKILL.md"),
    ),
    true,
  );
  assert.ok(
    findFileWithContent(
      path.join(googleHome, "_olympus-preserved"),
      fs.readFileSync(path.join(repoRoot, "skills", "pdf", "SKILL.md"), "utf8")
        + "\nuser legacy customization\n",
      "legacy-gemini-skills",
    ),
    "modified legacy Gemini skill was not preserved",
  );
});

test("stale Olympus assets are moved to backup while local-only assets remain", () => {
  const tempHome = makeTempHome("ccc-prune-test-");
  fs.mkdirSync(path.join(tempHome, "agents"), { recursive: true });
  fs.mkdirSync(path.join(tempHome, "skills", "pmworker"), { recursive: true });
  fs.mkdirSync(path.join(tempHome, "skills", "deploy-server"), { recursive: true });
  fs.mkdirSync(path.join(tempHome, "skills", "nano-banana"), { recursive: true });

  fs.writeFileSync(path.join(tempHome, "agents", "code-review-checklist.md"), "stale");
  fs.writeFileSync(path.join(tempHome, "agents", "custom-agent.md"), "custom");
  fs.writeFileSync(path.join(tempHome, "skills", "pmworker", "SKILL.md"), "stale");
  fs.writeFileSync(path.join(tempHome, "skills", "deploy-server", "SKILL.md"), "keep");
  fs.writeFileSync(path.join(tempHome, "skills", "nano-banana", "SKILL.md"), "stale");

  const result = pruneStaleAssets(tempHome, {
    now: new Date(2026, 3, 27, 10, 11, 12),
  });

  assert.equal(result.moved.length, 4);
  // 저장소에서 지운 뒤 설치본에만 남은 스킬(v4.3.4)도 같은 백업 위치로 옮긴다
  assert.equal(fs.existsSync(path.join(tempHome, "skills", "nano-banana")), false);
  assert.equal(
    fs.existsSync(path.join(tempHome, "_pruned-stale-olympus", "20260427-101112", "skills", "nano-banana", "SKILL.md")),
    true,
  );
  assert.equal(fs.existsSync(path.join(tempHome, "agents", "code-review-checklist.md")), false);
  assert.equal(fs.existsSync(path.join(tempHome, "skills", "pmworker")), false);
  assert.equal(fs.existsSync(path.join(tempHome, "agents", "custom-agent.md")), true);
  assert.equal(fs.existsSync(path.join(tempHome, "skills", "deploy-server", "SKILL.md")), false);
  assert.equal(
    fs.existsSync(path.join(tempHome, "_pruned-stale-olympus", "20260427-101112", "agents", "code-review-checklist.md")),
    true,
  );
  assert.equal(
    fs.existsSync(path.join(tempHome, "_pruned-stale-olympus", "20260427-101112", "skills", "pmworker", "SKILL.md")),
    true,
  );
  assert.equal(
    fs.existsSync(path.join(tempHome, "_pruned-stale-olympus", "20260427-101112", "skills", "deploy-server", "SKILL.md")),
    true,
  );
});

test("prune cleans up what the removed custom-agent pipeline left behind", () => {
  const tempHome = makeTempHome("ccc-prune-legacy-agents-");
  const agentsDir = path.join(tempHome, "agents");
  fs.mkdirSync(path.join(agentsDir, "references"), { recursive: true });
  fs.writeFileSync(path.join(agentsDir, "chronos-worker.md"), "old opt-in copy");
  fs.writeFileSync(path.join(agentsDir, "references", "patterns.md"), "old support file");
  fs.writeFileSync(
    path.join(tempHome, "AGENTS-CATALOG.md"),
    "# 사용 가능한 글로벌 에이전트 카탈로그\n\n> 이 파일은 claude-agent-sync 설치 과정에서 자동 생성됩니다.\n",
  );
  fs.writeFileSync(path.join(tempHome, ".claude-agents-sync-manifest.json"), "{}");

  pruneStaleAssets(tempHome, { now: new Date(2026, 9, 10, 9, 8, 7) });

  const backup = path.join(tempHome, "_pruned-stale-olympus", "20261010-090807", "agents");
  assert.equal(fs.existsSync(path.join(backup, "chronos-worker.md")), true);
  assert.equal(fs.existsSync(path.join(backup, "references", "patterns.md")), true);
  assert.equal(fs.existsSync(agentsDir), false, "an emptied agents directory should be removed");
  assert.equal(fs.existsSync(path.join(tempHome, "AGENTS-CATALOG.md")), false);
  assert.equal(fs.existsSync(path.join(tempHome, ".claude-agents-sync-manifest.json")), false);

  // 생성기 머리말이 없는 같은 이름 파일과 사용자 에이전트는 사용자 것이므로 둔다.
  const userHome = makeTempHome("ccc-prune-user-catalog-");
  fs.mkdirSync(path.join(userHome, "agents"), { recursive: true });
  fs.writeFileSync(path.join(userHome, "agents", "my-own.md"), "mine");
  fs.writeFileSync(path.join(userHome, "AGENTS-CATALOG.md"), "# my notes\n");
  pruneStaleAssets(userHome);
  assert.equal(fs.readFileSync(path.join(userHome, "agents", "my-own.md"), "utf8"), "mine");
  assert.equal(fs.readFileSync(path.join(userHome, "AGENTS-CATALOG.md"), "utf8"), "# my notes\n");
});

test("generate-catalogs creates global catalogs and honors excluded skills", () => {
  const tempHome = makeTempHome("ccc-catalog-test-");
  const result = spawnSync(
    process.execPath,
    [
      generateCatalogs,
      tempHome,
      "--source",
      "test",
      "--exclude",
      "agent-team-codex",
      "--exclude",
      "deploymonitor",
    ],
    {
      cwd: repoRoot,
      encoding: "utf8",
      timeout: 30000,
    },
  );

  assert.equal(
    result.status,
    0,
    `generate-catalogs failed\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );

  const skillsCatalog = fs.readFileSync(path.join(tempHome, "SKILLS-CATALOG.md"), "utf8");

  assert.match(skillsCatalog, /auto-continue-loop/);
  assert.match(skillsCatalog, /\| auto-continue-loop \| active \|/);
  assert.match(skillsCatalog, /\| docx \| source-only \|/);
  const portableDocx = path.join(
    tempHome,
    ".olympus",
    "source-skills",
    "docx",
    "SKILL.md",
  );
  assert.equal(fs.existsSync(portableDocx), true);
  assert.match(
    skillsCatalog,
    new RegExp(
      portableDocx.replace(/\\/g, "/").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    ),
  );
  assert.doesNotMatch(
    skillsCatalog,
    new RegExp(
      path
        .join(repoRoot, "skills", "docx", "SKILL.md")
        .replace(/\\/g, "/")
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    ),
  );
  assert.doesNotMatch(skillsCatalog, /agent-team-codex/);
  assert.doesNotMatch(skillsCatalog, /deploymonitor/);
  assert.equal(fs.existsSync(path.join(tempHome, "AGENTS-CATALOG.md")), false);
});

test("four CLI instruction surfaces keep the native-first boundary aligned", () => {
  const templatePaths = {
    claude: path.join(repoRoot, "skills", "mnemo", "templates", "claude-md-rules.md"),
    codex: path.join(repoRoot, "skills", "codex-mnemo", "templates", "agents-md-rules.md"),
    antigravity: path.join(repoRoot, "skills", "antigravity-mnemo", "templates", "gemini-md-rules.md"),
    grok: path.join(repoRoot, "skills", "grok-mnemo", "templates", "grok-rules.md"),
  };
  const templates = Object.fromEntries(
    Object.entries(templatePaths).map(([name, filePath]) => [
      name,
      fs.readFileSync(filePath, "utf8"),
    ]),
  );

  const aliasRuntime = {
    claude: "claude",
    codex: "codex",
    antigravity: "antigravity",
  };
  for (const [templateName, runtime] of Object.entries(aliasRuntime)) {
    const aliasSection = templates[templateName]
      .split("**우선 고정 alias:**")[1]
      ?.split(/^## /m)[0] || "";
    const targets = Array.from(aliasSection.matchAll(/→ `([a-z0-9-]+)`/g), (match) => match[1]);
    {
      targets.push(...Array.from(
        templates[templateName].matchAll(/^\|[^\r\n]+\| `([a-z0-9-]+)` \|$/gm),
        (match) => match[1],
      ));
      assert.ok(targets.length > 0, `${templateName} alias declarations were not checked`);
    }
    const runtimeSkills = selectRuntimeSkills(
      DEFAULT_RUNTIME_SKILL_ALLOWLIST,
      RUNTIME_SKILL_EXCLUSIONS[runtime],
    ).skillNames;
    for (const target of targets) {
      assert.equal(
        runtimeSkills.includes(target),
        true,
        `${templateName} alias target ${target} is not active`,
      );
    }
  }
  const grokSkills = selectRuntimeSkills(
    DEFAULT_RUNTIME_SKILL_ALLOWLIST,
    RUNTIME_SKILL_EXCLUSIONS.grok,
  ).skillNames;
  assert.equal(grokSkills.includes("grok-mnemo"), true);
  assert.equal(grokSkills.includes("agent-team"), true);

  for (const name of ["claude", "codex", "antigravity"]) {
    assert.match(templates[name], /## (?:Native-First 구현 경계|코드 탐색과 구현)/);
    assert.match(templates[name], /임의 프로젝트 cwd에서 상대경로를 그대로 실행하지 않(?:는다|습니다)|모듈 경로는 실제 프로젝트 파일 → 현재 CLI 활성 스킬 루트 → 카탈로그의 정확한 원본 경로/);
    assert.doesNotMatch(templates[name], /web-preview-guide/);
  }
  assert.match(templates.grok, /카탈로그의 source-only 원본을 기준으로 절대경로/);
  // Grok deliberately inherits common policy from Claude and adds only its adapter.
  const effectiveTemplates = { ...templates, grok: templates.claude + "\n" + templates.grok };
  for (const template of Object.values(effectiveTemplates)) {
    assert.match(template, /사용자 정의 에이전트는 기본 등록(?: 0개|하지 않는다)/);
    assert.match(template, /source-only `\.md`는 런타임 능력으로 간주하지 않는다|source-only는 해당 작업에서 직접 읽으며 별도 등록된 스킬·에이전트로 간주하지 않는다/);
    assert.match(template, /읽기 전용 작업자에게 쓰기 작업을 주지 않는다|읽기 전용 탐색과 쓰기·실행 역할을 구분한다/);
    assert.match(template, /메인 컨텍스트가 공유 태스크 장부·활동 로그·완료 판정을 소유한다|공유 장부·순차 결정·결과 검증·완료 판정은 메인이 맡는다/);
    assert.match(template, /메인 컨텍스트에서 순차 실행한다|메인이 같은 책임을 순차 수행한다/);
    assert.doesNotMatch(template, /skills\/\*\/SKILL\.md`, `~\/\.[^/]+\/agents\/\*\.md/);
    assert.doesNotMatch(template, /특정 전문 분야.*에이전트 카탈로그/);
  }
  assert.match(templates.claude, /`Explore`.*`general-purpose`/);
  assert.match(templates.codex, /`explorer`.*`worker`/);
  assert.match(templates.antigravity, /Antigravity.*`research`/);
  assert.match(templates.grok, /`explore`.*`general-purpose`/);
  assert.match(
    templates.antigravity,
    /PreToolUse[\s\S]*PostToolUse[\s\S]*PreInvocation[\s\S]*PostInvocation[\s\S]*Stop/,
  );
  assert.match(templates.antigravity, /구 Gemini CLI의 `BeforeTool`/);
  assert.match(templates.grok, /글로벌 `~\/.claude\/CLAUDE\.md`를 rules 호환으로 이미 로드/);
  for (const template of Object.values(effectiveTemplates)) {
    assert.match(template, /현재 요청을 작성한 언어/);
    assert.match(template, /codemap\/index\.md/);
    assert.match(template, /태그가 없거나 부족하면 본문으로 검색을 확장/);
    assert.match(template, /읽기 전용 요청에서는 파일을 복구·갱신하지 않/);
    assert.doesNotMatch(template, /JSONL 직접 읽기 절대 금지|jsonl fallback 금지/);
  }
});

test("Mnemo rule reinstall replaces managed content once and preserves user settings", () => {
  const home = makeTempHome("ccc-mnemo-rules-reinstall-");
  const env = isolatedHomeEnv(home, {
    CODEX_HOME: path.join(home, ".codex"),
    ANTIGRAVITY_HOME: path.join(home, ".gemini"),
    GROK_HOME: path.join(home, ".grok"),
  });
  const cases = [
    ["mnemo", ".claude/CLAUDE.md", "claude-md-rules.md", "MNEMO"],
    ["codex-mnemo", ".codex/AGENTS.md", "agents-md-rules.md", "CODEX-MNEMO"],
    ["antigravity-mnemo", ".gemini/GEMINI.md", "gemini-md-rules.md", "ANTIGRAVITY-MNEMO"],
    ["grok-mnemo", ".grok/rules/grok-mnemo.md", "grok-rules.md", null],
  ];
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true });
  fs.writeFileSync(path.join(home, ".claude/settings.json"), JSON.stringify({
    autoMemoryEnabled: false, userPreference: "keep",
  }));
  for (const [skill, relativeDest, templateName, marker] of cases) {
    const dest = path.join(home, relativeDest);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const start = `<!-- ${marker}:START -->`;
    const end = `<!-- ${marker}:END -->`;
    fs.writeFileSync(dest, marker
      ? `personal-before\n${start}\nobsolete policy\n${end}\npersonal-after\n`
      : "obsolete policy\n");
    let installed;
    for (let attempt = 0; attempt < 2; attempt++) {
      const run = spawnSync(process.execPath, [path.join(repoRoot, "skills", skill, "install.js")], {
        cwd: repoRoot, env, encoding: "utf8", timeout: 30000,
      });
      assert.equal(run.status, 0, `${skill}: ${run.stdout}\n${run.stderr}`);
      const current = fs.readFileSync(dest, "utf8");
      const template = fs.readFileSync(path.join(repoRoot, "skills", skill, "templates", templateName), "utf8").trim();
      assert.ok(current.includes(template), `${skill} did not install the current template`);
      assert.doesNotMatch(current, /obsolete policy/);
      if (marker) {
        assert.equal(current.split(start).length - 1, 1);
        assert.equal(current.split(end).length - 1, 1);
        assert.match(current, /personal-before/);
        assert.match(current, /personal-after/);
      }
      if (attempt) assert.equal(current, installed, `${skill} reinstall is not idempotent`);
      installed = current;
    }
  }
  const settings = JSON.parse(fs.readFileSync(path.join(home, ".claude/settings.json"), "utf8"));
  assert.equal(settings.autoMemoryEnabled, false);
  assert.equal(settings.userPreference, "keep");
});

test("fake-home test environments pin the config dirs that outrank HOME", () => {
  // HOME·USERPROFILE만 바꾸면 TermSnap의 CLAUDE_CONFIG_DIR과 Devin의 APPDATA를 물려받아
  // 설치기가 사용자의 실제 설정에 쓴다(gotcha 120). 가짜 홈 환경은 도우미로만 만든다.
  const handBuilt = fs.readdirSync(__dirname)
    .filter((name) => name.endsWith(".test.js"))
    .filter((name) => /\bUSERPROFILE\s*[:=]/.test(fs.readFileSync(path.join(__dirname, name), "utf8")));
  assert.deepEqual(handBuilt, [], "build fake-home environments with isolatedHomeEnv() from isolated-home-env.js");

  const inherited = process.env.CLAUDE_CONFIG_DIR;
  const home = path.join(os.tmpdir(), "olympus-fake-home");
  let env;
  process.env.CLAUDE_CONFIG_DIR = path.join(os.tmpdir(), "real-claude-config");
  try { env = isolatedHomeEnv(home); }
  finally {
    if (inherited === undefined) delete process.env.CLAUDE_CONFIG_DIR;
    else process.env.CLAUDE_CONFIG_DIR = inherited;
  }
  assert.equal(env.CLAUDE_CONFIG_DIR, path.join(home, ".claude"));
  assert.equal(env.DEVIN_CONFIG_DIR, path.join(home, ".config", "devin"));
  assert.equal(env.OPENCODE_CONFIG_DIR, path.join(home, ".config", "opencode"));
});

test("project instruction files keep native role ownership aligned", () => {
  const agents = fs.readFileSync(path.join(repoRoot, "AGENTS.md"), "utf8");
  const antigravity = fs.readFileSync(path.join(repoRoot, "GEMINI.md"), "utf8");

  for (const text of [agents]) {
    assert.match(text, /`Explore`.*`explorer`.*`research`.*`explore`/);
    assert.match(text, /`general-purpose`.*`worker`.*Antigravity.*`general-purpose`/);
    assert.match(text, /공유 태스크 장부·활동 로그·완료 판정/);
    assert.match(text, /메인 컨텍스트에서 순차 실행/);
  }
  assert.match(antigravity, /사용자 정의 에이전트는 기본 등록 0개/);
  assert.match(antigravity, /Antigravity 내장 `research`/);
  assert.match(antigravity, /공유 태스크 장부·활동 로그·완료 판정/);
  assert.match(antigravity, /메인 컨텍스트에서 순차 실행/);
});

test("install surfaces disclose skill registry migration and recovery", () => {
  const migrationGuide = fs.readFileSync(
    path.join(repoRoot, "docs", "skill-registry-migration.md"),
    "utf8",
  );
  const readme = fs.readFileSync(path.join(repoRoot, "README.md"), "utf8");
  const readmeKo = fs.readFileSync(path.join(repoRoot, "README-ko.md"), "utf8");
  const setup = fs.readFileSync(path.join(repoRoot, "SETUP.md"), "utf8");
  const installBat = fs.readFileSync(path.join(repoRoot, "install.bat"), "utf8");
  const installSh = fs.readFileSync(path.join(repoRoot, "install.sh"), "utf8");

  assert.match(migrationGuide, /이름이 다른 외부·개인 스킬 \| 그대로 유지/);
  assert.match(migrationGuide, /_olympus-preserved/);
  assert.match(migrationGuide, /_pruned-stale-olympus/);
  assert.match(migrationGuide, /--include-source-only-skills/);
  assert.match(migrationGuide, /자동 `restore` 명령.*없습니다/);
  for (const doc of [readme, readmeKo, setup]) {
    assert.match(doc, /docs\/skill-registry-migration\.md/);
  }
  assert.match(readmeKo, /일반 업데이트에는 먼저 언인스톨할 필요가 없습니다/);
  assert.match(readmeKo, /인수 없이 실행하는 것이 기본 전체 설치입니다/);
  assert.match(readmeKo, /현재\s+Olympus 버전의 `SKILL\.md`/);
  assert.match(readmeKo, /과거 수정본을 복구하는 옵션은 아닙니다/);
  assert.match(readme, /normal update does not require an uninstall first/);
  assert.match(readme, /Running without arguments is the default full installation/);
  assert.match(readme, /current\s+Olympus `SKILL\.md`/);
  assert.match(readme, /does not restore an older modified copy/);
  for (const installer of [installBat, installSh]) {
    assert.match(installer, /Global rules and memory notice/);
    assert.match(installer, /Reinstall replaces managed rule blocks/);
    assert.match(installer, /tui\.notifications=false/);
    assert.match(installer, /docs[\\/]global-agent-rules\.md/);
    assert.match(installer, /Skill registry migration notice/);
    assert.match(installer, /_olympus-preserved/);
    assert.match(installer, /--include-source-only-skills/);
    assert.match(installer, /does not restore preserved backups automatically/);
  }
  assert.doesNotMatch(setup, /install(?:\.bat|\.sh) --(?:link|unlink)/);
});

test("localized README surfaces stay connected and disclose portable hosts", () => {
  const readmes = new Map(
    ["README.md", "README-ko.md", "README-ja.md", "README-zh-CN.md"].map(
      (name) => [name, fs.readFileSync(path.join(repoRoot, name), "utf8")],
    ),
  );

  for (const [name, contents] of readmes) {
    assert.match(contents, /docs\/global-agent-rules\.md/);
    assert.match(contents, /MNEMO_DISABLE=1/);
    assert.match(contents, /tui\.notifications=false/);
    for (const peer of readmes.keys()) {
      if (peer !== name) {
        assert.match(contents, new RegExp(peer.replaceAll(".", "\\.")), `${name} must link ${peer}`);
      }
    }
    assert.match(contents, /install-openclaw\.(?:bat|sh)/);
    assert.match(contents, /install-hermes\.(?:bat|sh)/);
    assert.match(contents, /skills-only/i);
    assert.match(contents, /Devin CLI/);
    assert.match(contents, /skills\/devin-mnemo\/SKILL\.md/);
    assert.match(contents, /docs\/skill-registry-migration\.md/);
  }

  assert.match(readmes.get("README-ja.md"), /通常の更新では、先にアンインストールする必要はありません/);
  assert.match(readmes.get("README-zh-CN.md"), /正常更新前\s*不需要先卸载/);
});

// 사용자 정의 에이전트는 배포하지 않는다. 설치 파이프라인이 없으므로 새 .md 프롬프트를
// 두면 아무 CLI에도 설치되지 않는다. 스킬 안 규칙 본문은 references/에 둔다.
// (skills/*/agents/openai.yaml은 Codex 스킬 화면 정보라 에이전트가 아니다.)
test("no custom agent prompts ship", () => {
  assert.equal(fs.existsSync(path.join(repoRoot, "agents")), false);
  const prompts = [];
  for (const entry of fs.readdirSync(path.join(repoRoot, "skills"), { withFileTypes: true })) {
    const dir = path.join(repoRoot, "skills", entry.name, "agents");
    if (!entry.isDirectory() || !fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (name.toLowerCase().endsWith(".md")) prompts.push(`${entry.name}/agents/${name}`);
    }
  }
  assert.deepEqual(prompts, []);
});

function antigravityMnemoHome() {
  const home = makeTempHome("ccc-antigravity-mnemo-");
  const googleHome = path.join(home, ".gemini");
  fs.mkdirSync(path.join(googleHome, "config"), { recursive: true });
  const env = isolatedHomeEnv(home, { ANTIGRAVITY_HOME: googleHome });
  const run = (...args) => spawnSync(process.execPath, [installAntigravityMnemo, ...args], {
    cwd: repoRoot, env, encoding: "utf8", timeout: 30000,
  });
  return {
    googleHome, run,
    settingsPath: path.join(googleHome, "settings.json"),
    hooksPath: path.join(googleHome, "config", "hooks.json"),
  };
}

for (const key of ["settingsPath", "hooksPath"]) {
  test(`Antigravity Mnemo validates ${key} before changing either configuration or managed files`, () => {
    const fixture = antigravityMnemoHome();
    const { googleHome, settingsPath, hooksPath, run } = fixture;
    const rules = path.join(googleHome, "GEMINI.md");
    const hook = path.join(googleHome, "config", "hooks", "olympus-save-turn.js");
    fs.writeFileSync(settingsPath, '{"preference":"keep"}');
    const installed = run();
    assert.equal(installed.status, 0, installed.stderr);
    fs.appendFileSync(rules, "\nuser rule\n");
    fs.appendFileSync(hook, "\n// user change\n");
    const paths = [settingsPath, hooksPath, rules, hook];
    const snapshot = () => paths.map(file => fs.statSync(file).isDirectory() ? "directory" : fs.readFileSync(file));
    const invalidInputs = [
      '{"private-key":"secret-value",', "[]", "null",
      Buffer.concat([Buffer.from('{"label":"'), Buffer.from([0xff]), Buffer.from('"}')]),
    ];
    if (key === "hooksPath") invalidInputs.push('{"olympus-antigravity-mnemo":{"Stop":{}}}');
    for (const invalid of invalidInputs) {
      fs.writeFileSync(fixture[key], invalid);
      const original = snapshot();
      for (const args of [[], ["--check"], ["--doctor"], ["--uninstall"]]) {
        const result = run(...args);
        assert.equal(result.status, 1, `${args} must reject invalid ${key}`);
        assert.ok(result.stderr.includes(fixture[key]), result.stderr);
        assert.doesNotMatch(result.stderr, /private-key|secret-value/);
        assert.deepEqual(snapshot(), original, `${args} changed files after a read failure`);
      }
    }
    fs.unlinkSync(fixture[key]);
    fs.mkdirSync(fixture[key]);
    const original = snapshot();
    for (const args of [[], ["--uninstall"]]) {
      const result = run(...args);
      assert.equal(result.status, 1);
      assert.ok(result.stderr.includes(fixture[key]), result.stderr);
      assert.deepEqual(snapshot(), original);
    }
  });
}

test("Antigravity Mnemo preserves user settings and unrelated hooks across install, check and removal", () => {
  const { googleHome, settingsPath, hooksPath, run } = antigravityMnemoHome();
  const personalScript = path.join(googleHome, "hooks", "save-turn.ps1");
  fs.mkdirSync(path.dirname(personalScript));
  fs.writeFileSync(personalScript, "personal script");
  const otherCommand = { command: 'bash "/custom/gemini-mnemo/save-turn.sh"' };
  const original = {
    enableAgents: true, experimental: { enableAgents: false },
    hooks: { BeforeAgent: [], AfterAgent: [{ hooks: [otherCommand] }, { hooks: [] }] },
  };
  const settings = "\uFEFF" + JSON.stringify(original);
  fs.writeFileSync(settingsPath, settings);
  const id = "olympus-antigravity-mnemo";
  const personalHooks = {
    other: { Stop: [otherCommand] },
    [id]: { Stop: [{ command: "node /custom/olympus-save-turn.js" }], PreToolUse: [otherCommand] },
  };
  fs.writeFileSync(hooksPath, "\uFEFF" + JSON.stringify(personalHooks));
  for (const args of [[], [], ["--check"], ["--doctor"], ["--uninstall"]]) {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(fs.readFileSync(settingsPath, "utf8"), settings);
    assert.equal(fs.readFileSync(personalScript, "utf8"), "personal script");
    const config = JSON.parse(fs.readFileSync(hooksPath, "utf8"));
    if (!args.includes("--uninstall")) {
      const stop = config[id].Stop;
      assert.equal(stop.length, 2);
      config[id].Stop = stop.filter(hook => hook.command === personalHooks[id].Stop[0].command);
    }
    assert.deepEqual(config, personalHooks);
  }
});

test("Antigravity Mnemo migrates only generated AfterAgent commands and keeps explicit false", () => {
  const { googleHome, settingsPath, run } = antigravityMnemoHome();
  const script = path.join(googleHome, "hooks", "save-turn.ps1");
  fs.mkdirSync(path.dirname(script));
  fs.writeFileSync(script, "still in use");
  const legacy = { command: `powershell -NoProfile -ExecutionPolicy Bypass -File "${script}"` };
  const custom = { command: legacy.command + " -Custom" };
  const settings = {
    enableAgents: false, experimental: { enableAgents: true },
    hooks: { BeforeAgent: [{ hooks: [legacy] }], AfterAgent: [{ matcher: "mine", hooks: [legacy, custom] }] },
  };
  fs.writeFileSync(settingsPath, "\uFEFF" + JSON.stringify(settings));
  const result = run("--uninstall");
  assert.equal(result.status, 0, result.stderr);
  settings.hooks.AfterAgent[0].hooks = [custom];
  assert.deepEqual(JSON.parse(fs.readFileSync(settingsPath, "utf8")), settings);
  assert.equal(fs.readFileSync(script, "utf8"), "still in use");
});

test("Antigravity Mnemo check rejects a namesake or duplicate in place of one managed Stop hook", () => {
  const { hooksPath, run } = antigravityMnemoHome();
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  const config = JSON.parse(fs.readFileSync(hooksPath, "utf8"));
  const group = config["olympus-antigravity-mnemo"];
  const [managed] = group.Stop;
  for (const stop of [[{ command: "node /personal/olympus-save-turn.js" }], [managed, managed]]) {
    group.Stop = stop;
    const original = JSON.stringify(config);
    fs.writeFileSync(hooksPath, original);
    const check = run("--check");
    assert.equal(check.status, 1);
    assert.match(check.stderr, /Stop hook/);
    assert.equal(fs.readFileSync(hooksPath, "utf8"), original);
  }
});

test("Antigravity Mnemo migrates legacy Gemini entries without deleting user rules", () => {
  const { googleHome, run } = antigravityMnemoHome();
  fs.writeFileSync(
    path.join(googleHome, "AGENTS.md"),
    [
      "# AGENTS.md",
      "",
      "user-owned rule",
      "",
      "<!-- GEMINI-MNEMO:START -->",
      "old rules",
      "<!-- GEMINI-MNEMO:END -->",
      "",
    ].join("\n"),
    "utf8",
  );
  fs.writeFileSync(
    path.join(googleHome, "GEMINI.md"),
    [
      "# User Antigravity Rules",
      "keep this rule",
      "",
    ].join("\n"),
    "utf8",
  );
  fs.writeFileSync(
    path.join(googleHome, "settings.json"),
    JSON.stringify({
      enableAgents: true,
      experimental: { worktrees: false },
      hooks: {
        AfterAgent: [{
          hooks: [
            { command: `bash "${path.join(googleHome, "hooks", "save-turn.sh")}"` },
            { command: "bash /custom/hooks/save-turn.sh" },
          ],
        }],
      },
    }, null, 2),
    "utf8",
  );
  fs.mkdirSync(path.join(googleHome, "hooks"), { recursive: true });
  fs.writeFileSync(
    path.join(googleHome, "hooks", "save-turn.sh"),
    "user-modified legacy hook",
    "utf8",
  );

  const result = run();
  assert.equal(
    result.status,
    0,
    `Antigravity Mnemo migration failed\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );

  const agentsText = fs.readFileSync(path.join(googleHome, "AGENTS.md"), "utf8");
  assert.match(agentsText, /user-owned rule/);
  assert.doesNotMatch(agentsText, /GEMINI-MNEMO|old rules/);
  const rulesText = fs.readFileSync(path.join(googleHome, "GEMINI.md"), "utf8");
  assert.match(rulesText, /keep this rule/);
  assert.match(rulesText, /ANTIGRAVITY-MNEMO:START/);
  assert.match(rulesText, /Antigravity의 `research`/);

  const settings = JSON.parse(fs.readFileSync(path.join(googleHome, "settings.json"), "utf8"));
  assert.equal(Object.prototype.hasOwnProperty.call(settings, "enableAgents"), false);
  assert.deepEqual(settings.experimental, { worktrees: false });
  assert.deepEqual(settings.hooks.AfterAgent[0].hooks, [
    { command: "bash /custom/hooks/save-turn.sh" },
  ]);
  const hooksConfig = JSON.parse(
    fs.readFileSync(path.join(googleHome, "config", "hooks.json"), "utf8"),
  );
  assert.match(
    hooksConfig["olympus-antigravity-mnemo"].Stop[0].command,
    /olympus-save-turn\.js/,
  );
  assert.equal(
    fs.existsSync(path.join(googleHome, "config", "hooks", "olympus-save-turn.js")),
    true,
  );
  assert.ok(
    findFileWithContent(
      path.join(googleHome, "_olympus-preserved"),
      "user-modified legacy hook",
      "legacy-gemini-mnemo",
    ),
    "modified legacy hook was not preserved",
  );

  const check = run("--check");
  assert.equal(check.status, 0, check.stderr);

  const uninstall = run("--uninstall");
  assert.equal(uninstall.status, 0, uninstall.stderr);
  const remainingRules = fs.readFileSync(path.join(googleHome, "GEMINI.md"), "utf8");
  assert.match(remainingRules, /keep this rule/);
  assert.doesNotMatch(remainingRules, /ANTIGRAVITY-MNEMO/);
});
