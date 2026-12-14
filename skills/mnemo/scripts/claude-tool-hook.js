"use strict";

// 두 설치기에서 같은 조건을 쓴다. 셸에서 이미 건너뛰는 정확한 이름만 제외한다.
// 허용 목록을 쓰면 새 도구와 MCP의 관찰이 끊긴다.
const toolUseMatcher = "^(?!(?:Glob|Grep|Read|LS|TaskCreate|TaskUpdate|TaskGet|TaskList|TaskOutput|TeamCreate|TeamDelete|SendMessage)$).*";

const fs = require("node:fs");
const path = require("node:path");

const mnemoHooks = [
  ["SessionStart", "reconcile-conversations", ""],
  ["UserPromptSubmit", "save-conversation", ".*"],
  ["PostToolUse", "save-tool-use", toolUseMatcher],
  ["Stop", "save-response", ""],
];

function readJsonObject(file) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
  try {
    const value = JSON.parse(text.replace(/^\uFEFF/, ""));
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch {
    // JSON.parse 오류에는 개인 설정의 일부가 포함될 수 있다.
  }
  throw new Error("Invalid JSON object in " + file + ". File left unchanged.");
}

function commandFor(dir, script, extension) {
  const file = dir.replace(/\\/g, "/") + "/" + script + "." + extension;
  const runner = { sh: "bash", ps1: "powershell -NoProfile -ExecutionPolicy Bypass -File", js: "node" };
  return runner[extension] + ' "' + file + '"';
}

// 설치기가 이 디렉터리에 생성한 명령만 소유한다. 플랫폼 전환 전 명령도 같은 대상이다.
function ownsHook(dir, script) {
  const extensions = script === "orchestrator-detector" ? ["js"] : ["sh", "ps1"];
  const commands = new Set(extensions.map(ext => commandFor(dir, script, ext)));
  return hook => (hook.type == null || hook.type === "command") &&
    typeof hook.command === "string" && commands.has(hook.command.trim().replace(/\\/g, "/"));
}

function syncHooks(settings, dir, definitions, mode) {
  const events = settings.hooks ?? {};
  if (typeof events !== "object" || Array.isArray(events)) throw new Error("Invalid hooks object");
  for (const [event, script, matcher] of definitions) {
    const owns = ownsHook(dir, script);
    const result = [];
    let inserted = false;
    function insert() {
      if (inserted || mode === "--uninstall") return;
      const ext = script === "orchestrator-detector" ? "js" : mode === "--windows" ? "ps1" : "sh";
      const command = commandFor(dir, script, ext);
      // 기본 30초로는 시스템 부하가 큰 경우 기록을 놓칠 수 있다.
      result.push({ matcher, hooks: [{ type: "command", command, timeout: 60 }] });
      inserted = true;
    }
    // 유지할 명령의 순서와 기존 matcher를 보존하고, 관리 명령만 별도 그룹으로 옮긴다.
    for (const group of events[event] ?? []) {
      const hooks = group.hooks ?? [group];
      const others = hooks.filter(hook => !owns(hook));
      if (others.length === hooks.length) {
        result.push(group);
        continue;
      }
      insert();
      if (others.length) result.push({ ...group, hooks: others });
    }
    insert();
    if (result.length) events[event] = result;
    else delete events[event];
  }
  if (Object.keys(events).length) settings.hooks = events;
  else delete settings.hooks;
}

function verifyMnemoHooks(settings, dir, windows) {
  let issues = 0;
  for (const [event, script, matcher] of mnemoHooks) {
    const owns = ownsHook(dir, script);
    const matches = (settings.hooks?.[event] ?? []).flatMap(group =>
      (group.hooks ?? [group]).filter(owns).map(hook => ({ matcher: group.matcher, hook })));
    const expected = commandFor(dir, script, windows ? "ps1" : "sh");
    if (matches.length !== 1 || matches[0].matcher !== matcher ||
        matches[0].hook.type !== "command" || matches[0].hook.command !== expected) {
      console.log("      DRIFT " + event + " " + script + " missing, duplicate or incorrect command/matcher");
      issues++;
    } else {
      console.log("      ✅ " + event + " → " + script);
    }
  }
  return issues;
}

// 기본 설치기와 단독 Mnemo 제거가 같은 설정 백업을 사용한다.
function restoreNativeMemory(settings, settingsPath) {
  const file = path.join(path.dirname(settingsPath), ".mnemo-native-memory.json");
  if (!fs.existsSync(file)) return;
  const previous = readJsonObject(file);
  if (typeof previous.present !== "boolean" || (previous.present && !("value" in previous))) {
    throw new Error("Invalid memory preference backup in " + file);
  }
  if (settings.autoMemoryEnabled === false) {
    if (previous.present) settings.autoMemoryEnabled = previous.value;
    else delete settings.autoMemoryEnabled;
  }
  return file;
}

module.exports = { mnemoHooks, readJsonObject, syncHooks, verifyMnemoHooks, restoreNativeMemory };
