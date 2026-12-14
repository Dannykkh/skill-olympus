#!/usr/bin/env node
"use strict";

const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");

const args = new Set(process.argv.slice(2));
const sourceDir = __dirname;
const googleHome = process.env.ANTIGRAVITY_HOME
  ? path.resolve(process.env.ANTIGRAVITY_HOME)
  : path.join(os.homedir(), ".gemini");
const configDir = path.join(googleHome, "config");
const hookDir = path.join(configDir, "hooks");
const hookPath = path.join(hookDir, "olympus-save-turn.js");
const hooksConfigPath = path.join(configDir, "hooks.json");
const settingsPath = path.join(googleHome, "settings.json");
const rulesPath = path.join(googleHome, "GEMINI.md");
const templatePath = path.join(sourceDir, "templates", "gemini-md-rules.md");
const sourceHookPath = path.join(sourceDir, "hooks", "save-turn.js");
const rootHelperName = "mnemo-project-root.js";
const rootHelperSource = fs.existsSync(path.join(sourceDir, "hooks", rootHelperName))
  ? path.join(sourceDir, "hooks", rootHelperName) : path.join(sourceDir, "../../hooks", rootHelperName);
const recordStoreName = 'mnemo-record-store.js';
const recordStoreSource = fs.existsSync(path.join(sourceDir,'hooks',recordStoreName))
  ? path.join(sourceDir,'hooks',recordStoreName) : path.join(sourceDir,'../../hooks',recordStoreName);

const hookId = "olympus-antigravity-mnemo";
const markerStart = "<!-- ANTIGRAVITY-MNEMO:START -->";
const markerEnd = "<!-- ANTIGRAVITY-MNEMO:END -->";
const legacyMarkerStart = "<!-- GEMINI-MNEMO:START -->";
const legacyMarkerEnd = "<!-- GEMINI-MNEMO:END -->";
const legacyHookHashes = new Set([
  "334748d78c61a9f2322fd9546ac050ea4eede745a61166ecc038196cb0091e72",
  "0b06e37320d847879c7d6b05d2d06fe3d994749407b7ccf2b413e39fa728c783",
]);

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readJson(filePath) {
  let bytes;
  try {
    bytes = fs.readFileSync(filePath);
  } catch (error) {
    if (error.code === "ENOENT" && !fs.lstatSync(filePath, { throwIfNoEntry: false })) return {};
    throw new Error(`Cannot read ${filePath} (${error.code})`);
  }
  try {
    const value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (isObject(value)) return value;
  } catch {
    // JSON.parse 오류 메시지에는 개인 설정의 일부가 들어갈 수 있다.
  }
  throw new Error(`Invalid JSON object in ${filePath}. File left unchanged.`);
}

function writeJson(filePath, value) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + "\n", "utf8");
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripBlock(content, start, end) {
  const pattern = new RegExp(`\\n?${escapeRegex(start)}[\\s\\S]*?${escapeRegex(end)}\\n?`, "g");
  return content.replace(pattern, "\n").trim();
}

function mergeRules() {
  const current = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, "utf8") : "";
  const withoutLegacy = stripBlock(stripBlock(current, markerStart, markerEnd), legacyMarkerStart, legacyMarkerEnd);
  const template = fs.readFileSync(templatePath, "utf8").trim();
  const prefix = withoutLegacy ? withoutLegacy + "\n\n" : "";
  ensureDir(path.dirname(rulesPath));
  fs.writeFileSync(rulesPath, `${prefix}${markerStart}\n${template}\n${markerEnd}\n`, "utf8");
}

function removeRules(filePath, includeLegacy = false) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, "utf8");
  if (!content.includes(markerStart) && !(includeLegacy && content.includes(legacyMarkerStart))) return;
  content = stripBlock(content, markerStart, markerEnd);
  if (includeLegacy) content = stripBlock(content, legacyMarkerStart, legacyMarkerEnd);
  if (content) fs.writeFileSync(filePath, content + "\n", "utf8");
  else fs.rmSync(filePath, { force: true });
}

function hookCommand() {
  const normalized = hookPath.replace(/\\/g, "/");
  return /\s/.test(normalized) ? `node "${normalized}"` : `node ${normalized}`;
}

function ownsStop(entry) {
  return (entry?.type == null || entry.type === "command") &&
    typeof entry?.command === "string" && entry.command.trim().replace(/\\/g, "/") === hookCommand();
}

function syncHookConfig(config, remove = false) {
  const group = config[hookId] ?? {};
  const stop = group.Stop ?? [];
  const remaining = stop.filter(entry => !ownsStop(entry));
  if (remove && remaining.length === stop.length) return;
  if (!remove) remaining.push({ type: "command", command: hookCommand(), timeout: 60 });
  if (remaining.length) group.Stop = remaining;
  else delete group.Stop;
  if (Object.keys(group).length) config[hookId] = group;
  else delete config[hookId];
  if (Object.keys(config).length > 0) writeJson(hooksConfigPath, config);
  else fs.rmSync(hooksConfigPath, { force: true });
}

function sha256(filePath) {
  return crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");
}

function uniquePreservePath(name) {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const base = path.join(googleHome, "_olympus-preserved", stamp, "legacy-gemini-mnemo");
  ensureDir(base);
  let candidate = path.join(base, name);
  for (let suffix = 2; fs.existsSync(candidate); suffix += 1) {
    const parsed = path.parse(name);
    candidate = path.join(base, `${parsed.name}-${suffix}${parsed.ext}`);
  }
  return candidate;
}

function cleanLegacyHookFile(filePath, registered) {
  if (!fs.existsSync(filePath)) return;
  if (legacyHookHashes.has(sha256(filePath))) {
    fs.rmSync(filePath, { force: true });
    return;
  }
  if (!registered) return;
  const preserved = uniquePreservePath(path.basename(filePath));
  fs.renameSync(filePath, preserved);
  console.warn(`[antigravity-mnemo] preserved modified legacy hook: ${preserved}`);
}

function cleanLegacySettings(settings) {
  const registered = new Set();
  const after = settings.hooks?.AfterAgent;
  if (!Array.isArray(after)) return registered;
  // 구 Gemini 설치기가 이 홈에 등록했던 명령만 정리한다.
  const base = path.join(googleHome, "hooks", "save-turn").replace(/\\/g, "/");
  const commands = new Map([
    [`bash "${base}.sh"`, "sh"],
    [`powershell -ExecutionPolicy Bypass -File "${base}.ps1"`, "ps1"],
    [`powershell -NoProfile -ExecutionPolicy Bypass -File "${base}.ps1"`, "ps1"],
  ]);
  const remaining = after.flatMap(entry => {
    if (!Array.isArray(entry?.hooks)) return [entry];
    const hooks = entry.hooks.filter(hook => {
      if (hook?.type != null && hook.type !== "command") return true;
      if (typeof hook?.command !== "string") return true;
      const extension = commands.get(hook.command.trim().replace(/\\/g, "/"));
      if (!extension) return true;
      registered.add(extension);
      return false;
    });
    if (hooks.length === entry.hooks.length) return [entry];
    return hooks.length ? [{ ...entry, hooks }] : [];
  });
  if (!registered.size) return registered;
  if (remaining.length) settings.hooks.AfterAgent = remaining;
  else delete settings.hooks.AfterAgent;
  if (!Object.keys(settings.hooks).length) delete settings.hooks;
  // 구 설치기는 최상위 true만 추가했다. 사용자 false와 experimental 설정은 유지한다.
  if (settings.enableAgents === true) delete settings.enableAgents;
  writeJson(settingsPath, settings);
  return registered;
}

function migrateLegacy(settings) {
  const registered = cleanLegacySettings(settings);
  removeRules(path.join(googleHome, "AGENTS.md"), true);
  // 다른 이벤트나 추가 인자가 있는 개인 훅에서 쓰는 스크립트는 그대로 둔다.
  const retained = Object.values(settings.hooks ?? {}).filter(Array.isArray)
    .flatMap(entries => entries.flatMap(entry => entry?.hooks ?? []))
    .map(hook => String(hook?.command ?? "").replace(/\\/g, "/"));
  for (const ext of ["ps1", "sh"]) {
    const file = path.join(googleHome, "hooks", `save-turn.${ext}`);
    if (retained.some(command => command.includes(file.replace(/\\/g, "/")))) continue;
    cleanLegacyHookFile(file, registered.has(ext));
  }
  try {
    const legacyDir = path.join(googleHome, "hooks");
    if (fs.existsSync(legacyDir) && fs.readdirSync(legacyDir).length === 0) fs.rmdirSync(legacyDir);
  } catch {
    // Preserve directories that contain other user hooks.
  }
}

function improvementModules(checkOnly = false) {
  const local = path.join(sourceDir, "scripts/bundle-improvement.js");
  const helper = fs.existsSync(local) ? local : path.join(sourceDir, "../mnemo/scripts/bundle-improvement.js");
  const dest = path.join(googleHome, "antigravity-cli", "skills", "antigravity-mnemo");
  const bundle = require(helper);
  return checkOnly ? bundle.staleModules(sourceDir, dest) : bundle.bundleImprovement(sourceDir, dest);
}

function install(settings, config) {
  if (!fs.existsSync(sourceHookPath) || !fs.existsSync(templatePath) || !fs.existsSync(rootHelperSource) || !fs.existsSync(recordStoreSource)) {
    throw new Error("Antigravity Mnemo package is incomplete");
  }
  improvementModules();
  migrateLegacy(settings);
  ensureDir(hookDir);
  fs.copyFileSync(sourceHookPath, hookPath);
  fs.copyFileSync(rootHelperSource, path.join(hookDir, rootHelperName));
  fs.copyFileSync(recordStoreSource, path.join(hookDir, recordStoreName));
  if (process.platform !== "win32") fs.chmodSync(hookPath, 0o755);
  syncHookConfig(config);
  mergeRules();
  console.log(`Antigravity Mnemo installed in ${googleHome}`);
}

function uninstall(settings, config) {
  syncHookConfig(config, true);
  fs.rmSync(hookPath, { force: true });
  fs.rmSync(path.join(hookDir, rootHelperName), { force: true });
  fs.rmSync(path.join(hookDir, recordStoreName), { force: true });
  removeRules(rulesPath, false);
  migrateLegacy(settings);
  console.log(`Antigravity Mnemo removed from ${googleHome}`);
}

function check(config) {
  const stop = config[hookId]?.Stop;
  const issues = improvementModules(true).map(name => 'missing or stale module: ' + name);
  if (!fs.existsSync(hookPath) || sha256(hookPath) !== sha256(sourceHookPath)) issues.push(`missing or stale hook: ${hookPath}`);
  const recordStoreInstalled=path.join(hookDir,recordStoreName);
  if (!fs.existsSync(recordStoreInstalled) || sha256(recordStoreInstalled)!==sha256(recordStoreSource)) issues.push(`missing or stale record store: ${recordStoreInstalled}`);
  const rootHelperInstalled = path.join(hookDir, rootHelperName);
  if (!fs.existsSync(rootHelperInstalled) || sha256(rootHelperInstalled) !== sha256(rootHelperSource)) {
    issues.push(`missing or stale root helper: ${rootHelperInstalled}`);
  }
  if (!Array.isArray(stop) || stop.filter(ownsStop).length !== 1) {
    issues.push(`missing or duplicate ${hookId} Stop hook in ${hooksConfigPath}`);
  }
  const rules = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, "utf8") : "";
  if (!rules.includes(markerStart) || !rules.includes(markerEnd)) issues.push(`missing rules in ${rulesPath}`);
  if (issues.length > 0) {
    for (const issue of issues) console.error(`[antigravity-mnemo] ${issue}`);
    process.exitCode = 1;
    return;
  }
  console.log("Antigravity Mnemo check passed");
}

try {
  // 설정 둘 다 읽은 뒤에만 이전 자산과 현행 훅을 변경한다.
  const settings = readJson(settingsPath);
  const config = readJson(hooksConfigPath);
  const group = config[hookId];
  if (group !== undefined && (!isObject(group) || ("Stop" in group && !Array.isArray(group.Stop)))) {
    throw new Error(`Invalid ${hookId} entry in ${hooksConfigPath}. File left unchanged.`);
  }
  if (args.has("--uninstall")) uninstall(settings, config);
  else if (args.has("--check") || args.has("--doctor")) check(config);
  else install(settings, config);
} catch (error) {
  console.error(`[antigravity-mnemo] ${error.message || error}`);
  process.exit(1);
}
