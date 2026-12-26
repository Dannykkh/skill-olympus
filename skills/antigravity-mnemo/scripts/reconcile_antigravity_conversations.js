#!/usr/bin/env node
"use strict";

// 저장하지 못한 Antigravity(agy) 대화를 ~/.gemini/antigravity-cli 원본에서 되살린다.
//   node reconcile_antigravity_conversations.js                        모든 프로젝트의 최근 7일을 세기만 한다
//   node reconcile_antigravity_conversations.js --project-root <경로> [--days N | --all] [--dry-run]
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { fileURLToPath } = require("node:url");
const shared = name => {
  const local = path.join(__dirname, "../hooks", name);
  return require(fs.existsSync(local) ? local : path.join(__dirname, "../../../hooks", name));
};
const { recover, sourceUnavailable, start } = shared("mnemo-recover.js");
const { resolveAntigravity } = shared("mnemo-project-root.js");
const { recoveryItems } = require("../hooks/save-turn.js");

// 대화 기록에는 작업 폴더가 없고 요약 DB에만 있다.
function readSummaries(file) {
  if (!fs.existsSync(file)) throw sourceUnavailable(`Antigravity conversation summaries not found: ${file}`);
  // node:sqlite는 처음 부를 때 실험 기능 경고를 낸다. 세션 시작 훅의 오류 기록에 섞이지 않게 이 경고만 뺀다.
  const emit = process.emitWarning;
  process.emitWarning = (warning, ...rest) => /SQLite/.test(String(warning)) ? undefined : emit.call(process, warning, ...rest);
  let DatabaseSync;
  try { ({ DatabaseSync } = require("node:sqlite")); }
  catch { throw sourceUnavailable("Reading Antigravity conversations needs Node.js 22.13 or later (node:sqlite)"); }
  finally { process.emitWarning = emit; }
  let db;
  try {
    db = new DatabaseSync(file, { readOnly: true, timeout: 1000 });
    return db.prepare("SELECT conversation_id AS id, workspace_uris AS folders, parent_conversation_id AS parent FROM conversation_summaries").all();
  } catch (error) {
    // agy가 쓰는 중이면 다음 세션 시작에 다시 본다. 형식이 바뀐 오류는 알아채야 하므로 그대로 던진다.
    if (/locked|busy/i.test(error.message)) throw sourceUnavailable(`Antigravity conversation summaries are in use: ${file}`);
    throw error;
  } finally { db?.close(); }
}

function workspaceFolders(value) {
  let uris;
  try { uris = JSON.parse(value); } catch { uris = String(value || "").split(","); }
  return [uris].flat().flatMap(uri => { try { return [fileURLToPath(uri)]; } catch { return []; } });
}

function loadSources(home = process.env.ANTIGRAVITY_HOME || path.join(os.homedir(), ".gemini")) {
  const base = path.join(home, "antigravity-cli");
  return readSummaries(path.join(base, "conversation_summaries.db")).flatMap(({ id, folders, parent }) => {
    // transcript.jsonl은 긴 본문이 잘려 있어 전체본만 쓴다.
    const file = path.join(base, "brain", id, ".system_generated", "logs", "transcript_full.jsonl");
    const stat = fs.statSync(file, { throwIfNoEntry: false });
    if (!stat || parent) return []; // 하위 대화는 훅도 저장하지 않는다.
    const workspacePaths = workspaceFolders(folders);
    return [{ mtimeMs: stat.mtimeMs, folders: workspacePaths, root: () => resolveAntigravity({ workspacePaths }),
      read: root => recoveryItems(root, { conversationId: id, transcriptPath: file }) }];
  });
}

if (require.main === module) start({ runtime: "antigravity", label: "antigravity-recover", loadSources });
module.exports = { loadSources, recover: options => recover({ ...options, runtime: "antigravity", sources: loadSources(options.home) }) };
