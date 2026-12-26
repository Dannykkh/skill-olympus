"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { pathToFileURL } = require("node:url");

async function fixture(t) {
  const oldDisable = process.env.MNEMO_DISABLE;
  process.env.MNEMO_DISABLE = "0";
  t.after(() => {
    if (oldDisable === undefined) delete process.env.MNEMO_DISABLE;
    else process.env.MNEMO_DISABLE = oldDisable;
  });
  // Mnemo intentionally ignores the system temporary directory.
  const home = fs.mkdtempSync(path.join(os.homedir(), "opencode-mnemo-test-"));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const directory = path.join(home, "project", "src");
  const root = path.dirname(directory);
  const plugin = path.join(home, "plugins", "opencode-mnemo.js");
  const support = path.join(home, "olympus");
  fs.mkdirSync(directory, { recursive: true });
  fs.mkdirSync(path.join(root, ".git"));
  fs.mkdirSync(path.dirname(plugin));
  fs.mkdirSync(support);
  fs.writeFileSync(path.join(home, "package.json"), '{"type":"module"}');
  fs.writeFileSync(path.join(support, "package.json"), '{"type":"commonjs"}');
  const source = path.resolve(__dirname, "../../hooks");
  fs.copyFileSync(path.join(source, "opencode-mnemo.js"), plugin);
  for (const name of ["opencode-turn.cjs", "opencode-recover.cjs", "mnemo-project-root.js", "mnemo-record-store.js"]) {
    fs.copyFileSync(path.join(source, name), path.join(support, name));
  }
  const modules = await import(pathToFileURL(plugin));
  assert.deepEqual(Object.keys(modules), ["default"]);

  const metadata = { id: "ses_root", directory };
  const user = { sessionID: metadata.id, role: "user", id: "msg_user" };
  const assistant = { sessionID: metadata.id, role: "assistant", id: "msg_answer", parentID: user.id,
    finish: "stop", time: { completed: Date.now() } };
  const part = (info, text, extra = {}) => ({ sessionID: info.sessionID, messageID: info.id, type: "text", text, ...extra });
  const messages = {
    [user.id]: { info: user, parts: [part(user, "입력 <private>비밀</private>"), part(user, "internal", { synthetic: true })] },
    [assistant.id]: { info: assistant, parts: [
      part(assistant, "answer"), part(assistant, "hidden", { type: "reasoning" }), part(assistant, "tool result", { type: "tool" }),
      part(assistant, "excluded", { ignored: true }), part(assistant, "ignored", { messageID: "msg_other" }),
      part(assistant, "response <private>hidden"), part(assistant, "", { type: "patch", files: [path.join(directory, "file.js")] }),
    ] },
  };
  const calls = [];
  const session = {
    async get(options) { calls.push(options); return { data: metadata }; },
    async message(options) { calls.push(options); return { data: messages[options.path.messageID] }; },
  };
  const connect = () => modules.default({ client: { session }, directory });
  const hooks = await connect();
  const event = (overrides = {}) => ({ event: { type: "message.updated", properties: { info: { ...assistant, ...overrides } } } });
  const history = path.join(root, "conversations");
  const readHistory = () => fs.readdirSync(history).filter(name => name.endsWith("-opencode.md"))
    .map(name => fs.readFileSync(path.join(history, name), "utf8")).join("");
  return { root, directory, session, metadata, user, assistant, messages, calls, hooks, connect, event, history, readHistory };
}

test("OpenCode plugin matches completed IDs, filters private and internal text, and survives concurrent replay", async t => {
  const f = await fixture(t);
  const first = f.hooks.event(f.event());
  const replay = f.hooks.event(f.event());
  await f.hooks.dispose();
  assert.deepEqual(f.calls, [
    { path: { id: f.metadata.id }, query: { directory: f.directory } },
    ...[f.user.id, f.assistant.id].map(messageID => ({ path: { id: f.metadata.id, messageID }, query: { directory: f.directory } })),
  ]);
  const content = f.readHistory();
  assert.match(content, /User\n\n입력 \[PRIVATE\]/);
  assert.match(content, /Assistant\n\nanswer\nresponse \[PRIVATE\]/);
  assert.doesNotMatch(content, /internal|비밀|hidden|tool result|ignored|excluded/);
  assert.equal(content.match(/<!-- mnemo-opencode-event:/g).length, 1);
  assert.ok(fs.existsSync(path.join(f.root, "MEMORY.md")));
  assert.ok(!fs.existsSync(path.join(f.directory, "conversations")));
  await Promise.all([first, replay]);
  await (await f.connect()).event(f.event());
  assert.equal(f.readHistory(), content);
  const observed = JSON.parse(fs.readFileSync(path.join(f.root, "memory", "learned", "observations.jsonl"), "utf8"));
  assert.equal(observed.cli, "opencode");
  assert.equal(observed.session, f.metadata.id);
  assert.equal(observed.turn_id, f.assistant.id);
  assert.deepEqual(observed.files, ["src/file.js"]);
  assert.doesNotMatch(JSON.stringify(observed), /비밀|hidden|internal/);
});

test("OpenCode recovery restores past turns once, at their own date, with the live plugin's marker", async t => {
  const f = await fixture(t);
  const dataDir = path.join(path.dirname(f.root), "data");
  const write = (file, value) => {
    const target = path.join(dataDir, "storage", file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, typeof value === "string" ? value : JSON.stringify(value));
  };
  const completed = new Date(2026, 0, 6, 23, 59, 58).getTime();
  // OpenCode 1.1.11이 디스크에 쓰는 모양: session/<프로젝트>/<세션>, message/<세션>/<메시지>, part/<메시지>/<조각>
  const turn = (sessionID, n, answer = {}, userPart = {}) => {
    const user = `msg_${n}a`, reply = `msg_${n}b`;
    write(`message/${sessionID}/${user}.json`, { id: user, sessionID, role: "user", time: { created: completed } });
    write(`part/${user}/prt_1.json`, { id: "prt_1", sessionID, messageID: user, type: "text", text: `question ${n}`, ...userPart });
    write(`message/${sessionID}/${reply}.json`, { id: reply, sessionID, role: "assistant", parentID: user, finish: "stop",
      time: { completed: completed + n }, ...answer });
    write(`part/${reply}/prt_1.json`, { id: "prt_1", sessionID, messageID: reply, type: "text", text: `first ${n}` });
    write(`part/${reply}/prt_2.json`, { id: "prt_2", sessionID, messageID: reply, type: "text", text: `second ${n} <private>hidden</private>` });
  };
  write("session/global/ses_root.json", { id: "ses_root", directory: f.directory });
  write("session/global/ses_child.json", { id: "ses_child", parentID: "ses_root", directory: f.directory });
  write("session/global/ses_gone.json", { id: "ses_gone", directory: path.join(f.root, "removed", "folder") });
  write("session/global/ses_broken.json", "");
  turn("ses_root", 1);
  turn("ses_root", 2);
  turn("ses_root", 3, { summary: true });
  turn("ses_root", 4, { error: { name: "aborted" } });
  turn("ses_root", 5, { finish: "tool-calls" });
  turn("ses_root", 6, {}, { synthetic: true });
  turn("ses_child", 7);

  const { recover } = require(path.join(path.dirname(f.root), "olympus", "opencode-recover.cjs"));
  const preview = await recover({ projectRoot: f.root, dataDir, dryRun: true });
  assert.deepEqual(preview.projects.map(({ sessions, found, missing, noText, saved }) => ({ sessions, found, missing, noText, saved })),
    [{ sessions: 1, found: 2, missing: 2, noText: 1, saved: 0 }]);
  assert.equal(preview.unresolved, 1);
  assert.equal(preview.unreadable, 1);
  // 프로젝트를 지정하지 않으면 dryRun이 아니어도 쓰지 않는다.
  assert.equal((await recover({ dataDir })).projects[0].saved, 0);
  assert.ok(!fs.existsSync(f.history));

  assert.equal((await recover({ projectRoot: f.root, dataDir })).projects[0].saved, 2);
  const saved = f.readHistory();
  assert.deepEqual(fs.readdirSync(f.history).filter(name => name.endsWith(".md")), ["2026-01-06-opencode.md"]);
  assert.match(saved, /## \[23:59:58\] User\n\nquestion 1\n[\s\S]*first 1\nsecond 1 \[PRIVATE\]\n[\s\S]*question 2/);
  assert.doesNotMatch(saved, /hidden|question [3-7]/);
  assert.ok(!fs.existsSync(path.join(f.root, "memory", "learned", "observations.jsonl")));

  const again = (await recover({ projectRoot: f.root, dataDir })).projects[0];
  assert.deepEqual([again.missing, again.saved], [0, 0]);
  // 같은 턴이 실시간 플러그인으로 다시 와도 한 번만 남는다.
  Object.assign(f.user, { id: "msg_1a" });
  Object.assign(f.assistant, { id: "msg_1b", parentID: "msg_1a" });
  f.messages.msg_1a = { info: f.user, parts: [{ sessionID: "ses_root", messageID: "msg_1a", type: "text", text: "question 1" }] };
  f.messages.msg_1b = { info: f.assistant, parts: ["first 1", "second 1 <private>hidden</private>"]
    .map(text => ({ sessionID: "ses_root", messageID: "msg_1b", type: "text", text })) };
  await f.hooks.event(f.event());
  assert.equal(f.readHistory(), saved);
});

test("OpenCode recovery reports a missing storage layout or an unmanaged folder instead of zero turns", async t => {
  const f = await fixture(t);
  const { recover } = require(path.join(path.dirname(f.root), "olympus", "opencode-recover.cjs"));
  await assert.rejects(recover({ dataDir: path.join(f.root, "nothing") }), /JSON storage not found/);
  for (const name of ["session", "message", "part"]) fs.mkdirSync(path.join(f.root, "data", "storage", name), { recursive: true });
  await assert.rejects(recover({ projectRoot: os.homedir(), dataDir: path.join(f.root, "data") }), /Not a Mnemo project/);
});

test("OpenCode ignores tools, partial replies, failed sessions, workers and mismatched records", async t => {
  const f = await fixture(t);
  for (const changes of [
    { role: "user" }, { finish: "tool-calls" }, { finish: "length" }, { error: {} }, { summary: true },
    { time: {} }, { parentID: "" }, { id: "../invalid" },
  ]) await f.hooks.event(f.event(changes));
  assert.equal(f.calls.length, 0);
  f.metadata.parentID = "ses_parent";
  await f.hooks.event(f.event());
  assert.equal(f.calls.length, 1);
  delete f.metadata.parentID;
  await f.hooks.event(f.event({ parentID: "msg_unknown" }));
  f.user.sessionID = "ses_other";
  await f.hooks.event(f.event());
  f.user.sessionID = f.metadata.id;
  f.messages[f.user.id].parts[0].synthetic = true;
  await f.hooks.event(f.event());
  assert.ok(!fs.existsSync(f.history));
});

test("OpenCode respects opt-out and refuses unattested or conflicting project roots", async t => {
  const f = await fixture(t);
  process.env.MNEMO_DISABLE = "yes";
  await f.hooks.event(f.event());
  assert.equal(f.calls.length, 0);
  process.env.MNEMO_DISABLE = "0";
  f.metadata.directory = os.homedir();
  await f.hooks.event(f.event());
  f.metadata.directory = f.directory;
  fs.rmdirSync(path.join(f.root, ".git"));
  await f.hooks.event(f.event());
  assert.ok(!fs.existsSync(f.history));
  fs.writeFileSync(path.join(f.root, ".mnemo-root"), "");
  await f.hooks.event(f.event());
  assert.match(f.readHistory(), /answer/);
});
