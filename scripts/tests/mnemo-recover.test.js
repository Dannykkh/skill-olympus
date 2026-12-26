// Antigravity·Grok 지난 대화 복구: 실시간 훅과 같은 표식을 만들어 빠진 것만 한 번 쓰는지 본다.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { isolatedHomeEnv } = require("./isolated-home-env");

const REPO = path.resolve(__dirname, "../..");
const WIN = process.platform === "win32";
const { appendEvent } = require("../../skills/grok-mnemo/hooks/append-event.js");
const agyHook = require("../../skills/antigravity-mnemo/hooks/save-turn.js");
const grok = require("../../skills/grok-mnemo/scripts/reconcile_grok_conversations.js");
const agy = require("../../skills/antigravity-mnemo/scripts/reconcile_antigravity_conversations.js");
let sqlite;
try { sqlite = require("node:sqlite"); } catch { /* Node 22.13 미만 */ }

// 루트 판정은 Temp를 거부하므로 저장소 옆에 만든다. 공백 있는 경로도 함께 확인한다.
function fixture(t) {
  const base = path.dirname(REPO);
  const dir = fs.mkdtempSync(path.join(base, ".mnemo recover-"));
  t.after(() => {
    assert.ok(path.dirname(dir) === base && path.basename(dir).startsWith(".mnemo recover-"));
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const root = path.join(dir, "project"), home = path.join(dir, "home");
  fs.mkdirSync(root); fs.mkdirSync(home);
  fs.writeFileSync(path.join(root, ".mnemo-root"), "");
  const conversations = path.join(root, "conversations");
  return { dir, root, home, conversations,
    files: () => fs.existsSync(conversations) ? fs.readdirSync(conversations).filter(name => name.endsWith(".md")).sort() : [],
    read: name => fs.readFileSync(path.join(conversations, name), "utf8") };
}
const at = (day, second = 0) => new Date(2026, 8, day, 12, 0, second);
const summary = ({ projects: [item] }) => item && { found: item.found, users: item.users, answers: item.answers, saved: item.saved };

function grokSession(home, cwd, id, turns, kind) {
  const dir = path.join(home, "sessions", encodeURIComponent(cwd), id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "summary.json"), JSON.stringify({ info: { id, cwd }, session_kind: kind }));
  const rows = [], add = (time, sessionUpdate, fields = {}) =>
    rows.push(JSON.stringify({ timestamp: time / 1000, params: { sessionId: id, update: { sessionUpdate, ...fields } } }));
  const text = value => ({ content: { type: "text", text: value } });
  for (const { id: prompt_id, day, user, answer, stop = "end_turn" } of turns) {
    add(+at(day, 1), "user_message_chunk", text(`<user_query>\n${user}\n</user_query>`));
    add(+at(day, 2), "agent_message_chunk", text("먼저 파일을 보겠습니다."));
    add(+at(day, 3), "tool_call", { toolCallId: "call" });
    for (const piece of answer.match(/[\s\S]{1,4}/g)) add(+at(day, 4), "agent_message_chunk", text(piece));
    add(+at(day, 5), "turn_completed", { prompt_id, stop_reason: stop });
  }
  fs.writeFileSync(path.join(dir, "updates.jsonl"), rows.join("\n") + "\n{쓰는 중");
}

test("Grok recovery writes only turns the live hook missed, on their own dates", async t => {
  const f = fixture(t);
  const live = (hookEventName, promptId, extra) => ({ hookEventName, reason: "end_turn", sessionId: "s1", promptId, ...extra });
  const first = [live("user_prompt_submit", "p1", { prompt: "<user_query>\n계속\n</user_query>" }), live("stop", "p1", { lastAssistantMessage: "첫 답" })];
  for (const payload of first) await appendEvent(f.root, payload, at(7));
  grokSession(f.home, f.root, "s1", [
    { id: "p1", day: 7, user: "계속", answer: "첫 답" },
    { id: "p2", day: 7, user: "계속", answer: "둘째 답 <private>비밀</private>" }, // 같은 입력이라도 다른 턴이다
    { id: "p3", day: 8, user: "취소한 질문", answer: "쓰다 만 답", stop: "cancelled" },
  ]);
  grokSession(f.home, f.root, "child", [{ id: "c1", day: 7, user: "위임 지시", answer: "하위 답" }], "subagent");
  grokSession(f.home, path.join(f.dir, "gone"), "s2", [{ id: "g1", day: 7, user: "다른 폴더", answer: "답" }]);
  const options = { projectRoot: f.root, home: f.home };
  const before = f.read("2026-09-07-grok.md");
  const observations = fs.readFileSync(path.join(f.root, "memory/learned/observations.jsonl"), "utf8");

  const preview = await grok.recover({ ...options, dryRun: true });
  assert.deepEqual(summary(preview), { found: 5, users: 2, answers: 1, saved: 0 });
  assert.equal(preview.unresolved, 2);
  assert.equal(summary(await grok.recover({ home: f.home })).saved, 0, "프로젝트를 지정하지 않으면 쓰지 않는다");
  assert.equal(f.read("2026-09-07-grok.md"), before);

  assert.equal(summary(await grok.recover(options)).saved, 3);
  assert.deepEqual(f.files(), ["2026-09-07-grok.md", "2026-09-08-grok.md"]);
  const saved = f.read("2026-09-07-grok.md");
  assert.ok(saved.startsWith(before));
  assert.match(saved.slice(before.length), /## \[12:00:01\] User\n\n계속\n[\s\S]*## \[12:00:05\] Assistant\n\n둘째 답 \[PRIVATE\]\n/);
  assert.doesNotMatch(saved + f.read("2026-09-08-grok.md"), /비밀|먼저 파일|쓰다 만|하위 답|user_query/);
  assert.equal(fs.readFileSync(path.join(f.root, "memory/learned/observations.jsonl"), "utf8"), observations);

  assert.deepEqual(summary(await grok.recover(options)), { found: 5, users: 0, answers: 0, saved: 0 });
  // 늦게 도착한 실시간 이벤트도 복구한 턴을 다시 쓰지 않는다.
  assert.equal(await appendEvent(f.root, live("stop", "p2", { lastAssistantMessage: "둘째 답 <private>비밀</private>" }), at(9)), false);
  assert.equal(f.read("2026-09-07-grok.md"), saved);
});

test("Recovery limits itself to the requested period and refuses unmanaged folders", async t => {
  const f = fixture(t);
  grokSession(f.home, f.root, "s1", [{ id: "old", day: 1, user: "예전", answer: "예전 답" }, { id: "new", day: 7, user: "최근", answer: "최근 답" }]);
  assert.deepEqual(summary(await grok.recover({ projectRoot: f.root, home: f.home, days: 7, now: +at(8) })), { found: 2, users: 1, answers: 1, saved: 2 });
  assert.deepEqual(f.files(), ["2026-09-07-grok.md"]);
  await assert.rejects(grok.recover({ projectRoot: f.home, home: f.home }), /Not a Mnemo project/);
  assert.throws(() => grok.recover({ projectRoot: f.root, home: path.join(f.dir, "none") }), /sessions not found/);
});

test("Turns saved before markers existed are matched by text, one saved copy per turn", async t => {
  const f = fixture(t);
  fs.mkdirSync(f.conversations);
  const old = "# 2026-09-07\r\n\r\n## [12:00:00] User\r\n\r\n계속\r\n\r\n## [12:00:00] Assistant\r\n\r\n답 하나\r\n";
  fs.writeFileSync(path.join(f.conversations, "2026-09-07-grok.md"), old);
  grokSession(f.home, f.root, "s1", [{ id: "a", day: 7, user: "계속", answer: "답 하나" }, { id: "b", day: 7, user: "계속", answer: "답" },
    { id: "c", day: 20, user: "계속", answer: "답 하나" }]);
  // b의 "답"은 저장된 "답 하나"의 일부일 뿐이고, c는 날짜가 멀다.
  assert.deepEqual(summary(await grok.recover({ projectRoot: f.root, home: f.home })), { found: 6, users: 2, answers: 2, saved: 4 });
  assert.ok(f.read("2026-09-07-grok.md").startsWith(old));
});

function agyHome(f, sessions) {
  const base = path.join(f.home, "antigravity-cli");
  fs.mkdirSync(base, { recursive: true });
  const db = new sqlite.DatabaseSync(path.join(base, "conversation_summaries.db"));
  db.exec("CREATE TABLE conversation_summaries (conversation_id TEXT, workspace_uris TEXT, parent_conversation_id TEXT NOT NULL DEFAULT '')");
  for (const { id, folder = f.root, parent = "", rows } of sessions) {
    db.prepare("INSERT INTO conversation_summaries VALUES (?, ?, ?)")
      .run(id, folder ? JSON.stringify([require("node:url").pathToFileURL(folder).href]) : "", parent);
    const logs = path.join(base, "brain", id, ".system_generated", "logs");
    fs.mkdirSync(logs, { recursive: true });
    fs.writeFileSync(path.join(logs, "transcript_full.jsonl"), rows.map((row, i) => JSON.stringify({ step_index: i, status: "DONE", created_at: at(7, i).toISOString(), ...row })).join("\n"));
  }
  db.close();
  return id => path.join(base, "brain", id, ".system_generated", "logs", "transcript_full.jsonl");
}
const ask = text => ({ source: "USER_EXPLICIT", type: "USER_INPUT", content: `<USER_REQUEST>\n${text}\n</USER_REQUEST>\n<ADDITIONAL_METADATA>noise</ADDITIONAL_METADATA>` });
const say = (content, extra) => ({ source: "MODEL", type: "PLANNER_RESPONSE", content, ...extra });
const notice = { source: "SYSTEM", type: "SYSTEM_MESSAGE", content: "background task finished" };

test("agy recovery restores finished answers the Stop hook missed and skips progress notes", { skip: !sqlite && "node:sqlite 없음" }, async t => {
  const f = fixture(t);
  const rows = [ask("첫 질문"), say("확인하겠습니다", { tool_calls: [{ name: "run_command" }] }), { source: "MODEL", type: "GENERIC", content: "output" },
    say("작업을 기다립니다"), notice, say("끝났습니다"), ask("둘째 질문"), say("둘째 답"), ask("답 없는 질문"), say("잘린 답", { truncated_fields: ["content"] })];
  const transcript = agyHome(f, [{ id: "main", rows: rows.slice(0, 6) }, { id: "child", parent: "main", rows: [ask("위임"), say("하위 답")] },
    { id: "nowhere", folder: "", rows: [ask("폴더 없음"), say("답")] }]);
  const payload = { conversationId: "main", transcriptPath: transcript("main") };
  const live = () => agyHook.appendTurn(f.root, payload, agyHook.latestTurn(payload));
  await live(); // 첫 질문과 그 질문의 답 둘이 저장된다
  const today = f.files()[0], before = f.read(today);
  fs.writeFileSync(payload.transcriptPath, rows.map((row, i) => JSON.stringify({ step_index: i, created_at: at(7, i).toISOString(), ...row })).join("\n"));

  const options = { projectRoot: f.root, home: f.home };
  const result = await agy.recover(options);
  assert.deepEqual(summary(result), { found: 6, users: 2, answers: 1, saved: 3 });
  assert.equal(result.projects[0].skipped, 1);
  assert.equal(result.unresolved, 1);
  assert.equal(f.read(today), before);
  const saved = f.read("2026-09-07-antigravity.md");
  assert.match(saved, /둘째 질문[\s\S]*둘째 답[\s\S]*답 없는 질문/);
  assert.doesNotMatch(saved, /확인하겠습니다|작업을 기다립니다|끝났습니다|첫 질문|잘린 답|하위 답|noise|USER_REQUEST/);
  assert.equal(summary(await agy.recover(options)).saved, 0);
  // 복구 뒤의 Stop은 새 답만 더한다.
  fs.writeFileSync(payload.transcriptPath, rows.slice(0, 8).map((row, i) => JSON.stringify({ step_index: i, ...row })).join("\n"));
  assert.deepEqual((await live()).statuses, ["duplicate"]);
  assert.equal(f.read("2026-09-07-antigravity.md"), saved);
});

test("agy turn extraction never carries raw rows, private text or request wrappers", t => {
  const f = fixture(t), transcriptPath = path.join(f.dir, "transcript.jsonl");
  const rows = [ask("질문 <private>비밀</private>"), say("답 <private>비밀</private>", { thinking: "속생각", created_at: at(7).toISOString() })];
  fs.writeFileSync(transcriptPath, rows.map((row, i) => JSON.stringify({ step_index: i, ...row })).join("\n"));
  const text = JSON.stringify(agyHook.latestTurn({ conversationId: "main", transcriptPath }));
  assert.match(text, /질문 \[PRIVATE\]/);
  assert.doesNotMatch(text, /비밀|속생각|noise|USER_REQUEST/);
});

test("agy recovery recognizes early records that joined a turn's answers under a leading marker", { skip: !sqlite && "node:sqlite 없음" }, async t => {
  const f = fixture(t);
  fs.mkdirSync(f.conversations);
  const mark = n => `<!-- antigravity-turn:${String(n).repeat(40)} -->\n`;
  const body = (user, answer) => `## [12:00:00] User\n\n${user}\n\n## [12:00:00] Assistant\n\n${answer}\n\n`;
  fs.writeFileSync(path.join(f.conversations, "2026-09-07-antigravity.md"),
    mark(1) + body("<USER_REQUEST>\n질문\n</USER_REQUEST>\n<ADDITIONAL_METADATA>noise</ADDITIONAL_METADATA>", "기다립니다\n완료했습니다") + mark(2) + body("다른 질문", "다른 답"));
  agyHome(f, [{ id: "main", rows: [ask("질문"), say("기다립니다"), notice, say("완료했습니다"), ask("새 질문"), say("완료")] }]);
  assert.deepEqual(summary(await agy.recover({ projectRoot: f.root, home: f.home, dryRun: true })), { found: 5, users: 1, answers: 1, saved: 0 });
});

// 설치된 모양(설정 폴더의 hooks/ + 어댑터 스킬 묶음)에서 세션 시작 훅이 실제로 복구하는지 본다.
const bash = [process.env.BASH_PATH, ...(WIN ? [path.join(process.env.ProgramFiles || "", "Git/bin/bash.exe")] : ["/bin/bash", "/usr/bin/bash"])]
  .find(file => file && fs.existsSync(file));
const shells = [
  ["ps1", WIN && "powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"]],
  ["sh", bash, []],
];
for (const [ext, command, args] of shells) {
  test(`SessionStart ${ext} recovers this week's Grok and agy turns without Python`, { skip: !command && `${ext} 셸 없음` }, t => {
    const f = fixture(t);
    const claude = path.join(f.home, ".claude"), gemini = path.join(f.home, ".gemini"), grokHome = path.join(f.home, ".grok");
    const { bundleImprovement } = require("../../skills/mnemo/scripts/bundle-improvement.js");
    bundleImprovement(path.join(REPO, "skills/grok-mnemo"), path.join(claude, "skills/grok-mnemo"));
    bundleImprovement(path.join(REPO, "skills/antigravity-mnemo"), path.join(gemini, "antigravity-cli/skills/antigravity-mnemo"));
    fs.mkdirSync(path.join(claude, "hooks"));
    for (const name of [`reconcile-conversations.${ext}`, "mnemo-project-root.js", "mnemo-record-store.js", "claude-event-store.js"]) {
      fs.copyFileSync(path.join(REPO, "hooks", name), path.join(claude, "hooks", name));
    }
    const today = new Date();
    grokSession(grokHome, f.root, "s1", [{ id: "p1", day: 0, user: "질문", answer: "그록 답" }]);
    const updates = path.join(grokHome, "sessions", encodeURIComponent(f.root), "s1", "updates.jsonl");
    fs.writeFileSync(updates, fs.readFileSync(updates, "utf8").replace(/"timestamp":[\d.]+/g, `"timestamp":${today / 1000}`));
    if (sqlite) agyHome({ ...f, home: gemini }, [{ id: "main", rows: [ask("질문"), say("에이지 답")].map(row => ({ ...row, created_at: today.toISOString() })) }]);
    const stub = path.join(f.dir, "bin");
    fs.mkdirSync(stub);
    for (const name of ["python", "python3", "py"]) {
      if (WIN) fs.writeFileSync(path.join(stub, `${name}.cmd`), "@exit /b 9009\r\n");
      fs.writeFileSync(path.join(stub, name), "#!/bin/sh\nexit 49\n", { mode: 0o755 });
    }
    const env = isolatedHomeEnv(f.home, { GROK_HOME: grokHome, ANTIGRAVITY_HOME: gemini, OLYMPUS_UPDATE_CHECK_DISABLE: "1", MNEMO_DISABLE: "" });
    const key = Object.keys(env).find(name => name.toUpperCase() === "PATH") || "PATH";
    env[key] = `${stub}${path.delimiter}${env[key]}`;
    for (const name of ["GROK_HOOK_EVENT", "DEVIN_PROJECT_DIR", "CLAUDE_PROJECT_DIR"]) delete env[name];
    const run = extra => spawnSync(command, [...args, path.join(claude, "hooks", `reconcile-conversations.${ext}`)],
      { env: { ...env, ...extra }, encoding: "utf8", input: JSON.stringify({ cwd: f.root }), timeout: 90000 });
    assert.equal(run({ MNEMO_DISABLE: "1" }).status, 0);
    assert.deepEqual(f.files(), []);
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    const errors = path.join(f.root, ".claude/mnemo-errors.log");
    assert.ok(!fs.existsSync(errors), fs.existsSync(errors) && fs.readFileSync(errors, "utf8"));
    const all = f.files().map(f.read).join("");
    assert.match(all, /그록 답/);
    if (sqlite) assert.match(all, /에이지 답/);
    run();
    assert.equal(f.files().map(f.read).join(""), all);
  });
}
