#!/usr/bin/env node
const fs = require("fs");
const os = require("os");
const path = require("path");
const cp = require("child_process");
const readline = require("node:readline");
const { validatePath } = require(fs.existsSync(path.join(__dirname, "mnemo-project-root.js"))
  ? "./mnemo-project-root.js" : "../../../hooks/mnemo-project-root.js");
const EMPTY_SUMMARY = {
  warnings: 0,
  errors: 0,
  touchedFiles: [],
  newFiles: [],
  messages: [],
};
const DEFAULT_ENABLED_HOOKS = ["check-new-file", "protect-files", "validate-api"];
const ENABLED_HOOKS = new Set(
  (process.env.CODEX_HOOK_BRIDGE_HOOKS || DEFAULT_ENABLED_HOOKS.join(","))
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean),
);
const CODEX_HOME = process.env.CODEX_HOME
  ? path.resolve(process.env.CODEX_HOME)
  : path.join(os.homedir(), ".codex");

function isHookEnabled(scriptBase) {
  return ENABLED_HOOKS.has("*") || ENABLED_HOOKS.has(scriptBase);
}

function readStdin() {
  try {
    return fs.readFileSync(0, "utf8").replace(/^\uFEFF+/, "");
  } catch {
    return "";
  }
}
function parseJsonSafe(text) {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
function extractText(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((item) => extractText(item))
      .filter(Boolean)
      .join("\n");
  }
  if (typeof value === "object") {
    return extractText(value.text ?? value.content ?? "");
  }
  return String(value);
}
function normalizePathSafe(targetPath) {
  if (!targetPath) return "";
  try {
    return path
      .resolve(targetPath)
      .replace(/[\\/]+$/, "")
      .toLowerCase();
  } catch {
    return String(targetPath)
      .replace(/[\\/]+$/, "")
      .toLowerCase();
  }
}
function toAbsolutePath(baseDir, targetPath) {
  if (!targetPath) return "";
  try {
    return path.isAbsolute(targetPath)
      ? path.resolve(targetPath)
      : path.resolve(baseDir, targetPath);
  } catch {
    return targetPath;
  }
}
function relativePath(baseDir, targetPath) {
  return path.relative(baseDir, targetPath).replace(/\\/g, "/");
}

// save-turn이 찾은 스레드만 검사한다. cwd가 같은 다른 세션은 대체 후보가 아니다.
async function matchesSession(file, threadId, cwd) {
  if (!file || !threadId || !cwd) return false;
  const root = fs.realpathSync.native(path.join(CODEX_HOME, "sessions"));
  const relative = path.relative(root, fs.realpathSync.native(file));
  if (path.isAbsolute(relative) || relative.startsWith(".." + path.sep) || !relative.endsWith(".jsonl")) {
    return false;
  }

  // 사용자 포크와 작업자 rollout에 상속된 두 번째 session_meta는 무시한다.
  const input = fs.createReadStream(file, { encoding: "utf8" });
  const lines = readline.createInterface({ input, crlfDelay: Infinity });
  try {
    let count = 0;
    for await (const line of lines) {
      const item = parseJsonSafe(line);
      if (item?.type === "session_meta") {
        const meta = item.payload;
        return (
          (meta?.id ?? meta?.session_id) === threadId &&
          !!meta.cwd &&
          path.relative(meta.cwd, cwd) === ""
        );
      }
      if (++count === 3) break;
    }
    return false;
  } finally {
    lines.close();
    input.destroy();
  }
}

// 긴 턴이나 지연된 알림도 해당 턴 시작까지 거슬러 올라간다. UTF-8 행은 통째로 디코딩한다.
function* sessionEntriesNewestFirst(filePath) {
  const fd = fs.openSync(filePath, "r");
  try {
    let offset = fs.fstatSync(fd).size;
    let partial = Buffer.alloc(0);
    while (offset > 0) {
      const size = Math.min(offset, 4 * 1024 * 1024);
      offset -= size;
      const chunk = Buffer.allocUnsafe(size + partial.length);
      if (fs.readSync(fd, chunk, 0, size, offset) !== size) throw new Error("Rollout truncated");
      partial.copy(chunk, size);
      let end = chunk.length;
      while (end > 0) {
        const newline = chunk.lastIndexOf(10, end - 1);
        if (newline < 0 && offset > 0) break;
        const item = parseJsonSafe(chunk.toString("utf8", newline + 1, end));
        if (item) yield item;
        end = newline;
      }
      partial = chunk.subarray(0, Math.max(0, end));
    }
  } finally {
    fs.closeSync(fd);
  }
}

function isUserMessage(entry) {
  return (
    entry?.type === "response_item" &&
    entry.payload?.type === "message" &&
    entry.payload?.role === "user"
  );
}

function getCurrentTurnEntries(sessionFile, turnId) {
  // 지연된 notify와 추가 입력이 있는 턴은 마지막 user 메시지로 경계를 정할 수 없다.
  const entries = [];
  let hasLifecycle = false;
  for (const item of sessionEntriesNewestFirst(sessionFile)) {
    const event = item.type === "event_msg" && item.payload?.type;
    if (turnId && (event === "task_started" || event === "task_complete" || event === "turn_aborted")) {
      if (event === "task_started" && item.payload.turn_id === turnId) {
        entries.reverse();
        return { turnId, entries, userText: extractText(entries.find(isUserMessage)?.payload.content).trim() };
      }
      hasLifecycle = true;
      entries.length = 0;
      continue;
    }
    if (turnId && item.payload?.turn_id && item.payload.turn_id !== turnId) continue;
    if (isUserMessage(item) || event === "user_message" || item.payload?.name === "apply_patch" ||
        event === "patch_apply_end" || item.payload?.item?.type === "FileChange") {
      entries.push(item);
      if (!turnId && isUserMessage(item)) break;
    }
  }
  if (hasLifecycle) return null;
  const index = entries.findIndex(isUserMessage);
  return { entries: (index < 0 ? entries : entries.slice(0, index)).reverse(),
    userText: extractText(entries[index]?.payload.content).trim() };
}

function addTouchedFile(map, filePath, isNew) {
  if (!filePath) return;
  const key = normalizePathSafe(filePath);
  if (!key) return;
  const existing = map.get(key);
  if (existing) {
    if (isNew) existing.isNew = true;
    return;
  }
  map.set(key, { filePath, isNew: Boolean(isNew) });
}

function extractFilesFromPatch(baseDir, patchText, files) {
  if (!patchText) return;
  const lines = patchText.split(/\r?\n/);
  for (const line of lines) {
    if (line.startsWith("*** Add File: ")) {
      addTouchedFile(
        files,
        toAbsolutePath(baseDir, line.slice(14).trim()),
        true,
      );
      continue;
    }
    if (line.startsWith("*** Update File: ")) {
      addTouchedFile(
        files,
        toAbsolutePath(baseDir, line.slice(17).trim()),
        false,
      );
      continue;
    }
    if (line.startsWith("*** Delete File: ")) {
      addTouchedFile(
        files,
        toAbsolutePath(baseDir, line.slice(17).trim()),
        false,
      );
      continue;
    }
    if (line.startsWith("*** Move to: ")) {
      addTouchedFile(
        files,
        toAbsolutePath(baseDir, line.slice(13).trim()),
        false,
      );
    }
  }
}

function collectTouchedFiles(baseDir, cwd, turnEntries) {
  const files = new Map();
  const completed = new Set();
  for (const entry of turnEntries) {
    if (entry.type !== "event_msg") continue;
    const payload = entry.payload || {};
    const patch = payload.type === "patch_apply_end" ? payload :
      payload.type === "item_completed" && payload.item?.type === "FileChange" ? payload.item : null;
    if (!patch) continue;
    if (patch.call_id || patch.id) completed.add(patch.call_id || patch.id);
    if (patch.success !== true && patch.status !== "completed") continue;
    for (const [file, change] of Object.entries(patch.changes || {})) {
      addTouchedFile(files, toAbsolutePath(cwd, file), change.type === "add");
      if (change.move_path) addTouchedFile(files, toAbsolutePath(cwd, change.move_path), false);
    }
  }
  // 완료 이벤트가 없는 구형 rollout은 직접 호출된 apply_patch만 해석한다.
  for (const entry of turnEntries) {
    const p = entry.payload;
    if (entry.type === "response_item" && p?.type === "custom_tool_call" && p.name === "apply_patch" &&
        !completed.has(p.call_id) && (!p.status || p.status === "completed")) {
      extractFilesFromPatch(cwd, p.input || "", files);
    }
  }
  const local = new Map();
  for (const item of files.values()) {
    const resolved = validatePath(item.filePath, { allowTemp: true });
    if (!resolved) continue;
    const rel = path.relative(baseDir, resolved);
    if (!rel || rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel)) continue;
    addTouchedFile(local, resolved, item.isNew);
  }
  return [...local.values()].sort((a, b) => a.filePath.localeCompare(b.filePath));
}

function findCommand(candidates) {
  const pathDirs = (process.env.PATH || "")
    .split(path.delimiter)
    .filter(Boolean);
  for (const candidate of candidates) {
    for (const dir of pathDirs) {
      const fullPath = path.join(dir, candidate);
      if (fs.existsSync(fullPath)) return fullPath;
    }
  }
  return "";
}

function getHookCommand(scriptPath) {
  if (scriptPath.endsWith(".js")) {
    return { command: process.execPath, args: [scriptPath] };
  }

  if (process.platform === "win32") {
    const shell = findCommand([
      "pwsh.exe",
      "pwsh",
      "powershell.exe",
      "powershell",
    ]);
    if (!shell) return null;
    return {
      command: shell,
      args: ["-ExecutionPolicy", "Bypass", "-File", scriptPath],
    };
  }

  return { command: "bash", args: [scriptPath] };
}

function resolveHookScript(scriptBase) {
  const ext = process.platform === "win32" ? "ps1" : "sh";
  const candidates = [
    path.join(__dirname, `${scriptBase}.${ext}`),
    path.join(CODEX_HOME, "hooks", `${scriptBase}.${ext}`),
    path.resolve(__dirname, "..", "..", "..", "hooks", `${scriptBase}.${ext}`),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  return "";
}

function classifyHookOutput(output, exitCode) {
  const text = String(output || "").trim();
  if (!text) return "info";
  if (exitCode !== 0) return "error";
  if (/BLOCKED|ERROR|❌|\[X\]/i.test(text)) {
    return "error";
  }
  if (/WARNING|WARNINGS|⚠|\[!\]|HUMANIZER|REDUCING ENTROPY/i.test(text)) {
    return "warning";
  }
  return "info";
}

function trimOutput(text, maxLength = 320) {
  const normalized = String(text || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return "";
  return normalized.length > maxLength
    ? `${normalized.slice(0, maxLength - 3)}...`
    : normalized;
}

function runHook(baseDir, scriptBase, filePath, mode, userText) {
  if (!isHookEnabled(scriptBase)) return null;

  const scriptPath = resolveHookScript(scriptBase);
  if (!scriptPath) return null;

  const command = getHookCommand(scriptPath);
  if (!command) return null;

  const stdinPayload = JSON.stringify({
    tool_input: { file_path: filePath },
    prompt: userText,
  });
  const argPayload = JSON.stringify({ file_path: filePath });
  const spawnArgs =
    mode === "arg" ? [...command.args, argPayload] : command.args;
  const result = cp.spawnSync(command.command, spawnArgs, {
    cwd: baseDir,
    input: mode === "stdin" ? stdinPayload : "",
    encoding: "utf8",
    windowsHide: true,
  });

  return {
    hook: scriptBase,
    file: relativePath(baseDir, filePath),
    exitCode: result.status ?? 0,
    severity: classifyHookOutput(
      `${result.stdout || ""}\n${result.stderr || ""}`,
      result.status ?? 0,
    ),
    output: trimOutput(`${result.stdout || ""}\n${result.stderr || ""}`),
  };
}

function shouldFormat(filePath) {
  return /\.(py|ts|tsx|js|jsx|json|css|scss|java)$/i.test(filePath);
}

function shouldValidateCode(filePath) {
  return /\.(py|ts|tsx|jsx|java|js)$/i.test(filePath);
}

function shouldValidateDocs(filePath) {
  return /\.(md|mdx)$/i.test(filePath);
}

function shouldValidateApi(filePath) {
  return /[\\/](api|routes)[\\/]/i.test(filePath);
}

async function main() {
  const baseDirArg = process.argv.find((arg) => arg.startsWith("--base-dir="));
  const payload = parseJsonSafe(readStdin()) || {};
  const baseDir = fs.realpathSync.native(
    (baseDirArg ? baseDirArg.slice("--base-dir=".length) : "") ||
    payload.cwd ||
    payload["working-directory"] ||
    payload.working_directory ||
    payload["project-root"] ||
    payload.project_root ||
    process.cwd());

  const sessionFile = process.argv
    .find((arg) => arg.startsWith("--session-file="))
    ?.slice("--session-file=".length);
  const threadId = String(payload["thread-id"] || payload.thread_id || "").trim();
  const cwd = payload.cwd || payload["working-directory"] || payload.working_directory || baseDir;
  if (!(await matchesSession(sessionFile, threadId, cwd))) {
    return skip("thread session mismatch");
  }
  const turn = getCurrentTurnEntries(sessionFile, String(payload["turn-id"] || payload.turn_id || "").trim());
  if (!turn) return skip("turn not found");
  const { entries, userText: sessionUserText } = turn;
  const userText =
    extractText(payload["input-messages"] || payload.input_messages).trim() ||
    sessionUserText;
  const touchedFiles = collectTouchedFiles(baseDir, cwd, entries);

  const summary = {
    warnings: 0,
    errors: 0,
    touchedFiles: touchedFiles.map((item) =>
      relativePath(baseDir, item.filePath),
    ),
    newFiles: touchedFiles
      .filter((item) => item.isNew)
      .map((item) => relativePath(baseDir, item.filePath)),
    messages: [],
  };

  for (const item of touchedFiles) {
    const filePath = item.filePath;

    if (item.isNew) {
      const result = runHook(
        baseDir,
        "check-new-file",
        filePath,
        "stdin",
        userText,
      );
      if (result?.output)
        summary.messages.push(
          `[check-new-file] ${result.file}: ${result.output}`,
        );
      if (result?.severity === "warning") summary.warnings += 1;
      if (result?.severity === "error") summary.errors += 1;
    }

    const protect = runHook(
      baseDir,
      "protect-files",
      filePath,
      "stdin",
      userText,
    );
    if (protect?.output)
      summary.messages.push(
        `[protect-files] ${protect.file}: ${protect.output}`,
      );
    if (protect?.severity === "warning") summary.warnings += 1;
    if (protect?.severity === "error") summary.errors += 1;

    if (!fs.existsSync(filePath)) {
      continue;
    }

    if (shouldFormat(filePath)) {
      const format = runHook(baseDir, "format-code", filePath, "arg", userText);
      if (format?.output)
        summary.messages.push(`[format-code] ${format.file}: ${format.output}`);
      if (format?.severity === "warning") summary.warnings += 1;
      if (format?.severity === "error") summary.errors += 1;
    }

    if (shouldValidateCode(filePath)) {
      const validateCode = runHook(
        baseDir,
        "validate-code",
        filePath,
        "stdin",
        userText,
      );
      if (validateCode?.output)
        summary.messages.push(
          `[validate-code] ${validateCode.file}: ${validateCode.output}`,
        );
      if (validateCode?.severity === "warning") summary.warnings += 1;
      if (validateCode?.severity === "error") summary.errors += 1;
    }

    if (shouldValidateDocs(filePath)) {
      const validateDocs = runHook(
        baseDir,
        "validate-docs",
        filePath,
        "stdin",
        userText,
      );
      if (validateDocs?.output)
        summary.messages.push(
          `[validate-docs] ${validateDocs.file}: ${validateDocs.output}`,
        );
      if (validateDocs?.severity === "warning") summary.warnings += 1;
      if (validateDocs?.severity === "error") summary.errors += 1;
    }

    if (shouldValidateApi(filePath)) {
      const validateApi = runHook(
        baseDir,
        "validate-api",
        filePath,
        "stdin",
        userText,
      );
      if (validateApi?.output)
        summary.messages.push(
          `[validate-api] ${validateApi.file}: ${validateApi.output}`,
        );
      if (validateApi?.severity === "warning") summary.warnings += 1;
      if (validateApi?.severity === "error") summary.errors += 1;
    }
  }

  process.stdout.write(JSON.stringify(summary));
}

function skip(reason) {
  process.stdout.write(JSON.stringify({ ...EMPTY_SUMMARY, messages: [`hook-bridge-skip: ${reason}`] }));
}

module.exports = { matchesSession, getCurrentTurnEntries, isUserMessage, collectTouchedFiles };
if (require.main === module) main().catch(() => skip("session or hook unavailable"));
