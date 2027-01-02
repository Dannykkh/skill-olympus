const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { generateSkillsCatalog, syncSkillSourceLibrary } = require("../skill-catalog");
const { olympusHash } = require("./olympus-hash");

const repoRoot = path.resolve(__dirname, "..", "..");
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

function writeFixtureFile(root, relativePath, content) {
  const target = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, "utf8");
  return target;
}

function copySyncFixtureScripts(fixtureRoot) {
  const scriptNames = [
    "prune-stale-assets.js",
    "skill-catalog.js",
    "skill-install-policy.js",
    "codex-skill-dedup.js",
    "sync-claude-skills.js",
    "sync-codex-assets.js",
    "sync-antigravity-assets.js",
  ];
  const fixtureScripts = path.join(fixtureRoot, "scripts");
  fs.mkdirSync(fixtureScripts, { recursive: true });
  for (const name of scriptNames) {
    fs.copyFileSync(
      path.join(repoRoot, "scripts", name),
      path.join(fixtureScripts, name),
    );
  }
}

function writeManagedFixtureVersion(fixtureRoot, version) {
  writeFixtureFile(
    fixtureRoot,
    path.join("skills", "design-plan", "SKILL.md"),
    `---\nname: design-plan\ndescription: Managed fixture\n---\n${version}\n`,
  );
  writeFixtureFile(
    fixtureRoot,
    path.join("hooks", "fixture-hook.js"),
    `// hook-${version}\n`,
  );
  writeFixtureFile(
    fixtureRoot,
    path.join("hooks", "antigravity-hook.js"),
    `// antigravity-hook-${version}\n`,
  );
  writeFixtureFile(
    fixtureRoot,
    path.join("skills", "codex-mnemo", "hooks", "fixture-notify.js"),
    `// notify-${version}\n`,
  );
  const removedSkillFile = path.join(
    fixtureRoot,
    "skills",
    "design-plan",
    "removed-after-v1.txt",
  );
  if (version === "v1") {
    fs.writeFileSync(removedSkillFile, "managed-v1-only", "utf8");
  } else {
    fs.rmSync(removedSkillFile, { force: true });
  }
}

function readAllTextFiles(root) {
  if (!fs.existsSync(root)) return "";
  const chunks = [];
  const visit = (current) => {
    const stat = fs.statSync(current);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(current)) visit(path.join(current, name));
      return;
    }
    try {
      chunks.push(fs.readFileSync(current, "utf8"));
    } catch {
      // Binary recovery files are irrelevant to these text fixtures.
    }
  };
  visit(root);
  return chunks.join("\n");
}

test("dormant skill source replacement validates staging and preserves the previous library on failure", () => {
  const tempHome = makeTempHome("ccc-source-library-test-");
  const sourceRoot = path.join(tempHome, ".olympus", "source-skills");
  const previousSkill = path.join(sourceRoot, "previous", "SKILL.md");
  fs.mkdirSync(path.dirname(previousSkill), { recursive: true });
  fs.writeFileSync(previousSkill, "previous-library", "utf8");
  const missingSkill = path.join(tempHome, "missing", "SKILL.md");
  assert.throws(
    () => syncSkillSourceLibrary(tempHome, new Map([["broken", missingSkill]])),
    /Skill source not found/,
  );
  assert.equal(fs.readFileSync(previousSkill, "utf8"), "previous-library");

  const validSkill = path.join(tempHome, "input", "replacement", "SKILL.md");
  const nestedDependency = path.join(
    path.dirname(validSkill),
    "node_modules",
    "ignored",
    "package.json",
  );
  fs.mkdirSync(path.dirname(nestedDependency), { recursive: true });
  fs.writeFileSync(validSkill, "---\nname: replacement\n---\n", "utf8");
  fs.writeFileSync(nestedDependency, "{}", "utf8");
  const copied = syncSkillSourceLibrary(
    tempHome,
    new Map([
      ["replacement", validSkill],
    ]),
  );
  assert.equal(fs.existsSync(previousSkill), false);
  assert.equal(
    copied.get("replacement"),
    path.join(sourceRoot, "replacement", "SKILL.md"),
  );
  assert.equal(fs.existsSync(copied.get("replacement")), true);
  assert.equal(
    fs.existsSync(path.join(sourceRoot, "replacement", "node_modules")),
    false,
  );
  assert.deepEqual(
    fs
      .readdirSync(path.join(tempHome, ".olympus"))
      .filter((name) => name.startsWith(".source-skills.")),
    [],
  );
});

test("sync CLIs reject unknown options before changing runtime homes", () => {
  const cases = [
    {
      name: "claude",
      script: path.join(repoRoot, "scripts", "sync-claude-skills.js"),
      args: [makeTempHome("ccc-claude-args-test-"), "--unknown-policy-flag"],
      env: process.env,
      manifest: null,
    },
    {
      name: "codex",
      script: path.join(repoRoot, "scripts", "sync-codex-assets.js"),
      args: ["--unknown-policy-flag"],
      env: {
        ...process.env,
        CODEX_HOME: makeTempHome("ccc-codex-args-test-"),
      },
      manifest: ".codex-sync-manifest.json",
    },
    {
      name: "antigravity",
      script: path.join(repoRoot, "scripts", "sync-antigravity-assets.js"),
      args: ["--unknown-policy-flag"],
      env: {
        ...process.env,
        ANTIGRAVITY_HOME: makeTempHome("ccc-antigravity-args-test-"),
      },
      manifest: path.join("antigravity-cli", ".olympus-sync-manifest.json"),
    },
  ];

  for (const entry of cases) {
    const result = spawnSync(process.execPath, [entry.script, ...entry.args], {
      cwd: repoRoot,
      env: entry.env,
      encoding: "utf8",
      timeout: 30000,
    });
    assert.notEqual(result.status, 0, `${entry.name} accepted an unknown option`);
    assert.match(result.stderr, /unknown option/);
    if (entry.manifest) {
      const home = entry.name === "codex"
        ? entry.env.CODEX_HOME
        : entry.env.ANTIGRAVITY_HOME;
      assert.equal(fs.existsSync(path.join(home, entry.manifest)), false);
    }
  }
});

test("managed asset hashes distinguish safe upgrades from user modifications", () => {
  const fixtureRoot = makeTempHome("ccc-managed-hash-fixture-");
  copySyncFixtureScripts(fixtureRoot);

  const cases = [
    {
      name: "claude-skills",
      script: "sync-claude-skills.js",
      manifest: ".claude-skills-sync-manifest.json",
      args: (home) => [home],
      env: () => ({ ...process.env }),
      hashGroups: ["skills"],
      targets: (home) => [path.join(home, "skills", "design-plan", "SKILL.md")],
      removedTargets: (home) => [
        path.join(home, "skills", "design-plan", "removed-after-v1.txt"),
      ],
    },
    {
      name: "codex",
      script: "sync-codex-assets.js",
      manifest: ".codex-sync-manifest.json",
      args: () => [],
      env: (home) => ({ ...process.env, CODEX_HOME: home }),
      hashGroups: ["skills", "hooks", "codexNotifyHooks"],
      targets: (home) => [
        path.join(home, "skills", "design-plan", "SKILL.md"),
        path.join(home, "hooks", "fixture-hook.js"),
        path.join(home, "hooks", "fixture-notify.js"),
      ],
      removedTargets: (home) => [
        path.join(home, "skills", "design-plan", "removed-after-v1.txt"),
      ],
    },
    {
      name: "antigravity",
      script: "sync-antigravity-assets.js",
      manifest: path.join("antigravity-cli", ".olympus-sync-manifest.json"),
      args: () => [],
      env: (home) => ({ ...process.env, ANTIGRAVITY_HOME: home }),
      hashGroups: ["skills", "hooks"],
      targets: (home) => [
        path.join(home, "antigravity-cli", "skills", "design-plan", "SKILL.md"),
        path.join(home, "config", "hooks", "antigravity-hook.js"),
      ],
      removedTargets: (home) => [
        path.join(home, "antigravity-cli", "skills", "design-plan", "removed-after-v1.txt"),
      ],
    },
  ];

  for (const entry of cases) {
    writeManagedFixtureVersion(fixtureRoot, "v1");
    const home = makeTempHome(`ccc-${entry.name}-managed-hash-`);
    const script = path.join(fixtureRoot, "scripts", entry.script);
    const runSync = () => {
      const result = spawnSync(process.execPath, [script, ...entry.args(home)], {
        cwd: fixtureRoot,
        env: entry.env(home),
        encoding: "utf8",
        timeout: 30000,
      });
      assert.equal(
        result.status,
        0,
        `${entry.name} sync failed\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
      );
    };

    runSync();
    const manifestPath = path.join(home, entry.manifest);
    const firstManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    for (const group of entry.hashGroups) {
      const hashes = firstManifest.managedAssetHashes[group];
      assert.equal(
        Object.values(hashes).every(
          (value) => typeof value === "string" && value.length === 64,
        ),
        true,
        `${entry.name} did not record ${group} hashes`,
      );
      assert.ok(
        Object.keys(hashes).length > 0,
        `${entry.name} recorded an empty ${group} hash map`,
      );
    }

    const unrelatedSkill = writeFixtureFile(
      path.join(home, "skills", "local-only"),
      "SKILL.md",
      "local-only-skill",
    );
    const unrelatedAgent = writeFixtureFile(
      path.join(home, "agents"),
      "local-only.md",
      "local-only-agent",
    );

    // 설치된 Python 스크립트를 실행하면 캐시가 생긴다. 이것을 수정으로 보면 설치할 때마다 백업이 쌓인다.
    const installedSkill = path.dirname(entry.targets(home)[0]);
    const pythonCache = path.join("__pycache__", "tool.cpython-312.pyc");
    writeFixtureFile(installedSkill, pythonCache, "first run");
    writeManagedFixtureVersion(fixtureRoot, "v2");
    runSync();
    for (const target of entry.targets(home)) {
      assert.match(fs.readFileSync(target, "utf8"), /v2/);
    }
    for (const target of entry.removedTargets(home)) {
      assert.equal(
        fs.existsSync(target),
        false,
        `${entry.name} retained a file removed from the managed v2 source`,
      );
    }
    assert.equal(
      fs.existsSync(path.join(home, "_olympus-preserved")),
      false,
      `${entry.name} backed up an unmodified Olympus v1 during the v2 upgrade`,
    );

    // 8.5.0까지의 설치기는 저장소에서 함께 복사한 캐시까지 넣어 해시를 기록했다.
    writeFixtureFile(installedSkill, pythonCache, "copied from the checkout");
    const olderManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    olderManifest.managedAssetHashes.skills["design-plan"] = olympusHash(installedSkill);
    fs.writeFileSync(manifestPath, JSON.stringify(olderManifest), "utf8");
    writeManagedFixtureVersion(fixtureRoot, "v2.1");
    runSync();
    assert.match(fs.readFileSync(entry.targets(home)[0], "utf8"), /v2\.1/);
    assert.equal(
      fs.existsSync(path.join(home, "_olympus-preserved")),
      false,
      `${entry.name} backed up an unmodified copy whose recorded hash included Python caches`,
    );

    for (const target of entry.targets(home)) {
      fs.appendFileSync(target, "\nuser-change\n", "utf8");
    }
    writeManagedFixtureVersion(fixtureRoot, "v3");
    runSync();
    const preservedRoot = path.join(home, "_olympus-preserved");
    assert.match(
      readAllTextFiles(preservedRoot),
      /user-change/,
      `${entry.name} did not preserve a user-modified managed asset`,
    );
    for (const target of entry.targets(home)) {
      assert.match(fs.readFileSync(target, "utf8"), /v3/);
      assert.doesNotMatch(fs.readFileSync(target, "utf8"), /user-change/);
    }

    const legacyManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    delete legacyManifest.managedAssetHashes;
    fs.writeFileSync(
      manifestPath,
      JSON.stringify(legacyManifest, null, 2) + "\n",
      "utf8",
    );
    fs.appendFileSync(entry.targets(home)[0], "\nlegacy-user-change\n", "utf8");
    writeManagedFixtureVersion(fixtureRoot, "v4");
    runSync();
    assert.match(
      readAllTextFiles(preservedRoot),
      /legacy-user-change/,
      `${entry.name} trusted a legacy manifest without a hash`,
    );
    assert.equal(fs.readFileSync(unrelatedSkill, "utf8"), "local-only-skill");
    assert.equal(fs.readFileSync(unrelatedAgent, "utf8"), "local-only-agent");
  }
});

// 사용자 정의 에이전트는 더 이상 배포하지 않는다. 옛 설치가 기록해 둔 에이전트 사본은
// 해시가 그대로면 지우고, 사용자가 고쳤으면 보존 폴더로 옮기며, 기록에 없는 파일은 건드리지 않는다.
test("syncs remove legacy agent copies an old manifest recorded and preserve modified ones", () => {
  const fixtureRoot = makeTempHome("ccc-legacy-agent-fixture-");
  copySyncFixtureScripts(fixtureRoot);
  writeManagedFixtureVersion(fixtureRoot, "v1");

  const cases = [
    {
      name: "codex",
      script: "sync-codex-assets.js",
      env: (home) => ({ ...process.env, CODEX_HOME: home }),
      agentsDir: (home) => path.join(home, "agents"),
      manifest: (home) => path.join(home, ".codex-sync-manifest.json"),
      preserved: (home) => path.join(home, "_olympus-preserved"),
    },
    {
      name: "antigravity",
      script: "sync-antigravity-assets.js",
      env: (home) => ({ ...process.env, ANTIGRAVITY_HOME: home }),
      agentsDir: (home) => path.join(home, "config", "agents"),
      manifest: (home) => path.join(home, "antigravity-cli", ".olympus-sync-manifest.json"),
      preserved: (home) => path.join(home, "_olympus-preserved"),
    },
  ];

  for (const entry of cases) {
    const home = makeTempHome(`ccc-${entry.name}-legacy-agent-`);
    const agentsDir = entry.agentsDir(home);
    const exact = writeFixtureFile(agentsDir, "old-agent.md", "# old agent\n");
    const modified = writeFixtureFile(agentsDir, "edited-agent.md", "# edited agent\n");
    writeFixtureFile(path.join(agentsDir, "references"), "patterns.md", "support\n");
    const userOwned = writeFixtureFile(agentsDir, "my-own.md", "# mine\n");
    const manifest = {
      mode: "copy",
      managedAgents: ["old-agent.md", "edited-agent.md"],
      managedSupportDirectories: ["references"],
      managedAssetHashes: {
        agents: {
          "old-agent.md": olympusHash(exact),
          "edited-agent.md": olympusHash(modified),
        },
        supportDirectories: { references: olympusHash(path.join(agentsDir, "references")) },
      },
    };
    writeFixtureFile(path.dirname(entry.manifest(home)), path.basename(entry.manifest(home)), JSON.stringify(manifest));
    fs.appendFileSync(modified, "user-change\n", "utf8");

    const result = spawnSync(process.execPath, [path.join(fixtureRoot, "scripts", entry.script)], {
      cwd: fixtureRoot,
      env: entry.env(home),
      encoding: "utf8",
      timeout: 30000,
    });
    assert.equal(result.status, 0, `${entry.name} sync failed\n${result.stdout}\n${result.stderr}`);

    assert.equal(fs.existsSync(exact), false, `${entry.name} kept an unchanged legacy agent copy`);
    assert.equal(fs.existsSync(path.join(agentsDir, "references")), false, `${entry.name} kept the legacy references directory`);
    assert.equal(fs.existsSync(modified), false, `${entry.name} left the modified copy in the agents directory`);
    assert.match(readAllTextFiles(entry.preserved(home)), /user-change/, `${entry.name} did not preserve the modified copy`);
    assert.equal(fs.readFileSync(userOwned, "utf8"), "# mine\n", `${entry.name} touched an unrecorded user agent`);

    const rewritten = JSON.parse(fs.readFileSync(entry.manifest(home), "utf8"));
    assert.equal("managedAgents" in rewritten, false, `${entry.name} still records managed agents`);
  }
});

test("catalog keeps late aliases in a single cell without copying metadata or body examples", () => {
  const root = makeTempHome("ccc-catalog-alias-");
  const long = "기능 설명 ".repeat(30);
  const block = Array.from({ length: 12 }, (_, i) => "  line " + i);
  const skills = new Map([
    ["inline", writeFixtureFile(root, "inline/SKILL.md",
      `---\nname: inline\ndescription: "${long}| /translate"\n---\n`)],
    ["block", writeFixtureFile(root, "block/SKILL.md", [
      "\uFEFF---", "name: block", "description: >-", ...block, "", "  /adr",
      "metadata:", "  license: skip-me", "---", "description: /wrong",
    ].join("\r\n"))],
    ["fallback", writeFixtureFile(root, "fallback/SKILL.md",
      "---\nname: fallback\n---\n# Fallback\ndescription: /wrong\n")],
  ]);
  const catalog = generateSkillsCatalog(skills, "test", { activeSkillNames: ["inline"] });
  const rows = catalog.split("\n").filter(line => /^\| (inline|block|fallback) /.test(line));
  assert.equal(rows.length, 3);
  for (const row of rows) assert.equal(row.split("|").length, 6);
  assert.match(catalog, /inline \| active \| .*／ \/translate \|/);
  assert.match(catalog, /block \| source-only \| line 0 .*line 11 \/adr \|/);
  assert.match(catalog, /fallback \| source-only \| Fallback \|/);
  assert.doesNotMatch(catalog, /skip-me|\/wrong/);
});

test("catalog generation publishes a portable dormant library and sync manifests follow catalog work", () => {
  const tempHome = makeTempHome("ccc-portable-catalog-test-");
  const generateCatalogs = path.join(repoRoot, "scripts", "generate-catalogs.js");
  const result = spawnSync(
    process.execPath,
    [generateCatalogs, tempHome, "--source", "portable-test", "--exclude", "agent-team-codex"],
    {
      cwd: repoRoot,
      encoding: "utf8",
      timeout: 120000,
    },
  );
  assert.equal(
    result.status,
    0,
    `catalog generation failed\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
  );

  const dormantDocx = path.join(
    tempHome,
    ".olympus",
    "source-skills",
    "docx",
    "SKILL.md",
  );
  const catalog = fs.readFileSync(path.join(tempHome, "SKILLS-CATALOG.md"), "utf8");
  const dormantDisplayPath = dormantDocx.replace(/\\/g, "/");
  assert.equal(fs.existsSync(dormantDocx), true);
  assert.match(catalog, new RegExp(dormantDisplayPath.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.equal(catalog.includes(repoRoot.replace(/\\/g, "/")), false);

  for (const scriptName of [
    "sync-claude-skills.js",
    "sync-codex-assets.js",
    "sync-antigravity-assets.js",
  ]) {
    const source = fs.readFileSync(path.join(repoRoot, "scripts", scriptName), "utf8");
    const libraryIndex = source.lastIndexOf("syncSkillSourceLibrary(");
    const catalogIndex = source.lastIndexOf("writeSkillsCatalog(");
    const manifestWriteMatches = [
      ...source.matchAll(/fs\.writeFileSync\(\r?\n\s+manifestPath/g),
    ];
    const manifestIndex = Math.max(
      source.lastIndexOf("writeManifest("),
      manifestWriteMatches.at(-1)?.index ?? -1,
    );
    assert.ok(libraryIndex >= 0, `${scriptName} does not publish a dormant library`);
    assert.ok(catalogIndex > libraryIndex, `${scriptName} writes its catalog before the library`);
    assert.ok(manifestIndex > catalogIndex, `${scriptName} commits its manifest before catalog success`);
  }
});

test("unlink removes exact untracked Olympus assets and preserves same-name user modifications", () => {
  const cases = [
    {
      name: "codex",
      script: path.join(repoRoot, "scripts", "sync-codex-assets.js"),
      home: makeTempHome("ccc-codex-unlink-test-"),
      args() {
        return ["--unlink"];
      },
      env(home) {
        return { ...process.env, CODEX_HOME: home };
      },
      exactSource: path.join(repoRoot, "skills", "docx"),
      exactTarget(home) {
        return path.join(home, "skills", "docx");
      },
      modifiedSource: path.join(repoRoot, "skills", "pdf"),
      modifiedTarget(home) {
        return path.join(home, "skills", "pdf");
      },
    },
    {
      name: "antigravity",
      script: path.join(repoRoot, "scripts", "sync-antigravity-assets.js"),
      home: makeTempHome("ccc-antigravity-unlink-test-"),
      args() {
        return ["--unlink"];
      },
      env(home) {
        return { ...process.env, ANTIGRAVITY_HOME: home };
      },
      exactSource: path.join(repoRoot, "skills", "docx"),
      exactTarget(home) {
        return path.join(home, "antigravity-cli", "skills", "docx");
      },
      modifiedSource: path.join(repoRoot, "skills", "pdf"),
      modifiedTarget(home) {
        return path.join(home, "antigravity-cli", "skills", "pdf");
      },
    },
  ];

  for (const entry of cases) {
    const exactTarget = entry.exactTarget(entry.home);
    const modifiedTarget = entry.modifiedTarget(entry.home);
    fs.mkdirSync(path.dirname(exactTarget), { recursive: true });
    fs.cpSync(entry.exactSource, exactTarget, { recursive: true, force: true });
    fs.cpSync(entry.modifiedSource, modifiedTarget, { recursive: true, force: true });
    const modifiedFile = fs.statSync(modifiedTarget).isDirectory()
      ? path.join(modifiedTarget, "SKILL.md")
      : modifiedTarget;
    fs.appendFileSync(modifiedFile, "\nuser-owned modification\n", "utf8");

    const result = spawnSync(
      process.execPath,
      [entry.script, ...entry.args(entry.home)],
      {
        cwd: repoRoot,
        env: entry.env(entry.home),
        encoding: "utf8",
        timeout: 120000,
      },
    );
    assert.equal(
      result.status,
      0,
      `${entry.name} unlink failed\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}`,
    );
    assert.equal(fs.existsSync(exactTarget), false, `${entry.name} retained an exact Olympus asset`);
    assert.equal(fs.existsSync(modifiedTarget), false, `${entry.name} left a modified collision active`);
    const preservationRoot = path.join(entry.home, "_olympus-preserved");
    const preserved = fs.existsSync(preservationRoot)
      ? fs.readdirSync(preservationRoot, { recursive: true }).map(String)
      : [];
    assert.equal(
      preserved.some((name) => name.includes(path.basename(modifiedTarget))),
      true,
      `${entry.name} did not preserve the modified collision`,
    );
  }
});

test("installers stop when a required policy sync fails", () => {
  const unixInstaller = fs.readFileSync(path.join(repoRoot, "install.sh"), "utf8");
  const windowsInstaller = fs.readFileSync(path.join(repoRoot, "install.bat"), "utf8");

  assert.doesNotMatch(
    unixInstaller,
    /sync-codex-assets\.js[^\n]*&&\s*CODEX_SYNC_RESULT=.*\|\|/,
  );
  assert.doesNotMatch(
    unixInstaller,
    /sync-antigravity-assets\.js[^\n]*&&\s*ANTIGRAVITY_SYNC_RESULT=.*\|\|/,
  );
  assert.match(unixInstaller, /필수 정책 동기화 실패[\s\S]{0,100}exit 1/);
  assert.match(windowsInstaller, /Required policy sync failed:[\s\S]{0,100}exit \/b 1/);
  assert.match(windowsInstaller, /Grok compatibility skill sync failed:[\s\S]{0,100}exit \/b 1/);
});

test("installers retire the removed orchestrator before recording the install", () => {
  for (const relativePath of ["install.sh", "install.bat"]) {
    const source = fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
    assert.match(source, /retire-orchestrator\.js[^\n]*\n[^\n]*install-state\.js"? finish/, relativePath);
    assert.doesNotMatch(source, /mcp add[^\n]*orchestrator|npm install/, relativePath);
  }
});

test("Antigravity installers manage MCP through the global config adapter", () => {
  for (const relativePath of ["install.sh", "install.bat"]) {
    const source = fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
    assert.match(
      source,
      /install-mcp-antigravity\.js/,
      `${relativePath} does not invoke the Antigravity MCP adapter`,
    );
    assert.doesNotMatch(source, /gemini\s+mcp/);
  }
});

test("Codex audit separates explicit native and legacy settings from runtime availability", () => {
  const codexHome = makeTempHome("ccc-codex-agent-settings-");
  const config = path.join(codexHome, "config.toml");
  function check(text, enabled, legacy, v2, saveTurn = "no") {
    fs.writeFileSync(config, text);
    const result = spawnSync(process.execPath, [path.join(repoRoot, "scripts", "audit-codex-compatibility.js")], {
      cwd: repoRoot,
      env: { ...process.env, CODEX_HOME: codexHome },
      encoding: "utf8",
      timeout: 30000,
    });
    assert.equal(result.status, 0, result.stderr);
    const rows = result.stdout.split(/\r?\n/);
    assert.ok(rows.includes("- agents.enabled: " + enabled));
    assert.ok(rows.includes("- features.multi_agent (legacy): " + legacy));
    assert.ok(rows.includes("- features.multi_agent_v2: " + v2));
    assert.ok(rows.includes("- notify uses save-turn hook: " + saveTurn));
    assert.doesNotMatch(result.stdout, /multi_agent enabled:|subagents and on-demand skills remain available|does not expose Claude|effective .*custom.agent/i);
    assert.equal(fs.existsSync(path.join(codexHome, "AGENTS.md")), false);
    assert.equal(fs.readFileSync(config, "utf8"), text);
  }
  check('# multi_agent = true\nnotes = """\n[agents]\nenabled = false\n"""\n[profiles.local.features]\nmulti_agent = true', "unset", "unset", "unset");
  check('[agents] # opt out\nenabled = false\n[features]\nmulti_agent = true\nmulti_agent_v2 = false\n', "false", "true", "false");
  const external = ["codex-computer-use.exe", "turn-ended", "--previous-notify"];
  const previous = JSON.stringify(["bash", "/fixture/save-turn.sh"]);
  check("notify = " + JSON.stringify([...external, previous], null, 2) + '\nagents.enabled = true\nfeatures."multi_agent" = false\n', "true", "false", "unset", "yes");
  check("notify = " + JSON.stringify([...external, "bad json"]), "unset", "unset", "unset", "unverified");
  check('agents = { enabled = false }\n', "unverified (inline table)", "unset", "unset");
});

test("Codex compatibility audit reads the selected CODEX_HOME manifest", () => {
  const codexHome = makeTempHome("ccc-codex-audit-home-");
  for (const name of ["argos", "internal"]) {
    writeFixtureFile(codexHome, path.join(".olympus", "source-skills", name, "SKILL.md"), "fixture");
  }
  fs.mkdirSync(path.join(codexHome, ".olympus", "source-skills", "empty"));
  fs.writeFileSync(
    path.join(codexHome, ".codex-sync-manifest.json"),
    JSON.stringify({
      managedSkills: ["argos", "code-reviewer"],
      managedAgents: [],
      managedHooks: ["save-turn.ps1"],
      managedCodexNotifyHooks: ["codex-hook-bridge.js"],
    }),
    "utf8",
  );
  const result = spawnSync(
    process.execPath,
    [path.join(repoRoot, "scripts", "audit-codex-compatibility.js")],
    {
      cwd: repoRoot,
      env: { ...process.env, CODEX_HOME: codexHome },
      encoding: "utf8",
      timeout: 30000,
    },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Managed sync skills: 2/);
  assert.match(result.stdout, /Mirrored skill sources outside the active manifest: 1/);
  assert.match(result.stdout, /Managed sync root hooks: 1/);
  assert.match(result.stdout, /Managed Codex notify hooks: 1/);
});
