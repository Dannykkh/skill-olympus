"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFile, spawnSync } = require("node:child_process");
const { promisify } = require("node:util");
const { isolatedHomeEnv } = require("./isolated-home-env");

const execute = promisify(execFile);
const directory = path.resolve(__dirname, "../../skills/auto-continue-loop/scripts");
const prefix = "olympus-chronos-setup-";
const bash = process.env.BASH_PATH || (process.platform === "win32"
  ? path.join(process.env.ProgramFiles || "C:/Program Files", "Git/bin/bash.exe") : "/bin/bash");
const runners = [
  { name: "Bash", command: bash, args: ["--noprofile", "--norc", path.join(directory, "setup-loop.sh").replaceAll("\\", "/")] },
  { name: "PowerShell", command: "pwsh", args: ["-NoProfile", "-NonInteractive", "-File", path.join(directory, "setup-loop.ps1")] },
];
const sessions = {
  CLAUDE_CODE_SESSION_ID: "claude-one",
  CODEX_THREAD_ID: "01940689-9353-7711-8ac1-000000000042",
  ANTIGRAVITY_CONVERSATION_ID: "antigravity-one",
};
const folders = { claude: ".claude", codex: ".codex", antigravity: ".chronos" };
const available = (runner) => spawnSync(runner.command, ["--version"], { timeout: 5000, windowsHide: true }).status === 0;
const activeRunners = runners.filter(available);

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => {
    assert.equal(path.dirname(path.resolve(cwd)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(cwd).startsWith(prefix));
    fs.rmSync(cwd, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  });
  const home = path.join(cwd, "home");
  fs.mkdirSync(home);
  const pathFor = (runtime) => path.join(cwd, folders[runtime], "loop-state.md");
  const read = (runtime) => fs.readFileSync(pathFor(runtime), "utf8");
  async function setup(runner, args, ids = sessions) {
    const env = isolatedHomeEnv(home, { CODEX_HOME: path.join(home, ".codex") });
    for (const key of Object.keys(sessions)) delete env[key];
    delete env.BASH_ENV;
    Object.assign(env, ids);
    try {
      await execute(runner.command, [...runner.args, ...args], {
        cwd, env, timeout: 15000, encoding: "utf8", windowsHide: true,
      });
      return 0;
    } catch (error) {
      if (!Number.isInteger(error.code)) throw error;
      return error.code;
    }
  }
  return { pathFor, read, setup };
}

for (const runner of runners) {
  const skip = activeRunners.includes(runner) ? false : `${runner.command} unavailable`;

  test(`${runner.name} honors explicit runtime and scopes goal cleanup to its owner`, { skip }, async (t) => {
    const { pathFor, read, setup } = fixture(t);
    for (const [runtime, id] of Object.entries({
      claude: sessions.CLAUDE_CODE_SESSION_ID, codex: sessions.CODEX_THREAD_ID,
      antigravity: sessions.ANTIGRAVITY_CONVERSATION_ID,
    })) {
      assert.equal(await setup(runner, ["--runtime", runtime, "check scope"]), 0);
      assert.ok(read(runtime).split(/\r?\n/).includes(`session_id: ${id}`));
    }
    const before = Object.fromEntries(Object.keys(folders).map((runtime) => [runtime, read(runtime)]));
    const clean = ["--runtime", "claude", "--goal-mode"];
    assert.equal(await setup(runner, clean, { CLAUDE_CODE_SESSION_ID: "claude-two" }), 0);
    assert.equal(read("claude"), before.claude);
    assert.equal(await setup(runner, clean, {}), 0);
    assert.equal(read("claude"), before.claude);
    assert.equal(await setup(runner, clean), 0);
    assert.ok(!fs.existsSync(pathFor("claude")));
    assert.equal(read("codex"), before.codex);
    assert.equal(read("antigravity"), before.antigravity);
  });

  test(`${runner.name} preserves a partially written owner header in goal mode`, { skip }, async (t) => {
    const { pathFor, read, setup } = fixture(t);
    const state = pathFor("antigravity");
    fs.mkdirSync(path.dirname(state));
    const partial = "---\niteration: 7\nsession_id: ";
    fs.writeFileSync(state, partial);
    assert.notEqual(await setup(runner, ["--goal-mode"], { ANTIGRAVITY_CONVERSATION_ID: "own" }), 0);
    assert.equal(read("antigravity"), partial);
  });

  test(`${runner.name} never resets an existing loop, even for the same thread`, { skip }, async (t) => {
    const { pathFor, read, setup } = fixture(t);
    const state = pathFor("codex");
    fs.mkdirSync(path.dirname(state));
    const original = `---\r\nsession_id: ${sessions.CODEX_THREAD_ID}\r\niteration: 19\r\nmax_iterations: 20\r\n---\r\noriginal\r\n`;
    fs.writeFileSync(state, original);
    for (const id of [sessions.CODEX_THREAD_ID, "01940689-9353-7711-8ac1-000000000043"]) {
      assert.notEqual(await setup(runner, ["--max-iterations", "50", "replacement"], { CODEX_THREAD_ID: id }), 0);
      assert.equal(read("codex"), original);
    }
  });

  test(`${runner.name} requires a Codex UUID and keeps other runtimes usable without an ID`, { skip }, async (t) => {
    const { pathFor, read, setup } = fixture(t);
    for (const ids of [{}, { ...sessions, CODEX_THREAD_ID: "not-a-thread" }]) {
      assert.notEqual(await setup(runner, ["--runtime", "codex", "check id"], ids), 0);
      assert.ok(!fs.existsSync(pathFor("codex")));
    }
    for (const runtime of ["claude", "antigravity"]) {
      const args = ["--runtime", runtime];
      assert.equal(await setup(runner, [...args, "no id\nsession_id: prompt-only"], { CODEX_THREAD_ID: sessions.CODEX_THREAD_ID }), 0);
      assert.match(read(runtime), /^session_id: *\r?$/m);
      assert.equal(await setup(runner, [...args, "--goal-mode"], {}), 0);
      assert.ok(!fs.existsSync(pathFor(runtime)));
    }
  });

  test(`${runner.name} admits a single winner for concurrent setup`, { skip }, async (t) => {
    const { read, setup } = fixture(t);
    const statuses = await Promise.all(["one", "two", "three"].map((prompt, index) =>
      setup(runner, ["--runtime", "claude", "--max-iterations", String(10 + index), prompt])));
    assert.equal(statuses.filter((status) => status === 0).length, 1);
    const winner = statuses.indexOf(0);
    assert.match(read("claude"), new RegExp(`^max_iterations: ${10 + winner}\\r?$`, "m"));
    assert.ok(read("claude").trimEnd().endsWith(["one", "two", "three"][winner]));
  });
}

test("Bash and PowerShell share exclusive creation of a Codex loop", {
  skip: activeRunners.length !== 2 && "Both shells required",
}, async (t) => {
  const { read, setup } = fixture(t);
  const statuses = await Promise.all(runners.map((runner) =>
    setup(runner, ["--runtime", "codex", runner.name])));
  assert.equal(statuses.filter((status) => status === 0).length, 1);
  assert.ok(read("codex").trimEnd().endsWith(runners[statuses.indexOf(0)].name));
});
