#!/usr/bin/env node
"use strict";

// 플러그인을 설치하기 전이거나 저장에 실패한 OpenCode 대화를 원본 세션 파일에서 되살린다.
// 턴 판별과 저장 표식은 실시간 플러그인과 같은 readTurn을 쓰므로 다시 돌려도 두 번 저장하지 않는다.
//   node opencode-recover.cjs                          모든 프로젝트의 빠진 턴을 세기만 한다
//   node opencode-recover.cjs --project-root <경로> --dry-run
//   node opencode-recover.cjs --project-root <경로>     conversations/YYYY-MM-DD-opencode.md에 쓴다
// 관찰 로그는 쓰지 않는다. 지난 대화가 새 관찰로 쌓이면 정제 알림이 울린다.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { parseArgs } = require("node:util");
const { resolveRoot } = require("./mnemo-project-root.js");
const { completeMarker, storeRecords } = require("./mnemo-record-store.js");
const { disabled, isComplete, readTurn } = require("./opencode-turn.cjs");

// OpenCode는 모든 OS에서 XDG 경로를 쓴다.
const defaultDataDir = () => path.join(process.env.XDG_DATA_HOME || path.join(os.homedir(), ".local", "share"), "opencode");

function openStorage(dataDir) {
  const storage = path.join(dataDir, "storage");
  // minimal: 1.1.11의 JSON 파일 저장소만 읽는다 — 이 폴더가 없는 OpenCode 버전을 쓰게 되면 그 저장 방식을 추가한다
  for (const name of ["session", "message", "part"]) {
    if (!fs.existsSync(path.join(storage, name))) throw new Error(`OpenCode JSON storage not found: ${path.join(storage, name)}`);
  }
  const unreadable = new Set();
  const read = file => {
    try { return JSON.parse(fs.readFileSync(file, "utf8")); }
    catch { unreadable.add(file); return undefined; }
  };
  // 메시지와 조각의 ID는 만든 순서대로 커지므로 파일 이름 순서가 원래 순서다.
  const list = dir => !fs.existsSync(dir) ? [] : fs.readdirSync(dir).filter(name => name.endsWith(".json")).sort()
    .map(name => read(path.join(dir, name))).filter(value => value && typeof value === "object");
  const sessions = fs.readdirSync(path.join(storage, "session")).flatMap(name => list(path.join(storage, "session", name)))
    .filter(info => typeof info.id === "string" && typeof info.directory === "string" && !info.parentID);
  const byId = new Map(sessions.map(info => [info.id, info]));
  return {
    sessions, unreadable,
    messages: id => list(path.join(storage, "message", id)),
    // 플러그인이 받는 SDK와 같은 모양으로 돌려준다.
    client: {
      async get({ path: { id } }) { return { data: byId.get(id) }; },
      async message({ path: { id, messageID } }) {
        const file = path.join(storage, "message", id, `${messageID}.json`);
        return { data: fs.existsSync(file) ? { info: read(file), parts: list(path.join(storage, "part", messageID)) } : undefined };
      },
    },
  };
}

function savedPages(root) {
  const dir = path.join(root, "conversations");
  return !fs.existsSync(dir) ? [] : fs.readdirSync(dir).filter(name => name.endsWith("-opencode.md"))
    .map(name => fs.readFileSync(path.join(dir, name), "utf8"));
}

async function recover({ projectRoot, dryRun = false, dataDir = defaultDataDir() } = {}) {
  const store = openStorage(dataDir);
  const wanted = projectRoot && resolveRoot(projectRoot);
  if (projectRoot && !wanted) throw new Error(`Not a Mnemo project (needs .git or .mnemo-root): ${projectRoot}`);
  const projects = new Map();
  let unresolved = 0;
  for (const info of store.sessions) {
    const root = resolveRoot(info.directory);
    if (!root) { unresolved++; continue; }
    if (wanted && root !== wanted) continue;
    if (!projects.has(root)) projects.set(root, { root, sessions: 0, noText: 0, entries: [] });
    const project = projects.get(root);
    project.sessions++;
    for (const message of store.messages(info.id)) {
      if (!isComplete(message)) continue;
      const turn = await readTurn(store.client, info.directory, message, { root, now: new Date(message.time.completed) });
      if (turn) project.entries.push(turn.entry);
      else project.noText++;
    }
  }
  const results = [];
  for (const { root, sessions, noText, entries } of projects.values()) {
    const pages = savedPages(root);
    const missing = entries.filter(entry => !pages.some(text => completeMarker(text, entry)))
      .sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
    const result = { root, sessions, found: entries.length, missing: missing.length, noText, saved: 0, error: "",
      days: [...new Set(missing.map(entry => entry.date))].sort() };
    // 프로젝트를 지정하지 않으면 여러 저장소를 한꺼번에 고치게 되므로 세기만 한다.
    if (wanted && !dryRun && missing.length) {
      const stored = await storeRecords(root, missing);
      result.saved = stored.statuses.filter(status => status === "saved").length;
      result.error = stored.error;
    }
    results.push(result);
  }
  return { projects: results, unresolved, unreadable: store.unreadable.size };
}

async function main() {
  const { values } = parseArgs({ options: {
    "project-root": { type: "string" }, "data-dir": { type: "string" }, "dry-run": { type: "boolean", default: false },
  } });
  if (disabled()) { console.log("[opencode-recover] MNEMO_DISABLE is set; nothing was read"); return; }
  const projectRoot = values["project-root"] && path.resolve(values["project-root"]);
  const preview = values["dry-run"] || !projectRoot;
  const result = await recover({ projectRoot, dryRun: preview, dataDir: values["data-dir"] && path.resolve(values["data-dir"]) });
  for (const item of result.projects) {
    console.log(`${preview ? "[dry-run] " : ""}${item.root}: sessions=${item.sessions} turns=${item.found} missing=${item.missing} ` +
      `saved=${item.saved} no_text=${item.noText} dates=${item.days.join(",") || "(none)"}`);
    if (item.error) { console.error(`[opencode-recover] ${item.error}`); process.exitCode = 1; }
  }
  if (!result.projects.length) console.log("[opencode-recover] no OpenCode sessions for this project");
  if (!projectRoot) console.log("[opencode-recover] preview only; pass --project-root <path> to write one project");
  if (result.unresolved) console.log(`[opencode-recover] sessions whose folder is gone or not a project: ${result.unresolved}`);
  if (result.unreadable) console.error(`[opencode-recover] unreadable source files skipped: ${result.unreadable}`);
}

if (require.main === module) {
  main().catch(error => { console.error(`[opencode-recover] ${error.message}`); process.exitCode = 1; });
}
module.exports = { recover };
