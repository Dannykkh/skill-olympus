"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { setTimeout: delay } = require("node:timers/promises");
const { isolatedHomeEnv } = require("./isolated-home-env");

const repoRoot = path.resolve(__dirname, "../..");
const fixturePrefix = "olympus-chronos-terminal-";

function findBash() {
  const candidates = [process.env.BASH_PATH];
  if (process.platform === "win32") {
    for (const base of [process.env.ProgramFiles, process.env.ProgramW6432]) {
      if (base) candidates.push(path.join(base, "Git/bin/bash.exe"));
    }
  } else {
    candidates.push("/bin/bash", "/usr/bin/bash");
  }
  return candidates.find((candidate) => candidate && spawnSync(candidate, [
    "-c", "command -v jq >/dev/null && command -v perl >/dev/null && command -v git >/dev/null",
  ], { stdio: "ignore", timeout: 5000, windowsHide: true }).status === 0);
}

function available(command) {
  return spawnSync(command, ["-NoProfile", "-NonInteractive", "-Command", "exit 0"], {
    stdio: "ignore", timeout: 5000, windowsHide: true,
  }).status === 0;
}

function shellPath(value) {
  return value.replaceAll("\\", "/").replace(/^([A-Za-z]):\//, (_, drive) => `/${drive.toLowerCase()}/`);
}

const bash = findBash();
const powershells = [{ name: "PowerShell", command: "pwsh" }];
if (process.platform === "win32") powershells.push({ name: "Windows PowerShell", command: "powershell.exe" });

const runners = [
  { name: "Claude Bash Stop", kind: "claude", command: bash, script: "hooks/loop-stop.sh", bash: true },
  { name: "Codex Bash notify", kind: "codex", command: bash, script: "skills/auto-continue-loop/scripts/continue-loop.sh", bash: true },
  { name: "Antigravity Stop", kind: "antigravity", command: process.execPath, script: "hooks/antigravity-hook.js" },
];
for (const runtime of powershells) {
  const command = available(runtime.command) ? runtime.command : null;
  runners.push(
    { name: `Claude ${runtime.name} Stop`, kind: "claude", command, script: "hooks/loop-stop.ps1" },
    { name: `Codex ${runtime.name} notify`, kind: "codex", command, script: "skills/auto-continue-loop/scripts/continue-loop.ps1" },
  );
}

const thread = "01940689-9353-7711-8ac1-000000000042";
const other = "01940689-9353-7711-8ac1-000000000043";

// Use only the fixture launchers and Windows system tools in the worker.
for (const runtime of powershells) {
  if (process.platform !== "win32") continue;
  const shell = spawnSync(runtime.command, [
    "-NoProfile", "-NonInteractive", "-Command", "(Get-Process -Id $PID).Path",
  ], { encoding: "utf8", windowsHide: true, timeout: 5000 }).stdout?.trim();
  for (const exitCode of [0, 7]) {
    test(`${runtime.name} resume worker cleans its prompt after codex.cmd exit ${exitCode}`,
      { skip: !shell }, async t => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), fixturePrefix));
        t.after(() => {
          assert.equal(path.dirname(path.resolve(dir)), path.resolve(os.tmpdir()));
          assert.ok(path.basename(dir).startsWith(fixturePrefix));
          fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
        });
        const project = path.join(dir, "project & notes");
        const docs = path.join(project, "docs/chronos");
        const home = path.join(dir, "home");
        const bin = path.join(dir, "bin");
        for (const folder of [docs, home, bin, path.join(project, ".codex")]) {
          fs.mkdirSync(folder, { recursive: true });
        }
        const unrelated = path.join(docs, "codex-resume-00000000000000000000000000000000.prompt.txt");
        fs.writeFileSync(unrelated, "preserve");
        const script = path.join(project, "continue-loop.ps1");
        fs.copyFileSync(path.join(repoRoot, "skills/auto-continue-loop/scripts/continue-loop.ps1"), script);
        const task = "한글 입력 & 프로필 확인";
        fs.writeFileSync(path.join(project, ".codex/loop-state.md"), [
          "---", "iteration: 1", "max_iterations: 3", "completion_promise: null",
          `session_id: ${thread}`, "---", task,
        ].join("\r\n"));
        const payload = path.join(dir, "notify.json");
        fs.writeFileSync(payload, JSON.stringify({
          cwd: project, "thread-id": thread, "turn-id": "worker-check", "last-assistant-message": "Continue",
        }));
        // npm on Windows installs both the POSIX shim and the Windows launcher.
        fs.writeFileSync(path.join(bin, "codex"), "#!/bin/sh\nexit 99\n");
        fs.writeFileSync(path.join(bin, "codex.cmd"),
          '@echo off\r\n"%STUB_NODE%" "%~dp0capture.cjs" %*\r\nexit /b %errorlevel%\r\n');
        fs.writeFileSync(path.join(bin, "capture.cjs"), `
          const fs = require("node:fs");
          const input = fs.readFileSync(0, "utf8");
          fs.writeFileSync("capture.json", JSON.stringify({ args: process.argv.slice(2), input }));
          console.error("stub progress");
          console.log("stub result");
          process.exitCode = ${exitCode};
        `);
        const env = isolatedHomeEnv(home, {
          STUB_NODE: process.execPath, CODEX_HOME: path.join(home, ".codex"), CHRONOS_DRY_RUN: "0",
        });
        for (const key of Object.keys(env)) if (key.toUpperCase() === "PATH") delete env[key];
        env.PATH = [bin, path.join(process.env.SystemRoot, "System32")].join(path.delimiter);
        const result = spawnSync(shell, ["-NoProfile", "-NonInteractive", "-File", script, payload], {
          cwd: dir, env, encoding: "utf8", timeout: 15000, windowsHide: true,
        });
        assert.ifError(result.error);
        assert.equal(result.status, 0, result.stderr);
        const debug = path.join(home, ".codex/hooks/chronos-continue.log");
        const finished = `resume-finished: exit=${exitCode}`;
        let log = "";
        const deadline = Date.now() + 12000;
        while (Date.now() < deadline && !log.includes(finished)) {
          await delay(100);
          if (fs.existsSync(debug)) log = fs.readFileSync(debug, "utf8");
        }
        assert.ok(log.includes(finished), log);
        const captured = JSON.parse(fs.readFileSync(path.join(project, "capture.json"), "utf8"));
        assert.deepEqual(captured.args, ["exec", "--skip-git-repo-check", "resume", thread, "-"]);
        assert.ok(captured.input.startsWith("Chronos auto-continue"), captured.input);
        assert.ok(captured.input.includes(task), captured.input);
        const output = fs.readFileSync(path.join(docs, "codex-resume.log"), "utf8");
        assert.match(output, /stub progress/);
        assert.match(output, /stub result/);
        assert.equal(fs.readFileSync(unrelated, "utf8"), "preserve");
        assert.deepEqual(fs.readdirSync(docs).filter(f => f.endsWith(".prompt.txt")), [path.basename(unrelated)]);
      });
  }
}

function runFixture(runner, output, {
  iteration = 0, maximum = 4, promise = "null", stateKind = runner.kind, owner = thread, sender = thread,
  lineEnding = "\n", prompt = "Verify every in-scope requirement and fix the next actionable issue.",
} = {}) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), fixturePrefix));
  try {
    const stateDir = path.join(directory, { claude: ".claude", codex: ".codex", antigravity: ".chronos" }[stateKind]);
    const statePath = path.join(stateDir, "loop-state.md");
    const transcriptPath = path.join(directory, "transcript.jsonl");
    const home = path.join(directory, "home");
    fs.mkdirSync(stateDir, { recursive: true });
    fs.mkdirSync(home);
    fs.writeFileSync(statePath, [
      "---", `iteration: ${iteration}`, `max_iterations: ${maximum}`,
      `completion_promise: ${promise}`, `session_id: ${owner}`, "---",
      prompt, "",
    ].join(lineEnding));
    const initial = fs.readFileSync(statePath, "utf8");
    const transcript = runner.kind === "antigravity"
      ? { source: "MODEL", type: "MESSAGE", content: output }
      : { message: { role: "assistant", content: [{ type: "text", text: output }] } };
    fs.writeFileSync(transcriptPath, `${JSON.stringify(transcript)}\n`);
    const payload = runner.kind === "antigravity"
      ? { conversationId: sender, workspacePaths: [directory], transcriptPath }
      : runner.kind === "codex"
        ? { cwd: directory, "thread-id": sender, "turn-id": "turn-1", "last-assistant-message": output }
        : { session_id: sender, transcript_path: runner.bash ? shellPath(transcriptPath) : transcriptPath };
    const script = path.join(repoRoot, runner.script);
    const args = runner.bash ? [shellPath(script)] : runner.kind === "antigravity"
      ? [script, "chronos"] : ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", script];
    // save-turn passes the notify payload as a file argument. Keep that production
    // path; stdin is a separate fallback with its own PowerShell decoding behavior.
    if (runner.kind === "codex") {
      const payloadPath = path.join(directory, "notify.json");
      fs.writeFileSync(payloadPath, JSON.stringify(payload));
      args.push(runner.bash ? shellPath(payloadPath) : payloadPath);
    }
    const env = isolatedHomeEnv(home, { CHRONOS_DRY_RUN: "1" });
    delete env.GROK_HOOK_EVENT;
    delete env.DEVIN_PROJECT_DIR;
    const result = spawnSync(runner.command, args, {
      cwd: directory, input: runner.kind === "codex" ? "" : JSON.stringify(payload), env,
      encoding: "utf8", timeout: 15000, windowsHide: true,
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, `${runner.name}\n${result.stdout}\n${result.stderr}`);
    const readIfExists = (file) => fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    const state = readIfExists(statePath);
    const log = readIfExists(path.join(home, ".codex/hooks/chronos-continue.log")) || "";
    const preview = readIfExists(path.join(directory, "docs/chronos/codex-resume-preview.txt"));
    const response = result.stdout.trim().startsWith("{") ? JSON.parse(result.stdout) : null;
    return { state, initial, log, preview, response, output: `${result.stdout}\n${result.stderr}` };
  } finally {
    const resolved = path.resolve(directory);
    assert.equal(path.dirname(resolved), path.resolve(os.tmpdir()));
    assert.ok(path.basename(resolved).startsWith(fixturePrefix));
    fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  }
}

function assertContinued(runner, result) {
  assert.notEqual(result.state, null, result.output + result.log);
  assert.match(result.state, /^iteration: 1\r?$/m);
  if (runner.kind === "codex") {
    assert.ok(result.preview, "dry run must prepare a real resume prompt without launching Codex");
    assert.ok(result.log.includes(`dry-run: resume ${thread} -`));
    assert.doesNotMatch(result.log, /loop-(?:complete|blocked|exhausted):/);
  } else {
    assert.equal(result.response.decision, runner.kind === "claude" ? "block" : "continue");
  }
}

for (const runner of runners) {
  const options = { skip: runner.command ? false : `${runner.name} runtime or required utilities unavailable` };

  test(`${runner.name}: another runtime's state stays untouched even without an owner`, options, () => {
    const stateKind = runner.kind === "claude" ? "codex" : "claude";
    const result = runFixture(runner, "Chronos Complete", { stateKind, owner: "" });
    assert.equal(result.state, result.initial);
    assert.equal(result.preview, null);
  });

  test(`${runner.name}: a different session cannot consume a retry`, options, () => {
    const result = runFixture(runner, "More work remains.", { sender: other });
    assert.equal(result.state, result.initial);
    assert.equal(result.preview, null);
  });

  if (runner.kind === "codex") {
    test(`${runner.name}: missing or invalid thread identity cannot trigger a resume`, options, () => {
      for (const id of ["", "--last"]) {
        const result = runFixture(runner, "More work remains.", { owner: id, sender: id });
        assert.equal(result.state, result.initial);
        assert.equal(result.preview, null);
      }
    });
  }

  test(`${runner.name}: a success example in a progress report is not a terminal heading`, options, () => {
    assertContinued(runner, runFixture(runner, "AC-2 still missing.\n```text\nChronos Complete\n```"));
  });

  test(`${runner.name}: a partial promise cannot finish the parent pipeline`, options, () => {
    assertContinued(runner, runFixture(runner, "<promise>Zeus</promise>", { promise: '"Zeus Phase 0-6 complete"' }));
  });

  test(`${runner.name}: a child heading and quoted promise cannot finish a configured parent`, options, () => {
    const output = "Chronos Complete\nChild only. Pending parent example\n```\n<promise>Zeus Phase 0-6 complete</promise>\n```";
    assertContinued(runner, runFixture(runner, output, { promise: '"Zeus Phase 0-6 complete"' }));
  });

  test(`${runner.name}: proved completion stops successfully`, options, () => {
    const result = runFixture(runner, "══ Chronos Complete ══\nAC-1: proved; verification gate passed.");
    assert.equal(result.state, null, result.output + result.log);
    assert.equal(result.preview, null);
    assert.doesNotMatch(result.output + result.log, /Chronos Blocked|loop-blocked:|EXHAUSTED|loop-exhausted:/);
    if (runner.kind === "codex") assert.match(result.log, /loop-complete:/);
    if (runner.kind === "antigravity") assert.equal(result.response.decision, "allow");
  });

  test(`${runner.name}: parked requirements stop as incomplete`, options, () => {
    const result = runFixture(runner, [
      "", " \t", "══ Chronos Blocked — 외부 접근 대기 ══",
      "AC-1: missing (PARKED: external access unavailable).",
      "Owner Decision Brief: supply a test account to verify the denial path.",
      "Chronos Complete is not justified by this evidence.",
    ].join("\r\n"));
    assert.equal(result.state, null, result.output + result.log);
    assert.equal(result.preview, null);
    const terminal = result.output + result.log;
    assert.match(terminal, /Chronos Blocked|loop-blocked:/);
    assert.match(terminal, /not success/);
    assert.doesNotMatch(terminal, /loop-complete:|작업 완료|완료 조건 달성/);
    if (runner.kind === "antigravity") assert.equal(result.response.decision, "allow");
    if (runner.kind === "claude") assert.equal(result.response.decision, undefined);
  });

  test(`${runner.name}: actionable work continues`, options, () => {
    assertContinued(runner, runFixture(runner, "AC-1 passed. AC-2 still needs its negative control. The next check is ready."));
  });

  test(`${runner.name}: mentioning a possible blocked report does not stop`, options, () => {
    assertContinued(runner, runFixture(runner, "A later Chronos Blocked report may be needed. One authorized check remains now."));
  });

  test(`${runner.name}: a blocked marker inside a code example does not stop`, options, () => {
    assertContinued(runner, runFixture(runner, [
      "검증을 계속 진행합니다. 다음은 보고 형식 예시입니다:",
      "```text", "Chronos Blocked", "```", "아직 실행 가능한 검사가 있습니다.",
    ].join("\n")));
  });

  test(`${runner.name}: a later blocked subheading does not stop`, options, () => {
    assertContinued(runner, runFixture(runner, [
      "", "진행 보고: 남은 검사 1건을 실행합니다.", "",
      "## Chronos Blocked — 발생 시 보고 예시", "현재는 진행 가능한 검사가 있습니다.",
    ].join("\n")));
  });

  test(`${runner.name}: matching completion promise still stops`, options, () => {
    const result = runFixture(runner, "All requirements proved.\n<promise>all checks passed</promise>\n\n#tags: chronos verify", { promise: '"all checks passed"' });
    assert.equal(result.state, null, result.output + result.log);
    assert.equal(result.preview, null);
    if (runner.kind === "codex") assert.match(result.log, /loop-complete:/);
  });

  test(`${runner.name}: a proved last iteration succeeds before budget exhaustion`, options, () => {
    const result = runFixture(runner, "Chronos Complete", { iteration: 4 });
    assert.equal(result.state, null);
    assert.doesNotMatch(result.output + result.log, /EXHAUSTED|loop-exhausted:/);
    if (runner.kind === "codex") assert.match(result.log, /loop-complete:/);
  });

  test(`${runner.name}: a Windows state preserves prompt text that looks like loop metadata`, options, () => {
    const lines = ["이 입력을 그대로 확인한다.", "---", "iteration: 88", "session_id: sample", "---", "Continue."];
    const result = runFixture(runner, "Still working.", { lineEnding: "\r\n", prompt: lines.join("\r\n") });
    assertContinued(runner, result);
    assert.ok(result.state.replaceAll("\r\n", "\n").includes(lines.join("\n")));
    const nextPrompt = runner.kind === "codex" ? result.preview : result.response.reason;
    assert.ok(nextPrompt.replaceAll("\r\n", "\n").includes(lines.join("\n")));
  });

  test(`${runner.name}: exhausted iteration budget remains incomplete`, options, () => {
    const result = runFixture(runner, "AC-2 remains missing; the permitted attempts are exhausted.", { iteration: 4 });
    assert.equal(result.state, null, result.output + result.log);
    assert.equal(result.preview, null);
    assert.match(result.output + result.log, /EXHAUSTED|loop-exhausted:/);
    assert.doesNotMatch(result.log, /loop-complete:/);
    if (runner.kind === "antigravity") assert.equal(result.response.decision, "allow");
  });
}
