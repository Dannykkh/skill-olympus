const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const agy = require("../../skills/antigravity-mnemo/hooks/save-turn.js");
const store = require("../../hooks/mnemo-record-store.js");

function fixture(t) {
  const base = path.resolve(__dirname, "../../..");
  const root = fs.mkdtempSync(path.join(base, ".agy-turn-test-"));
  t.after(() => {
    assert.equal(path.dirname(root), base);
    assert.ok(path.basename(root).startsWith(".agy-turn-test-"));
    fs.rmSync(root, {recursive: true, force: true});
  });
  fs.writeFileSync(path.join(root, ".mnemo-root"), "");
  const payload = {conversationId: crypto.randomUUID(), transcriptPath: path.join(root, "test.jsonl")};
  const rows = [];
  function turn(...items) {
    for (const item of items) rows.push({step_index: rows.length, status: "DONE", ...item});
    fs.writeFileSync(payload.transcriptPath, rows.map(r => JSON.stringify(r)).join("\n"));
    return agy.latestTurn(payload);
  }
  const save = (...items) => agy.appendTurn(root, payload, turn(...items));
  const history = () => fs.readdirSync(path.join(root, "conversations")).filter(n => n.endsWith("-antigravity.md"))
    .map(n => fs.readFileSync(path.join(root, "conversations", n), "utf8")).join("");
  const observations = () => fs.readFileSync(path.join(root, "memory/learned/observations.jsonl"), "utf8")
    .trim().split("\n").map(JSON.parse);
  return {root, payload, turn, save, history, observations};
}

const user = content => ({source:"USER_EXPLICIT", type:"USER_INPUT", content});
const model = content => ({source:"MODEL", type:"PLANNER_RESPONSE", content});
const wrap = s => "<USER_REQUEST>\n" + s + "\n</USER_REQUEST>\n<ADDITIONAL_METADATA>noise</ADDITIONAL_METADATA>\n<USER_SETTINGS_CHANGE>junk</USER_SETTINGS_CHANGE>";
const request = file => ({...model(), tool_calls:[{name:"edit_file", args:{Path:JSON.stringify(file)}}]});
const success = file => ({source:"MODEL", type:"GENERIC",
  content:"Created At: 2026-12-13\nCompleted At: 2026-12-13\nMade 1 replacement in " + file + " starting at line 1 (+1/-1 lines)."});

test("agy Stop records only confirmed edits for this answer and preserves steering", async t => {
  const f = fixture(t);
  const ok = path.join(f.root, "src", "a b.ts"), bad = path.join(f.root, "bad.ts"), outside = path.join(f.root, "..", "other.ts");
  await f.save(user(wrap("첫 요청")), request(ok), success(ok), user(wrap("추가 요청")),
    request(bad), {...success(bad), status:"ERROR"}, request(bad), success(ok),
    request(bad), {...success(bad), content:"Failed"}, request(outside), success(outside), model("답변"));
  const text = f.history();
  assert.doesNotMatch(text, /noise|USER_REQUEST|junk/);
  assert.match(text, /첫 요청[\s\S]+추가 요청[\s\S]+답변/);
  const [obs] = f.observations();
  assert.equal(obs.session, f.payload.conversationId);
  assert.equal(obs.turn_id, "12");
  assert.deepEqual(obs.files, ["src/a b.ts"]);
  const replay = await f.save();
  assert.deepEqual(replay.statuses, ["duplicate"]);
  assert.equal(f.history(), text);
  assert.equal(f.observations().length, 1);
  await f.save(user(wrap("첫 요청")), model("답변"));
  assert.deepEqual(f.observations().map(o => o.files), [["src/a b.ts"], []]);
  assert.equal(f.history().split("첫 요청").length - 1, 2);
});

test("agy preserves literal request tags and ignores unconfirmed tool calls", t => {
  const f = fixture(t);
  const prompt = "설명해 줘 <USER_REQUEST>본문</USER_REQUEST> <ADDITIONAL_METADATA>";
  const out = f.turn(user(prompt), request("uncertain.ts"), model("완료"));
  assert.equal(out.userText, prompt);
  assert.deepEqual(out.files, []);
});

test("agy associates a pathless creation result only with a single successful write", async t => {
  const f = fixture(t);
  const write = file => ({name:"write_file", args:{Path:JSON.stringify(path.join(f.root, file))}});
  const created = {source:"MODEL", type:"GENERIC", content:"Created At: today\nCompleted At: today\nCreated file."};
  await f.save(user(wrap("create")),
    {...model(), tool_calls:[write("a"), write("b")]}, created,
    {...model(), tool_calls:[write("failed")]}, {...created, status:"FAILED"},
    {...model(), tool_calls:[write("probe.ts")]}, created, model("done"));
  assert.deepEqual(f.observations()[0].files, ["probe.ts"]);
});

test("agy does not requeue already stored wrapped inputs and still recovers missed inputs", async t => {
  const f = fixture(t);
  const raw = wrap("already stored");
  const saved = store.record(f.root, "antigravity", f.payload.conversationId + ":user:0:" + raw, [{role:"User",text:raw}]);
  await store.storeRecords(f.root, [saved]);
  const result = await f.save(user(raw), model("old"), user(wrap("missed")), model("missed reply"),
    user(wrap("new")), model("new reply"));
  assert.equal(result.statuses.length, 3);
  assert.equal(f.history().split("already stored").length - 1, 1);
  assert.match(f.history(), /missed[\s\S]+new[\s\S]+new reply/);
});

test("agy honors a complete legacy leading marker but recovers truncated body", async t => {
  const f = fixture(t);
  const raw = wrap("old request");
  const old = [f.payload.conversationId, 1, raw, "old answer"].join("\0");
  const marker = "<!-- antigravity-turn:" + crypto.createHash("sha1").update(old).digest("hex") + " -->";
  const file = path.join(f.root, "conversations/2026-01-01-antigravity.md");
  fs.mkdirSync(path.dirname(file));
  fs.writeFileSync(file, marker + "\n## [12:00:00] User\n\n" + raw + "\n## [12:00:01] Assistant\n\nold answer\n");
  await f.save(user(raw), model("old answer"));
  assert.equal(f.history().split("old request").length - 1, 1);
  assert.equal(f.history().split("old answer").length - 1, 1);
  fs.writeFileSync(file, marker + "\n");
  await f.save();
  assert.match(f.history(), /old request[\s\S]+old answer/);
});

test("agy Stop fills in answers an earlier Stop missed for the same request, once and in order", async t => {
  const f = fixture(t);
  const notice = {source:"SYSTEM", type:"SYSTEM_MESSAGE", content:"background task finished"};
  await f.save(user(wrap("첫 질문")), model("첫 답"));
  await f.save(user(wrap("둘째 질문")), model("작업 1을 기다립니다"));
  // 두 번째 답의 Stop이 실행되지 않은 채 다음 답까지 진행됐다.
  await f.save(notice, {...model("파일을 보겠습니다"), tool_calls:[{name:"view_file"}]}, model("작업 2를 기다립니다"), notice,
    {...model("잘린 글"), truncated_fields:["content"]}, notice, model("모두 끝났습니다"));
  const text = f.history(), count = value => text.split(value).length - 1;
  assert.match(text, /첫 답[\s\S]+둘째 질문[\s\S]+작업 1을 기다립니다[\s\S]+작업 2를 기다립니다[\s\S]+모두 끝났습니다/);
  for (const value of ["첫 답", "둘째 질문", "작업 1을 기다립니다", "작업 2를 기다립니다", "모두 끝났습니다"]) assert.equal(count(value), 1, value);
  assert.doesNotMatch(text, /파일을 보겠습니다|잘린 글/);
  assert.equal(f.observations().length, 3);
  assert.deepEqual((await f.save()).statuses, ["duplicate"]);
  assert.equal(f.history(), text);
});

test("agy Stop leaves unsaved answers of earlier requests to the recovery tool", async t => {
  const f = fixture(t);
  f.turn(user(wrap("지난 질문")), model("지난 답"));
  await f.save(user(wrap("새 질문")), model("새 답"));
  assert.match(f.history(), /지난 질문[\s\S]+새 질문[\s\S]+새 답/);
  assert.doesNotMatch(f.history(), /지난 답/);
});
