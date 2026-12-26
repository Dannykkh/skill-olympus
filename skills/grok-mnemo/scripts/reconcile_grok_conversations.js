#!/usr/bin/env node
"use strict";

// 저장하지 못한 Grok 대화를 ~/.grok/sessions 원본에서 되살린다.
//   node reconcile_grok_conversations.js                               모든 프로젝트의 최근 7일을 세기만 한다
//   node reconcile_grok_conversations.js --project-root <경로> [--days N | --all] [--dry-run]
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const shared = name => {
  const local = path.join(__dirname, "../hooks", name);
  return require(fs.existsSync(local) ? local : path.join(__dirname, "../../../hooks", name));
};
const { recover, sourceUnavailable, start } = shared("mnemo-recover.js");
const { resolveGrok } = shared("mnemo-project-root.js");
const { eventKey, eventRecord, promptText } = require("../hooks/append-event.js");

// updates.jsonl에서 턴을 읽는다. 입력 조각에는 요청 번호가 없어 같은 턴의 turn_completed에서 얻는다.
function readTurns(file) {
  const turns = [];
  let user = "", answer = "", askedAt = 0, afterTool = false;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    let row;
    try { row = JSON.parse(line); } catch { continue; } // 쓰는 중인 마지막 줄
    const update = row?.params?.update, text = update?.content?.text || "", at = row?.timestamp * 1000;
    if (update?.sessionUpdate === "user_message_chunk") { user += text; askedAt ||= at; }
    else if (update?.sessionUpdate === "agent_message_chunk") {
      // 도구를 부르기 전의 안내 문장은 답이 아니다. 훅도 마지막 메시지만 받는다.
      if (afterTool) answer = "";
      afterTool = false;
      answer += text;
    } else if (["tool_call", "agent_thought_chunk"].includes(update?.sessionUpdate)) afterTool = true;
    else if (update?.sessionUpdate === "turn_completed") {
      turns.push({ id: update.prompt_id, user, askedAt: askedAt || at, answeredAt: at,
        answer: update.stop_reason === "end_turn" ? answer : "" });
      user = answer = "";
      askedAt = 0;
      afterTool = false;
    }
  }
  return turns;
}

function readSession(root, sessionId, file) {
  const items = [];
  let skipped = 0;
  for (const turn of readTurns(file)) {
    if (!turn.id) { skipped++; continue; }
    for (const [role, text, at] of [["User", promptText(turn.user), turn.askedAt], ["Assistant", turn.answer, turn.answeredAt]]) {
      const entry = eventRecord(root, eventKey(sessionId, role, `promptId:${turn.id}`), role, text, new Date(at));
      if (entry.parts.length) items.push({ versions: [entry] });
    }
  }
  return { items, skipped };
}

function loadSources(home = process.env.GROK_HOME || path.join(os.homedir(), ".grok")) {
  const base = path.join(home, "sessions");
  if (!fs.existsSync(base)) throw sourceUnavailable(`Grok sessions not found: ${base}`);
  const sources = [];
  for (const group of fs.readdirSync(base, { withFileTypes: true }).filter(entry => entry.isDirectory())) {
    for (const name of fs.readdirSync(path.join(base, group.name))) {
      const file = path.join(base, group.name, name, "updates.jsonl");
      const stat = fs.statSync(file, { throwIfNoEntry: false });
      if (!stat) continue;
      // 폴더와 하위 세션 여부는 요약 파일에 있다. 기간 밖의 세션은 이 파일도 열지 않는다.
      let info;
      const summary = () => {
        if (!info) try { info = JSON.parse(fs.readFileSync(path.join(path.dirname(file), "summary.json"), "utf8")); } catch { info = {}; }
        return info;
      };
      sources.push({ mtimeMs: stat.mtimeMs,
        // 훅은 하위 에이전트의 대화를 저장하지 않는다.
        get folders() { return summary().session_kind === "subagent" || !summary().info?.cwd ? [] : [summary().info.cwd]; },
        root: () => resolveGrok({ workspaceRoot: summary().info.cwd }),
        read: root => readSession(root, summary().info.id || name, file) });
    }
  }
  return sources;
}

if (require.main === module) start({ runtime: "grok", label: "grok-recover", loadSources });
module.exports = { loadSources, recover: options => recover({ ...options, runtime: "grok", sources: loadSources(options.home) }) };
