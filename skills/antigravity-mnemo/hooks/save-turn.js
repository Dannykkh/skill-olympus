#!/usr/bin/env node
"use strict";

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ALLOW = { decision: "allow" };

function enabled() {
  return !/^(?:1|true|yes)$/i.test(process.env.MNEMO_DISABLE || "");
}

function readPayload() {
  const input = fs.readFileSync(0, "utf8").trim();
  return input ? JSON.parse(input) : {};
}

// The installed adapter carries the same helper as Claude, Codex and Grok.
const rootHelper = fs.existsSync(path.join(__dirname, "mnemo-project-root.js"))
  ? path.join(__dirname, "mnemo-project-root.js")
  : path.join(__dirname, "../../../hooks/mnemo-project-root.js");
const { resolveAntigravity: resolveProjectRoot } = require(rootHelper);

function redact(value) {
  return String(value || "").replace(/<private>[\s\S]*?<\/private>/gi, "[PRIVATE]").trim();
}

function textFrom(value, depth = 0) {
  if (depth > 5 || value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map((item) => textFrom(item, depth + 1)).filter(Boolean).join("\n");
  if (typeof value !== "object") return "";
  for (const key of ["text", "content", "message", "response", "output", "value"]) {
    if (Object.prototype.hasOwnProperty.call(value, key)) {
      const found = textFrom(value[key], depth + 1);
      if (found) return found;
    }
  }
  return "";
}

function readTranscript(transcriptPath) {
  if (!transcriptPath || !fs.existsSync(transcriptPath)) return [];
  return fs.readFileSync(transcriptPath, "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      try { return JSON.parse(line); } catch { return null; }
    })
    .filter(Boolean)
    .map((record, index) => ({ ...(record.step || record), __index: index }));
}

function isUserRecord(record) {
  const source = String(record.source || record.role || "").toUpperCase();
  const type = String(record.type || "").toUpperCase();
  return source === "USER" || source === "USER_EXPLICIT" || type === "USER_INPUT";
}

function isModelRecord(record) {
  const source = String(record.source || record.role || "").toUpperCase();
  const type = String(record.type || "").toUpperCase();
  if (source === "ASSISTANT") return true;
  if (source !== "MODEL") return false;
  if (type === "GENERIC") return false;
  return !/(?:TOOL|COMMAND|FUNCTION|THOUGHT|REASONING)/.test(type);
}

function recordOrder(record) {
  const raw = record.step_index ?? record.stepIndex ?? record.index ?? record.__index;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : record.__index;
}

function requestText(raw) {
  const envelope = /^<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>\s*<(?:ADDITIONAL_METADATA|USER_SETTINGS_CHANGE)>/.exec(raw);
  return envelope ? envelope[1].trim() : raw;
}

function legacyMarker(payload, order, user, answer = "") {
  const identity = [payload.conversationId || "unknown", order, user, answer].join("\0");
  return `<!-- antigravity-turn:${crypto.createHash("sha1").update(identity).digest("hex")} -->`;
}

// A completed tool request alone is not proof of a successful edit. Match its
// path against the following agy 1.5.30 result, never the model's prose.
function confirmedEdit(previous, result) {
  if (previous?.type !== "PLANNER_RESPONSE" || previous.status !== "DONE" ||
      result.type !== "GENERIC" || result.source !== "MODEL" || result.status !== "DONE") return null;
  if (!Array.isArray(previous.tool_calls)) return null;
  const output = textFrom(result.content).trim()
    .replace(/^Created [Aa]t: [^\r\n]+\r?\nCompleted [Aa]t: [^\r\n]+\r?\n/, "");
  const edited = /^Made [1-9]\d* replacements? in ([^\r\n]+) starting at line \d+ \(\+\d+\/-\d+ lines?\)\.$/.exec(output);
  // The creation result contains no path. Multiple calls are ambiguous.
  const created = output === "Created file." && previous.tool_calls.length === 1;
  if (!edited && !created) return null;
  for (const call of previous.tool_calls) {
    if (call?.name !== (created ? "write_file" : "edit_file")) continue;
    let file = call.args?.Path;
    if (typeof file !== "string" || !file) continue;
    if (file.startsWith('"')) {
      try { file = JSON.parse(file); } catch { continue; }
    }
    if (typeof file !== "string" || !file || /[\r\n\0]/.test(file)) continue;
    if (created || path.relative(file, edited[1]) === "") return file;
  }
  return null;
}

// Keep previous envelope text solely for confirming old records. It must not
// appear in a new journal entry or serialized extraction result.
const priorInputs = new WeakMap();
function latestTurn(payload) {
  const records = readTranscript(payload.transcriptPath);
  const users = [], files = new Set();
  let user, assistant;
  for (const [index, step] of records.entries()) {
    const order = recordOrder(step);
    if (isUserRecord(step)) {
      const raw = redact(textFrom(step.content ?? step.message ?? step));
      const content = requestText(raw);
      if (!content) continue;
      // Steering before the answer belongs to the same turn.
      if (assistant) files.clear();
      assistant = null;
      user = { content, order, aliases: [legacyMarker(payload, order, content)] };
      if (content !== raw) priorInputs.set(user, { content: raw, aliases: [legacyMarker(payload, order, raw)] });
      users.push(user);
    } else if (user && order >= user.order) {
      const file = confirmedEdit(records[index - 1], step);
      if (file) files.add(file);
      if (!isModelRecord(step)) continue;
      const content = redact(textFrom(step.content ?? step.message));
      if (!content) continue;
      user.aliases.push(legacyMarker(payload, order, user.content, content));
      const prior = priorInputs.get(user);
      if (prior) prior.aliases.push(legacyMarker(payload, order, prior.content, content));
      assistant = { content, order, id: step.step_index ?? step.stepIndex ?? step.index };
    }
  }
  const userText = user?.content || requestText(redact(payload.prompt || payload.userPrompt || ""));
  const assistantText = assistant?.content || redact(payload.promptResponse || payload.response || "");
  return { userText, assistantText, order: assistant?.order ?? user?.order ?? -1, users,
    turnId: String(assistant?.id ?? ""), files: [...files] };
}

function ensureFile(filePath, content) {
  if (fs.existsSync(filePath)) return;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, "utf8");
}

function ensureScaffold(root, date) {
  ensureFile(path.join(root, ".mnemo-root"), "");
  const project = path.basename(root);
  const splitCategories = new Set(["architecture", "patterns", "tools", "gotchas"]
    .filter(category => fs.existsSync(path.join(root, "memory", category, "index.md"))));
  // Preserve split canonical files and route a newly created root index to them.
  const ensureScaffoldFile = (filePath, content) => {
    if (path.basename(filePath) === "MEMORY.md") {
      for (const category of splitCategories) {
        content = content.replaceAll(`memory/${category}.md`, `memory/${category}/index.md`);
      }
    } else if (splitCategories.has(path.basename(filePath, ".md"))) return;
    ensureFile(filePath, content);
  };
  ensureScaffoldFile(path.join(root, "MEMORY.md"), `# MEMORY.md - 프로젝트 장기기억\n\n## 프로젝트 목표\n\n| 목표 | 상태 |\n|------|------|\n| ${project} 핵심 작업 추적 | 진행 중 |\n\n## 키워드 인덱스\n\n| 키워드 | 상세 파일 |\n|--------|-----------|\n| 프로젝트, 생성일 | #meta |\n\n## architecture/\n- [memory/architecture.md](memory/architecture.md)\n\n## patterns/\n- [memory/patterns.md](memory/patterns.md)\n\n## tools/\n- [memory/tools.md](memory/tools.md)\n\n## gotchas/\n- [memory/gotchas.md](memory/gotchas.md)\n\n## meta/\n- **프로젝트**: ${project}\n- **생성일**: ${date}\n- **마지막 업데이트**: ${date}\n`);
  const memoryDir = path.join(root, "memory");
  ensureScaffoldFile(path.join(memoryDir, "architecture.md"), "# Architecture - 설계 결정\n\n---\n");
  ensureScaffoldFile(path.join(memoryDir, "patterns.md"), "# Patterns - 작업 패턴, 워크플로우\n\n---\n");
  ensureScaffoldFile(path.join(memoryDir, "tools.md"), "# Tools - 외부 도구, 라이브러리\n\n---\n");
  ensureScaffoldFile(path.join(memoryDir, "gotchas.md"), "# Gotchas - 주의사항, 함정\n\n---\n");
}

const sharedStore = fs.existsSync(path.join(__dirname, 'mnemo-record-store.js'))
  ? path.join(__dirname, 'mnemo-record-store.js') : path.resolve(__dirname, '../../../hooks/mnemo-record-store.js');
const { record, storeRecords, completeMarker, unquotedMarkers, observeTurn } = require(sharedStore);

function unrecordedInputs(root, conversation, users) {
  const pending = new Set(), markers = new Map();
  for (const user of users) {
    if (!user.content) continue;
    const make = input => record(root, "antigravity", `${conversation}:user:${user.order}:${input.content}`,
      [{role: "User", text: input.content}], {aliases: input.aliases || []});
    const entry = make(user);
    pending.add(entry);
    const previous = priorInputs.get(user);
    for (const item of previous ? [entry, make(previous)] : [entry]) {
      for (const marker of [item.marker, ...item.aliases]) markers.set(marker, {entry, item});
    }
  }
  // Avoid re-queuing the entire transcript on every Stop. A partial marker
  // never counts as saved. The journal rechecks new work under its write lock.
  const dir = path.join(root, "conversations");
  if (fs.existsSync(dir)) {
    for (const name of fs.readdirSync(dir)) {
      if (!pending.size) break;
      if (!name.endsWith("-antigravity.md")) continue;
      let text;
      try { text = fs.readFileSync(path.join(dir, name), "utf8"); }
      catch { continue; } // A locked file still needs the normal pending path.
      const hits = text.matchAll(/<!-- (?:mnemo-antigravity-event|antigravity-turn):[a-f0-9]+ -->/g);
      for (const hit of unquotedMarkers(text, hits)) {
        const match = markers.get(hit[0]);
        if (match && pending.has(match.entry) && completeMarker(text, match.item, hit)) pending.delete(match.entry);
      }
    }
  }
  return [...pending];
}

async function appendTurn(root, payload, turn) {
  if (!turn.userText && !turn.assistantText) return {statuses:[]};
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  ensureScaffold(root, date);
  const conversation = payload.conversationId || payload.transcriptPath || 'unknown';
  const users = turn.users?.length ? turn.users : [{content:turn.userText,order:turn.order,aliases:[]}];
  const entries = unrecordedInputs(root, conversation, users);
  if (turn.assistantText) {
    const aliases = [legacyMarker(payload, turn.order, turn.userText, turn.assistantText)];
    const prior = priorInputs.get(users.at(-1));
    if (prior) aliases.push(legacyMarker(payload, turn.order, prior.content, turn.assistantText));
    const entry = record(root, "antigravity", `${conversation}:assistant:${turn.order}:${turn.assistantText}`,
      [{role: "Assistant", text: turn.assistantText}], {aliases});
    observeTurn(root, entry, {session: payload.conversationId, turnId: turn.turnId, files: turn.files});
    entries.push(entry);
  }
  const result = await storeRecords(root,entries);
  if (result.error) logFailure(root,new Error(result.error));
  return result;
}

function logFailure(root, error) {
  try {
    if (!root) return;
    const logDir = path.join(root, ".claude");
    fs.mkdirSync(logDir, { recursive: true });
    fs.appendFileSync(
      path.join(logDir, "mnemo-errors.log"),
      `[${new Date().toISOString()}] [antigravity-mnemo/save-turn] ${error.message || error}\n`,
      "utf8",
    );
  } catch {
    // The Stop hook must remain fail-open.
  }
}

async function main() {
  let root = null;
  try {
    if (enabled()) {
      const payload = readPayload();
      root = resolveProjectRoot(payload);
      if (root) await appendTurn(root, payload, latestTurn(payload));
    }
  } catch (error) {
    logFailure(root, error);
    console.error(`[antigravity-mnemo] ${error.message || error}`);
  }
  process.stdout.write(JSON.stringify(ALLOW));
}

// 메모리 정제가 필요하면 카탈로그의 source-only memory-distill 모듈을 직접 읽어 실행한다.
if (require.main === module) main();

module.exports = {
  appendTurn,
  latestTurn,
  redact,
  resolveProjectRoot,
};
