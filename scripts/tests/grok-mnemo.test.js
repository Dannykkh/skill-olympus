const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync, spawn } = require("node:child_process");
const { appendEvent } = require("../../skills/grok-mnemo/hooks/append-event");
const { isolatedHomeEnv } = require("./isolated-home-env");

function fixture(t, parent = os.tmpdir()) {
  const root = fs.mkdtempSync(path.join(parent, "olympus-grok-events-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
const user = (extra = {}) => ({ hookEventName: "user_prompt_submit", sessionId: "session-one", prompt: "same prompt", ...extra });
const stop = (extra = {}) => ({ hookEventName: "stop", reason: "end_turn", sessionId: "session-one", lastAssistantMessage: "same response", ...extra });
const at = (day) => new Date(2026, 8, day, 12);

function observations(root) {
  return fs.readFileSync(path.join(root, 'memory/learned/observations.jsonl'), 'utf8')
    .trim().split('\n').map(line => JSON.parse(line));
}

test("Grok records only the main turn when a delegated session submits its own prompt", async t => {
  const root = fixture(t);
  const child = { sessionId: "child", subagentType: "explore" };
  assert.equal(await appendEvent(root, user({ prompt: "Ask an explore subagent to read a file" }), at(7)), true);
  assert.equal(await appendEvent(root, user(child), at(7)), false);
  assert.equal(await appendEvent(root, stop(child), at(7)), false);
  assert.equal(await appendEvent(root, stop({ subagentType: null }), at(7)), true);
  const dir = path.join(root, "conversations");
  const saved = fs.readFileSync(path.join(dir, "2026-09-07-grok.md"), "utf8");
  assert.deepEqual([...saved.matchAll(/^## \[.*?\] (User|Assistant)/gm)].map(m => m[1]), ["User", "Assistant"]);
  const state = JSON.parse(fs.readFileSync(path.join(dir, ".grok-events.json"), "utf8"));
  assert.equal(Object.keys(state.sessions).length, 1);
  assert.deepEqual(observations(root).map(o => o.session), ["session-one"]);
});

test("Grok Stop attributes only completed edits in this session and prompt, once", async t => {
  const root = fixture(t);
  const home = fixture(t);
  const old = process.env.GROK_HOME;
  process.env.GROK_HOME = home;
  t.after(() => { if (old === undefined) delete process.env.GROK_HOME; else process.env.GROK_HOME = old; });
  const cwd = path.join(root, 'src');
  fs.mkdirSync(cwd);
  const payload = stop({ cwd, promptId: 'wanted', lastAssistantMessage: 'OK' });
  const file = path.join(home, 'sessions', encodeURIComponent(cwd), payload.sessionId, 'updates.jsonl');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const row = (toolCallId, fields, promptId = 'wanted', sessionId = payload.sessionId) => ({
    method: 'session/update', params: { sessionId, _meta: { promptId },
      update: { sessionUpdate: 'tool_call_update', toolCallId, ...fields } },
  });
  const edit = name => ({kind:'edit', locations:[{path:name}]});
  const done = {status:'completed'};
  const target = path.join(cwd, '한글.ts');
  const lines = [
    row('old', edit('previous.ts'), 'old'), row('old', done, 'old'),
    row('read', {kind:'read', locations:[{path:'read.ts'}]}), row('read', done),
    row('failed', edit('failed.ts')), row('failed', {status:'failed'}),
    row('partial', edit('other-prompt.ts')), row('partial', done, 'other'),
    row('other', edit('other-session.ts')), row('other', done, 'wanted', 'unrelated'),
    row('outside', edit(path.join(home, 'outside.ts'))), row('outside', done),
    row('wrong', edit('mismatch.ts')), row('wrong', {...done, rawOutput:{EditsApplied:{absolute_path:target}}}),
    row('ok', edit(target)), row('ok', {...done, rawOutput:{EditsApplied:{absolute_path:target}}}),
    row('again', edit('한글.ts')), row('again', done),
    row('next', edit('later.ts'), 'later'), row('next', {...done, content:'긴'.repeat(60000)}, 'later'),
  ];
  fs.writeFileSync(file, lines.map(e => JSON.stringify(e)).join('\n') + '\n{partial');
  assert.equal(await appendEvent(root, payload), true);
  assert.equal(await appendEvent(root, payload), false);
  const seen = observations(root);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].session, payload.sessionId);
  assert.equal(seen[0].turn_id, payload.promptId);
  assert.deepEqual(seen[0].files, ['src/한글.ts']);

  for (const [i, fields] of [
    { transcriptPath:path.join(home, 'elsewhere.jsonl') },
    { sessionId:'../session-one' }, { cwd:home }, { promptId:undefined, turnId:'wanted' },
  ].entries()) {
    assert.equal(await appendEvent(root, {...payload, ...fields, eventId:'other-' + i}), true);
    assert.deepEqual(observations(root).at(-1).files, []);
  }
});

test("Grok stable IDs deduplicate delayed whole-turn replays across dates", async (t) => {
  const root = fixture(t);
  for (const payload of [user({ turnId: "turn-1" }), stop({ turnId: "turn-1" })]) assert.equal(await appendEvent(root, payload, at(7)), true);
  for (const payload of [user({ turnId: "turn-1" }), stop({ turnId: "turn-1" })]) assert.equal(await appendEvent(root, payload, at(8)), false);
  assert.equal(fs.existsSync(path.join(root, "conversations/2026-09-08-grok.md")), false);
});

test("Grok fallback deduplicates consecutive delivery but preserves identical new turns", async (t) => {
  const root = fixture(t);
  assert.equal(await appendEvent(root, user(), at(7)), true);
  assert.equal(await appendEvent(root, user(), at(8)), false);
  assert.equal(await appendEvent(root, stop(), at(7)), true);
  assert.equal(await appendEvent(root, stop(), at(8)), false);
  assert.equal(await appendEvent(root, user(), at(8)), true);
  assert.equal(await appendEvent(root, stop(), at(8)), true);
});

test("Grok distinct IDs and sessions preserve repeated text, including mixed ID payloads", async (t) => {
  const root = fixture(t);
  assert.equal(await appendEvent(root, user({ eventId: "a" })), true);
  assert.equal(await appendEvent(root, stop()), true);
  assert.equal(await appendEvent(root, user({ eventId: "b" })), true);
  assert.equal(await appendEvent(root, stop()), true);
  assert.equal(await appendEvent(root, user({ eventId: "a", sessionId: "another-session" })), true);
});

test("Grok concurrent duplicate delivery writes exactly one conversation entry", async (t) => {
  const root = fixture(t);
  const helper = path.resolve(__dirname, "../../skills/grok-mnemo/hooks/append-event.js");
  const results = await Promise.all(Array.from({ length: 12 }, () => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [helper, root], { env: { ...process.env, MNEMO_DISABLE: "0" }, windowsHide: true });
    let output = "", error = "";
    child.stdout.on("data", (chunk) => { output += chunk; });
    child.stderr.on("data", (chunk) => { error += chunk; });
    child.on("error", reject);
    child.on("close", (code) => code === 0 ? resolve(output) : reject(new Error(error)));
    child.stdin.end(JSON.stringify(user({ eventId: "concurrent" })));
  })));
  assert.equal(results.filter((result) => result === "saved").length, 1);
  const file = fs.readdirSync(path.join(root, "conversations")).find((name) => name.endsWith("-grok.md"));
  assert.equal((fs.readFileSync(path.join(root, "conversations", file), "utf8").match(/## \[.*\] User/g) || []).length, 1);
  assert.equal(fs.existsSync(path.join(root, "conversations/.grok-events.lock")), false);
});

test("Grok private text stays out of both conversation and identity index; shutdown is ignored", async (t) => {
  const root = fixture(t);
  assert.equal(await appendEvent(root, stop({ reason: "channel_closed" })), false);
  assert.equal(await appendEvent(root, user({ prompt: "<user_query>hello <private>secret-value</private></user_query>" }), at(7)), true);
  for (const name of fs.readdirSync(path.join(root, "conversations"))) {
    const file = path.join(root, "conversations", name);
    if (fs.statSync(file).isFile()) assert.doesNotMatch(fs.readFileSync(file, "utf8"), /secret-value|user_query/);
  }
  assert.match(fs.readFileSync(path.join(root, "conversations/2026-09-07-grok.md"), "utf8"), /hello \[PRIVATE\]/);
});

test("Grok recovers a lock left by a terminated process", async (t) => {
  const root = fixture(t);
  const child = spawnSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], { encoding: "utf8" });
  assert.equal(child.status, 0);
  fs.mkdirSync(path.join(root, "conversations"));
  const lock = path.join(root, "conversations/.mnemo-write.lock");
  fs.mkdirSync(lock);
  fs.writeFileSync(path.join(lock, "owner.json"), JSON.stringify({pid:Number(child.stdout)}));
  assert.equal(await appendEvent(root, user()), true);
  assert.equal(fs.existsSync(lock), false);
});

test("Grok installer deploys and validates the shared event helper", (t) => {
  const root = fixture(t);
  const grok = path.join(root, ".grok");
  fs.mkdirSync(grok);
  const installer = path.resolve(__dirname, "../../skills/grok-mnemo/install.js");
  const env = isolatedHomeEnv(root, { GROK_HOME: grok });
  const run = (...args) => spawnSync(process.execPath, [installer, ...args], { env, encoding: "utf8" });
  assert.equal(run().status, 0);
  assert.equal(run("--check").status, 0);
  const helper = path.join(grok, "hooks/grok-mnemo-append-event.js");
  fs.appendFileSync(helper, "\n// stale fixture\n");
  assert.notEqual(run("--check").status, 0);
  assert.equal(run("--uninstall").status, 0);
  assert.equal(fs.existsSync(helper), false);
});

test("Grok event helper accepts PowerShell UTF-8 BOMs without corrupting Korean text", (t) => {
  const root = fixture(t);
  const helper = path.resolve(__dirname, "../../skills/grok-mnemo/hooks/append-event.js");
  const payload = user({ prompt: "한글 질문 <private>비밀</private>" });
  const result = spawnSync(process.execPath, [helper, root], {
    input: "\uFEFF\uFEFF" + JSON.stringify(payload), encoding: "utf8", env: { ...process.env, MNEMO_DISABLE: "0" },
  });
  assert.equal(result.status, 0, result.stderr);
  const file = fs.readdirSync(path.join(root, "conversations")).find((name) => name.endsWith("-grok.md"));
  const saved = fs.readFileSync(path.join(root, "conversations", file), "utf8");
  assert.match(saved, /한글 질문 \[PRIVATE\]/);
  assert.doesNotMatch(saved, /비밀/);
});

const bash = process.env.BASH_PATH || (process.platform === "win32" ? path.join(process.env.ProgramFiles || "C:/Program Files", "Git/bin/bash.exe") : "/bin/bash");
const ps = process.platform === "win32" ? "powershell.exe" : "pwsh";
for (const [file, command, args, available] of [
  ["save-turn.sh", bash, [], fs.existsSync(bash)],
  ["save-turn.ps1", ps, ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"],
    spawnSync(ps, ["-NoProfile", "-Command", "exit 0"], { windowsHide: true }).status === 0],
]) {
  test("Grok " + file + " skips child-only workspaces before creating memory", { skip: !available }, t => {
    const root = fixture(t, os.homedir());
    fs.mkdirSync(path.join(root, ".git"));
    const script = path.resolve(__dirname, "../../skills/grok-mnemo/hooks", file).replaceAll("\\", "/");
    const invoke = payload => {
      const result = spawnSync(command, [...args, script], {
        cwd: root, input: JSON.stringify({ cwd: root, workspaceRoot: root, ...payload }),
        encoding: "utf8", timeout: 30000, windowsHide: true,
        env: { ...process.env, MNEMO_STRICT: "1", MNEMO_DISABLE: "0" },
      });
      assert.equal(result.status, 0, result.stderr);
      assert.equal(result.stdout, "");
    };
    invoke(user({ subagentType: "explore", sessionId: "child" }));
    assert.deepEqual(fs.readdirSync(root), [".git"]);
    invoke(user());
    assert.ok(fs.existsSync(path.join(root, "MEMORY.md")));
    assert.ok(fs.existsSync(path.join(root, ".mnemo-root")));
    assert.ok(fs.existsSync(path.join(root, "conversations/.grok-events.json")));
  });
}

test("Grok Bash adapter saves Unicode, deduplicates replay, and keeps Stop stdout empty", { skip: !fs.existsSync(bash) }, (t) => {
  const root = fixture(t, os.homedir());
  assert.equal(spawnSync("git", ["init", "--quiet", root]).status, 0);
  const script = path.resolve(__dirname, "../../skills/grok-mnemo/hooks/save-turn.sh").replaceAll("\\", "/");
  const invoke = (payload, disabled = false) => {
    const result = spawnSync(bash, [script], {
      cwd: root, input: JSON.stringify({ cwd: root, workspaceRoot: root, ...payload }), encoding: "utf8", timeout: 30000,
      env: { ...process.env, MNEMO_STRICT: "1", MNEMO_DISABLE: disabled ? "1" : "0" },
    });
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "");
  };
  const payloads = [user({ prompt: "한국어 질문 <private>비밀</private>", turnId: "bash-turn" }), stop({ lastAssistantMessage: "한국어 응답입니다", turnId: "bash-turn" })];
  for (const payload of payloads) invoke(payload);
  const file = fs.readdirSync(path.join(root, "conversations")).find((name) => name.endsWith("-grok.md"));
  const saved = fs.readFileSync(path.join(root, "conversations", file), "utf8");
  assert.match(saved, /한국어 질문 \[PRIVATE\]/);
  assert.match(saved, /한국어 응답입니다/);
  for (const payload of payloads) invoke(payload);
  invoke(user({ prompt: "must not save", turnId: "disabled" }), true);
  assert.equal(fs.readFileSync(path.join(root, "conversations", file), "utf8"), saved);
  assert.deepEqual(observations(root).map(o => o.turn_id), ['bash-turn']);
});
