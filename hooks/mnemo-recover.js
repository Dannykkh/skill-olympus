#!/usr/bin/env node
"use strict";

// Antigravity와 Grok의 지난 대화를 원본 세션에서 되살리는 공통 절차.
// 원본 해석과 저장 표식은 각 어댑터의 실시간 훅 함수가 만들고, 여기서는 이미 저장된 것을 가려내
// 빠진 것만 원래 날짜의 파일에 쓴다. 관찰 로그는 쓰지 않는다(지난 대화가 정제 알림을 울린다).
const fs = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");
const { resolveRoot } = require("./mnemo-project-root.js");
const { storeRecords } = require("./mnemo-record-store.js");

const DAY = 86400000;
const disabled = () => /^(?:1|true|yes)$/i.test(process.env.MNEMO_DISABLE || "");
const plain = text => text.replace(/\s+/g, " ").trim();
// 줄 경계를 살려 둔다. 짧은 답이 다른 문장의 일부와 우연히 맞는 것을 막는다.
const lines = text => `\n${text.split("\n").map(plain).filter(Boolean).join("\n")}\n`;

function savedPages(root, runtime) {
  const dir = path.join(root, "conversations");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(name => /^\d{4}-\d{2}-\d{2}-/.test(name) && name.endsWith(`-${runtime}.md`))
    .map(name => ({ date: name.slice(0, 10), text: fs.readFileSync(path.join(dir, name), "utf8") }));
}

// 표식이 없던 시절의 기록은 본문으로만 알아볼 수 있다. 같은 문장("계속")이 여러 번 나오므로
// 저장된 본문 하나는 원본 하나만 맡고, 표식으로 이미 짝을 찾은 본문은 후보에서 뺀다.
// 초기 agy 훅은 한 턴의 여러 답을 이어 붙여 저장했으므로 그 시절의 답은 joined에도 모은다.
function savedBodies(pages, claimed) {
  const bodies = new Map(), joined = [];
  for (const { date, text } of pages) {
    const heads = [...text.matchAll(/^## \[[\d:]+\] (User|Assistant)[ \t]*\r?$/gm)];
    heads.forEach((head, i) => {
      const section = text.slice(head.index + head[0].length, heads[i + 1]?.index ?? text.length);
      const mark = /<!-- (?:mnemo-[a-z]+-event|grok-event|antigravity-turn):[a-f0-9]+ -->/.exec(section);
      // 지금 표식은 본문 뒤에, 옛 표식은 본문 앞에 붙는다. 뒤따라 나온 옛 표식은 다음 기록의 것이다.
      const own = mark?.[0].startsWith("<!-- mnemo-") ? mark[0] : "";
      if (claimed.has(own)) return;
      const body = mark ? section.slice(0, mark.index) : section;
      if (head[1] === "Assistant" && !own) joined.push({ date, text: lines(body) });
      const key = `${head[1]}\0${plain(body)}`;
      if (!bodies.has(key)) bodies.set(key, []);
      bodies.get(key).push(date);
    });
  }
  return { bodies, joined };
}

// item.versions[0]이 지금 형식의 레코드이고, 나머지는 예전 형식으로 저장됐을 수 있는 같은 턴이다.
function missingItems(pages, items) {
  const present = new Set();
  for (const { text } of pages) for (const hit of text.matchAll(/<!-- [a-z-]+:[a-f0-9]+ -->/g)) present.add(hit[0]);
  const claimed = new Set();
  const rest = items.filter(({ versions }) => {
    // 표식이 있으면 본문이 달라도 저장된 것으로 본다. 다시 쓰면 같은 턴이 두 벌이 된다.
    const marks = versions.flatMap(entry => [entry.marker, ...entry.aliases]).filter(mark => present.has(mark));
    for (const mark of marks) claimed.add(mark);
    return !marks.length;
  });
  const { bodies, joined } = savedBodies(pages, claimed);
  return rest.filter(({ versions }) => {
    // 자정을 넘겨 저장된 경우까지 하루 차이를 허용한다.
    const near = date => Math.abs(Date.parse(date) - Date.parse(versions[0].date)) <= DAY;
    for (const { parts: [part] } of versions) {
      const dates = bodies.get(`${part.role}\0${plain(part.text)}`) || [];
      const at = dates.findIndex(near);
      if (at >= 0) { dates.splice(at, 1); return false; }
      if (part.role === "Assistant" && joined.some(({ date, text }) => near(date) && text.includes(lines(part.text)))) return false;
    }
    return true;
  });
}

const contains = (root, folder) => {
  const rel = path.relative(root, folder);
  return !rel || (rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel));
};
const realFolder = folder => { try { return fs.realpathSync.native(folder); } catch { return null; } };

// sources: { folders, mtimeMs, root(), read(root) -> { items, skipped } }
async function recover({ runtime, sources, projectRoot, days, dryRun = false, now = Date.now() }) {
  const wanted = projectRoot && resolveRoot(projectRoot);
  if (projectRoot && !wanted) throw new Error(`Not a Mnemo project (needs .git or .mnemo-root): ${projectRoot}`);
  const today = new Date(now);
  const since = days ? new Date(today.getFullYear(), today.getMonth(), today.getDate() - days + 1).getTime() : 0;
  const roots = new Map(), projects = new Map();
  let unresolved = 0;
  for (const source of sources) {
    if (source.mtimeMs < since) continue;
    const key = source.folders.join("\0");
    if (!roots.has(key)) {
      // 저장 위치 검사는 기록 폴더 전체를 훑어 느리므로, 다른 프로젝트의 폴더는 먼저 걸러낸다.
      const real = source.folders.map(realFolder).filter(Boolean);
      roots.set(key, !real.length ? null : wanted && !real.some(folder => contains(wanted, folder)) ? false
        : wanted && real.length === 1 && real[0] === wanted ? wanted : source.root());
    }
    const root = roots.get(key);
    if (root === null) unresolved++;
    if (!root || (wanted && root !== wanted)) continue;
    if (!projects.has(root)) projects.set(root, { root, sessions: 0, skipped: 0, items: [] });
    const project = projects.get(root), { items, skipped } = source.read(root);
    project.sessions++;
    project.skipped += skipped;
    for (const item of items) project.items.push(item);
  }
  const results = [];
  for (const { root, sessions, skipped, items } of projects.values()) {
    const inRange = ({ versions: [entry] }) => Date.parse(entry.queuedAt) >= since;
    const missing = missingItems(savedPages(root, runtime), items).filter(inRange).map(({ versions: [entry] }) => entry)
      .sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
    const count = role => missing.filter(entry => entry.parts[0].role === role).length;
    const result = { root, sessions, skipped, found: items.filter(inRange).length, missing: missing.length,
      users: count("User"), answers: count("Assistant"), saved: 0, error: "", dates: [...new Set(missing.map(entry => entry.date))].sort() };
    // 프로젝트를 지정하지 않으면 여러 저장소를 한꺼번에 고치게 되므로 세기만 한다.
    if (wanted && !dryRun && missing.length) {
      const stored = await storeRecords(root, missing);
      result.saved = stored.statuses.filter(status => status === "saved").length;
      result.error = stored.error;
    }
    results.push(result);
  }
  return { projects: results, unresolved };
}

// 인수는 Claude·Codex 복구 도구와 같다: 기본은 최근 7일, --days N 또는 --all로 넓힌다.
async function runCli({ runtime, label, loadSources }) {
  const { values } = parseArgs({ options: { "project-root": { type: "string" }, days: { type: "string" },
    all: { type: "boolean", default: false }, "dry-run": { type: "boolean", default: false }, quiet: { type: "boolean", default: false } } });
  const quiet = values.quiet, say = quiet ? () => {} : line => console.log(line);
  if (disabled()) { say(`[${label}] MNEMO_DISABLE is set; nothing was read`); return; }
  const days = values.all ? 0 : Number(values.days ?? 7);
  if (!values.all && (!Number.isInteger(days) || days < 1)) throw new Error("--days must be a positive integer");
  let sources;
  try { sources = loadSources(); }
  catch (error) {
    // 세션 시작 때는 CLI가 없거나 이 Node로 원본을 못 읽어도 매번 오류를 남기지 않는다.
    if (quiet && error.code === "MNEMO_SOURCE_UNAVAILABLE") return;
    throw error;
  }
  const projectRoot = values["project-root"] && path.resolve(values["project-root"]);
  const preview = values["dry-run"] || !projectRoot;
  const result = await recover({ runtime, sources, projectRoot, days, dryRun: preview });
  for (const item of result.projects) {
    say(`${preview ? "[dry-run] " : ""}${item.root}: sessions=${item.sessions} records=${item.found} missing=${item.missing} ` +
      `(user=${item.users} assistant=${item.answers}) saved=${item.saved} skipped=${item.skipped} dates=${item.dates.join(",") || "(none)"}`);
    if (item.error) { console.error(`[${label}] ${item.error}`); process.exitCode = 1; }
  }
  if (!result.projects.length) say(`[${label}] no sessions in this period`);
  if (!projectRoot) say(`[${label}] preview only; pass --project-root <path> to write one project`);
  if (result.unresolved) say(`[${label}] sessions whose folder is unknown, gone or not a project: ${result.unresolved}`);
}

function sourceUnavailable(message) {
  return Object.assign(new Error(message), { code: "MNEMO_SOURCE_UNAVAILABLE" });
}

function start(options) {
  runCli(options).catch(error => { console.error(`[${options.label}] ${error.message}`); process.exitCode = 1; });
}
module.exports = { recover, missingItems, sourceUnavailable, start };
