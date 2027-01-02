const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { isolatedHomeEnv } = require("./isolated-home-env");
const { olympusHash } = require("./olympus-hash");
const {
  DEFAULT_COMMON_RUNTIME_SKILLS,
  RUNTIME_SKILL_ADDITIONS,
  RUNTIME_SKILL_EXCLUSIONS,
  selectRuntimeSkills,
} = require("../skill-install-policy");

const repoRoot = path.resolve(__dirname, "..", "..");
const syncScript = path.join(repoRoot, "scripts", "sync-portable-skills.js");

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
  return candidates.find(
    (candidate) =>
      candidate &&
      (path.isAbsolute(candidate) ? fs.existsSync(candidate) : true) &&
      spawnSync(candidate, ["--version"], { stdio: "ignore" }).status === 0,
  );
}

function shellPath(filePath) {
  const normalized = filePath.replaceAll("\\", "/");
  const drivePath = normalized.match(/^([A-Za-z]):\/(.*)$/);
  return drivePath ? `/${drivePath[1].toLowerCase()}/${drivePath[2]}` : normalized;
}

function writeExecutable(filePath, contents) {
  fs.writeFileSync(filePath, contents, "utf8");
  fs.chmodSync(filePath, 0o755);
}

function allPublicSkillNames() {
  return fs
    .readdirSync(path.join(repoRoot, "skills"), { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        entry.name !== "deploymonitor" &&
        fs.existsSync(path.join(repoRoot, "skills", entry.name, "SKILL.md")),
    )
    .map((entry) => entry.name)
    .sort();
}

function readAllText(root) {
  if (!fs.existsSync(root)) return "";
  const values = [];
  const stack = [root];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const candidate = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(candidate);
      else values.push(fs.readFileSync(candidate, "utf8"));
    }
  }
  return values.join("\n");
}

function runSync(runtime, home, ...args) {
  return spawnSync(
    process.execPath,
    [syncScript, runtime, "--home", home, ...args],
    { cwd: repoRoot, encoding: "utf8", timeout: 120000 },
  );
}

test("OpenClaw and Hermes expose only the 22 portable entry points by default", () => {
  const allSkills = allPublicSkillNames();
  for (const runtime of ["openclaw", "hermes"]) {
    const selection = selectRuntimeSkills(
      allSkills,
      RUNTIME_SKILL_EXCLUSIONS[runtime],
    );
    assert.deepEqual(RUNTIME_SKILL_ADDITIONS[runtime], []);
    assert.deepEqual(selection.skillNames, DEFAULT_COMMON_RUNTIME_SKILLS);
    assert.equal(selection.skillNames.length, 22);
    assert.equal(selection.runtimeExcludedNames.length, 6);
    assert.equal(selection.defaultDisabledNames.length, 77);
  }
});

for (const runtime of ["openclaw", "hermes"]) {
  test(`${runtime} skills-only sync installs, preserves conflicts, and unlinks safely`, () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), `olympus-${runtime}-test-`));
    const home = path.join(tempRoot, runtime);
    const localSkill = path.join(home, "skills", "local-only", "SKILL.md");
    const conflict = path.join(home, "skills", "design-plan", "SKILL.md");

    try {
      fs.mkdirSync(path.dirname(localSkill), { recursive: true });
      fs.writeFileSync(localSkill, "local-only", "utf8");
      fs.mkdirSync(path.dirname(conflict), { recursive: true });
      fs.writeFileSync(conflict, "user-design-plan", "utf8");

      const installed = runSync(runtime, home);
      assert.equal(installed.status, 0, `${installed.stdout}\n${installed.stderr}`);

      const manifestPath = path.join(home, ".olympus-skills-sync-manifest.json");
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      assert.equal(manifest.tier, "skills-only");
      assert.equal(manifest.runtime, runtime);
      assert.equal(manifest.managedSkills.length, 22);
      assert.equal(
        fs.existsSync(path.join(home, "skills", "zephermine", "SKILL.md")),
        true,
      );
      for (const adapter of RUNTIME_SKILL_EXCLUSIONS[runtime]) {
        assert.equal(fs.existsSync(path.join(home, "skills", adapter)), false);
      }
      assert.equal(fs.readFileSync(localSkill, "utf8"), "local-only");
      assert.match(
        readAllText(path.join(home, "_olympus-preserved")),
        /user-design-plan/,
      );

      const catalog = fs.readFileSync(path.join(home, "SKILLS-CATALOG.md"), "utf8");
      assert.match(catalog, /기본 활성 스킬: 22개/);
      assert.match(catalog, /^\| aegis \| active \|/m);
      assert.match(catalog, /^\| code-reviewer \| source-only \|/m);
      // 로컬 전용 deploymonitor는 git에 추적되지 않으므로 clean clone에서는 source-only가 77개다.
      const sourceOnlyCount = fs.existsSync(
        path.join(__dirname, "..", "..", "skills", "deploymonitor", "SKILL.md"),
      )
        ? 78
        : 77;
      assert.match(catalog, new RegExp(`source-only 스킬: ${sourceOnlyCount}개`));

      const managedSkill = path.join(home, "skills", "api-tester", "SKILL.md");
      fs.appendFileSync(managedSkill, "\nuser-managed-change\n", "utf8");
      // 실행 캐시만 생긴 스킬은 사용자가 고친 것이 아니므로 백업하지 않는다.
      for (const name of ["zephermine", "zeus"]) {
        const pythonCache = path.join(home, "skills", name, "__pycache__");
        fs.mkdirSync(pythonCache, { recursive: true });
        fs.writeFileSync(path.join(pythonCache, "tool.cpython-312.pyc"), "python-cache-only", "utf8");
      }
      // zeus는 캐시까지 넣어 해시를 기록하던 설치기가 깔아 둔 옛 버전으로 꾸민다.
      const olderSkill = path.join(home, "skills", "zeus");
      fs.appendFileSync(path.join(olderSkill, "SKILL.md"), "\nolder-version\n", "utf8");
      manifest.managedAssetHashes.skills.zeus = olympusHash(olderSkill);
      fs.writeFileSync(manifestPath, JSON.stringify(manifest), "utf8");
      const removed = runSync(runtime, home, "--unlink");
      assert.equal(removed.status, 0, `${removed.stdout}\n${removed.stderr}`);
      assert.equal(fs.existsSync(manifestPath), false);
      assert.equal(fs.existsSync(path.join(home, "SKILLS-CATALOG.md")), false);
      assert.equal(fs.existsSync(path.join(home, ".olympus", "source-skills")), false);
      assert.equal(fs.readFileSync(localSkill, "utf8"), "local-only");
      assert.match(
        readAllText(path.join(home, "_olympus-preserved")),
        /user-managed-change/,
      );
      assert.equal(fs.existsSync(path.join(home, "skills", "zephermine")), false);
      assert.equal(fs.existsSync(olderSkill), false);
      assert.doesNotMatch(
        readAllText(path.join(home, "_olympus-preserved")),
        /python-cache-only/,
      );
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });
}

test("portable host wrappers stay thin", () => {
  for (const runtime of ["openclaw", "hermes"]) {
    const windowsWrapper = fs.readFileSync(
      path.join(repoRoot, `install-${runtime}.bat`),
      "utf8",
    );
    const shellWrapper = fs.readFileSync(
      path.join(repoRoot, `install-${runtime}.sh`),
      "utf8",
    );
    assert.match(windowsWrapper, new RegExp(`OLYMPUS_PORTABLE_RUNTIME=${runtime}`));
    assert.match(windowsWrapper, /install-portable-host\.bat/);
    assert.match(shellWrapper, new RegExp(`install-portable-host\\.sh" ${runtime}`));
  }

  for (const installerName of ["install.bat", "install.sh"]) {
    const installer = fs.readFileSync(path.join(repoRoot, installerName), "utf8");
    assert.match(installer, /sync-portable-skills\.js["']?\s+openclaw/);
    assert.match(installer, /sync-portable-skills\.js["']?\s+hermes/);
    assert.match(installer, /Plugins\/Hooks\/Mnemo\/MCP/);
  }
});

test("selector includes OpenCode in all default forms and deduplicates subsets", () => {
  const selector = path.join(repoRoot, "install-select.js");
  const all = "claude,codex,antigravity,grok,opencode";
  for (const [args, expected] of [
    [[], all],
    [["--all"], all],
    [["--llm", "all"], all],
    [["--llm", "OpenCode"], "opencode"],
    [["--llm", "opencode,claude", "opencode"], "opencode,claude"],
  ]) {
    const result = spawnSync(process.execPath, [selector, ...args], { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.split(/\r?\n/)[0], expected);
  }
});

test("selector accepts explicit skills-only hosts and rejects unknown targets", () => {
  const selector = path.join(repoRoot, "install-select.js");
  const explicit = spawnSync(
    process.execPath,
    [selector, "--llm", "openclaw,hermes"],
    { encoding: "utf8" },
  );
  assert.equal(explicit.status, 0, explicit.stderr);
  assert.equal(explicit.stdout.split(/\r?\n/)[0], "openclaw,hermes");

  const splitByBatchParsing = spawnSync(
    process.execPath,
    [selector, "--llm", "openclaw", "hermes"],
    { encoding: "utf8" },
  );
  assert.equal(splitByBatchParsing.status, 0, splitByBatchParsing.stderr);
  assert.equal(
    splitByBatchParsing.stdout.split(/\r?\n/)[0],
    "openclaw,hermes",
  );

  const invalid = spawnSync(
    process.execPath,
    [selector, "--llm", "unknown-host"],
    { encoding: "utf8" },
  );
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /Unsupported CLI target/);
});

test(
  "Windows host-specific wrappers install and uninstall only their selected home",
  { skip: process.platform === "win32" ? false : "Windows-only wrapper" },
  () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "olympus-wrapper-test-"));
    try {
      for (const runtime of ["openclaw", "hermes"]) {
        const home = path.join(tempRoot, runtime);
        const wrapper = path.join(repoRoot, `install-${runtime}.bat`);
        const installCommand = `call "${wrapper}" --home "${home}"`;
        const installed = spawnSync("cmd.exe", ["/d", "/c", installCommand], {
          cwd: repoRoot,
          encoding: "utf8",
          timeout: 120000,
          windowsVerbatimArguments: true,
        });
        assert.equal(
          installed.status,
          0,
          `${runtime} wrapper install failed\n${installed.stdout}\n${installed.stderr}`,
        );
        const manifestPath = path.join(home, ".olympus-skills-sync-manifest.json");
        const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
        assert.equal(manifest.runtime, runtime);
        assert.equal(manifest.managedSkills.length, 22);

        const uninstallCommand = `call "${wrapper}" --home "${home}" --uninstall`;
        const removed = spawnSync("cmd.exe", ["/d", "/c", uninstallCommand], {
          cwd: repoRoot,
          encoding: "utf8",
          timeout: 120000,
          windowsVerbatimArguments: true,
        });
        assert.equal(
          removed.status,
          0,
          `${runtime} wrapper uninstall failed\n${removed.stdout}\n${removed.stderr}`,
        );
        assert.equal(fs.existsSync(manifestPath), false);
      }
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  },
);

const bash = findBash();

for (const [installer, available] of [["install.bat", process.platform === "win32"], ["install.sh", !!bash]]) {
  test(`${installer} --llm opencode installs only shared skills and OpenCode assets`, { skip: !available }, (t) => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), "olympus-opencode-install-"));
    t.after(() => fs.rmSync(home, { recursive: true, force: true, maxRetries: 3 }));
    const batch = installer === "install.bat";
    const bin = path.join(home, "bin");
    const opencode = path.join(home, "custom OpenCode");
    const claude = path.join(home, ".claude");
    const devin = path.join(home, ".config", "devin");
    for (const dir of [bin, opencode, path.join(home, ".grok"), path.join(devin, "cli")]) {
      fs.mkdirSync(dir, { recursive: true });
    }
    for (const [cmd, status] of [["jq", 0], ["npm", 97]]) {
      if (batch) fs.writeFileSync(path.join(bin, cmd + ".cmd"), `@exit /b ${status}\r\n`);
      else writeExecutable(path.join(bin, cmd), `#!/bin/sh\nexit ${status}\n`);
    }
    const settings = '{"provider":{"local":{"name":"personal"}}}\n';
    fs.writeFileSync(path.join(opencode, "opencode.json"), settings);
    const env = isolatedHomeEnv(home, {
      HOME: batch ? home : shellPath(home),
      APPDATA: path.join(home, ".config"),
      CODEX_HOME: path.join(home, ".codex"),
      ANTIGRAVITY_HOME: path.join(home, ".gemini"),
      GROK_HOME: path.join(home, ".grok"),
      OPENCODE_CONFIG_DIR: opencode,
      OLYMPUS_UPDATE_CHECK_DISABLE: "1",
      PATH: `${bin}${path.delimiter}${process.env.PATH || ""}`,
    });
    const script = path.join(repoRoot, installer);
    const args = ["--llm", "opencode", "--include-broad-coding-skills"];
    if (batch) args.push("--register-mcp");
    const options = { cwd: repoRoot, env, encoding: "utf8", timeout: 120000 };
    const result = batch
      ? spawnSync("cmd.exe", ["/d", "/c", `echo.| call "${script}" ${args.join(" ")}`], { ...options, windowsVerbatimArguments: true })
      : spawnSync(bash, ["--noprofile", "--norc", "-u", shellPath(script), ...args], options);
    const output = `${result.stdout}\n${result.stderr}`;
    assert.equal(result.status, 0, output);
    assert.match(output, /\[OpenCode\]/);
    assert.equal(fs.readFileSync(path.join(opencode, "opencode.json"), "utf8"), settings);
    assert.equal(fs.existsSync(path.join(opencode, "plugins/olympus-mcp.js")), batch);
    assert.ok(fs.existsSync(path.join(opencode, "plugins/opencode-mnemo.js")));
    assert.ok(fs.existsSync(path.join(claude, "SKILLS-CATALOG.md")));
    for (const skill of [...DEFAULT_COMMON_RUNTIME_SKILLS, "test-driven-development"]) {
      assert.ok(fs.existsSync(path.join(claude, "skills", skill, "SKILL.md")), skill);
    }
    for (const other of [".claude/CLAUDE.md", ".claude/hooks", ".claude/settings.json", ".codex", ".gemini", ".grok/rules", ".config/devin/hooks"]) {
      assert.equal(fs.existsSync(path.join(home, other)), false, other);
    }
  });
}

test(
  "shell host-specific wrappers install and uninstall only their selected home",
  { skip: bash ? false : "bash is unavailable" },
  () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "olympus-shell-wrapper-test-"));
    try {
      for (const runtime of ["openclaw", "hermes"]) {
        const home = path.join(tempRoot, runtime);
        const wrapper = path.join(repoRoot, `install-${runtime}.sh`);
        const installed = spawnSync(
          bash,
          ["--noprofile", "--norc", shellPath(wrapper), "--home", shellPath(home)],
          { cwd: repoRoot, encoding: "utf8", timeout: 120000 },
        );
        assert.equal(
          installed.status,
          0,
          `${runtime} shell wrapper install failed\n${installed.stdout}\n${installed.stderr}`,
        );
        const manifestPath = path.join(home, ".olympus-skills-sync-manifest.json");
        const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
        assert.equal(manifest.runtime, runtime);
        assert.equal(manifest.managedSkills.length, 22);

        const removed = spawnSync(
          bash,
          [
            "--noprofile",
            "--norc",
            shellPath(wrapper),
            "--home",
            shellPath(home),
            "--uninstall",
          ],
          { cwd: repoRoot, encoding: "utf8", timeout: 120000 },
        );
        assert.equal(
          removed.status,
          0,
          `${runtime} shell wrapper uninstall failed\n${removed.stdout}\n${removed.stderr}`,
        );
        assert.equal(fs.existsSync(manifestPath), false);
      }
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  },
);

test(
  "TermSnap Windows installer accepts explicit OpenClaw and Hermes skills-only targets",
  { skip: process.platform === "win32" ? false : "Windows-only installer" },
  () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "olympus-main-bat-test-"));
    const shimDirectory = path.join(tempRoot, "bin");
    const openclawHome = path.join(tempRoot, ".openclaw");
    const hermesHome = path.join(tempRoot, ".hermes");
    try {
      fs.mkdirSync(shimDirectory, { recursive: true });
      fs.writeFileSync(path.join(shimDirectory, "jq.cmd"), "@exit /b 0\r\n", "utf8");
      const env = isolatedHomeEnv(tempRoot, {
        CODEX_HOME: path.join(tempRoot, ".codex"),
        ANTIGRAVITY_HOME: path.join(tempRoot, ".gemini"),
        OPENCLAW_HOME: openclawHome,
        HERMES_HOME: hermesHome,
        OLYMPUS_UPDATE_CHECK_DISABLE: "1",
        PATH: `${shimDirectory}${path.delimiter}${process.env.PATH || ""}`,
      });
      const command = `echo.| call "${path.join(repoRoot, "install.bat")}" --llm openclaw,hermes`;
      const result = spawnSync("cmd.exe", ["/d", "/c", command], {
        cwd: repoRoot,
        env,
        encoding: "utf8",
        timeout: 120000,
        windowsVerbatimArguments: true,
      });
      const output = `${result.stdout || ""}\n${result.stderr || ""}`;
      assert.equal(result.status, 0, output);
      assert.match(output, /LLM: openclaw,hermes/);
      assert.equal(
        JSON.parse(
          fs.readFileSync(
            path.join(openclawHome, ".olympus-skills-sync-manifest.json"),
            "utf8",
          ),
        ).managedSkills.length,
        22,
      );
      assert.equal(
        JSON.parse(
          fs.readFileSync(
            path.join(hermesHome, ".olympus-skills-sync-manifest.json"),
            "utf8",
          ),
        ).managedSkills.length,
        22,
      );
      assert.equal(fs.existsSync(path.join(tempRoot, ".claude")), false);
      assert.equal(fs.existsSync(path.join(tempRoot, ".codex")), false);
      assert.equal(fs.existsSync(path.join(tempRoot, ".gemini")), false);
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  },
);

test(
  "TermSnap shell installer accepts explicit OpenClaw and Hermes skills-only targets",
  { skip: bash ? false : "bash is unavailable" },
  () => {
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "olympus-main-sh-test-"));
    const shimDirectory = path.join(tempRoot, "bin");
    const openclawHome = path.join(tempRoot, ".openclaw");
    const hermesHome = path.join(tempRoot, ".hermes");
    try {
      fs.mkdirSync(shimDirectory, { recursive: true });
      writeExecutable(path.join(shimDirectory, "jq"), "#!/usr/bin/env bash\nexit 0\n");
      const env = isolatedHomeEnv(tempRoot, {
        HOME: shellPath(tempRoot),
        CODEX_HOME: shellPath(path.join(tempRoot, ".codex")),
        ANTIGRAVITY_HOME: shellPath(path.join(tempRoot, ".gemini")),
        OPENCLAW_HOME: shellPath(openclawHome),
        HERMES_HOME: shellPath(hermesHome),
        OLYMPUS_UPDATE_CHECK_DISABLE: "1",
        PATH: `${shimDirectory}${path.delimiter}${process.env.PATH || ""}`,
      });
      const result = spawnSync(
        bash,
        [
          "--noprofile",
          "--norc",
          shellPath(path.join(repoRoot, "install.sh")),
          "--llm",
          "openclaw,hermes",
        ],
        { cwd: repoRoot, env, encoding: "utf8", timeout: 120000 },
      );
      const output = `${result.stdout || ""}\n${result.stderr || ""}`;
      assert.equal(result.status, 0, output);
      assert.match(output, /LLM: openclaw,hermes/);
      for (const home of [openclawHome, hermesHome]) {
        const manifest = JSON.parse(
          fs.readFileSync(path.join(home, ".olympus-skills-sync-manifest.json"), "utf8"),
        );
        assert.equal(manifest.managedSkills.length, 22);
      }
      assert.equal(fs.existsSync(path.join(tempRoot, ".claude")), false);
      assert.equal(fs.existsSync(path.join(tempRoot, ".codex")), false);
      assert.equal(fs.existsSync(path.join(tempRoot, ".gemini")), false);
    } finally {
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  },
);
