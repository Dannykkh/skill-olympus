#!/usr/bin/env node
"use strict";

// Usage:
//   node install-hooks-config.js <hooks-dir> <config-path> --windows|--bash [options]
//   node install-hooks-config.js <hooks-dir> <config-path> --uninstall [options]
//
// Claude writes a settings.json `hooks` object. Antigravity writes a named
// hook group directly to ~/.gemini/config/hooks.json.

const fs = require("fs");
const path = require("path");

const args = process.argv.slice(2);
if (args.length < 3) {
  console.error("Usage: node install-hooks-config.js <hooks-dir> <config-path> [--windows|--bash|--uninstall] [--components ...] [--llms ...] [--target claude|antigravity]");
  process.exit(1);
}

const hooksDir = args[0].replace(/\\/g, "/");
const configPath = args[1];
const mode = args[2];
let components = null;
let llms = null;
let target = "claude";
for (let index = 3; index < args.length; index += 1) {
  if (args[index] === "--components" && args[index + 1]) {
    components = args[++index].split(",").map((value) => value.trim().toLowerCase());
  } else if (args[index] === "--llms" && args[index + 1]) {
    llms = args[++index].split(",").map((value) => value.trim().toLowerCase());
  } else if (args[index] === "--target" && args[index + 1]) {
    target = args[++index].trim().toLowerCase();
  }
}

if (target === "gemini") {
  console.error("Gemini CLI hook installation is retired. Use --target antigravity.");
  process.exit(1);
}
if (!new Set(["claude", "antigravity"]).has(target)) {
  console.error(`Unsupported hook target: ${target}`);
  process.exit(1);
}

const timeoutSeconds = 60;
const { mnemoHooks, readJsonObject, syncHooks, restoreNativeMemory } =
  require("./skills/mnemo/scripts/claude-tool-hook");
const claudeHooks = [
  ...mnemoHooks,
  ["UserPromptSubmit", "orchestrator-detector", ".*"],
  ["PreToolUse", "check-new-file", "Write"],
  ["PreToolUse", "protect-files", "Edit|Write"],
  ["PostToolUse", "validate-api", "Edit|Write"],
  ["Stop", "loop-stop", ""],
];

function hasComponent(name) {
  return !components || components.includes(name);
}

// install-select.js가 넘기는 묶음 전체. 개수로 판단하면 묶음을 하나 뺄 때 훅이 조용히 빠진다.
const CORE_BUNDLES = ["zephermine", "agent-team", "mnemo", "mcp"];

function shouldInclude(name) {
  return !components || components.includes("all") || CORE_BUNDLES.every((bundle) => components.includes(bundle)) ||
    name === "orchestrator-detector" || mnemoHooks.some(([, script]) => script === name);
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + "\n", "utf8");
}

function configureClaude() {
  const settings = readJsonObject(configPath);
  const obsolete = ["ddingdong-noti", "validate-code", "validate-docs", "format-code"];
  const legacyHooks = Object.keys(settings.hooks || {}).flatMap(event =>
    obsolete.map(script => [event, script]));
  syncHooks(settings, hooksDir, legacyHooks, "--uninstall");
  if (mode === "--uninstall") {
    syncHooks(settings, hooksDir, claudeHooks, mode);
    const backup = restoreNativeMemory(settings, configPath);
    if (fs.existsSync(configPath)) writeJson(configPath, settings);
    if (backup) fs.unlinkSync(backup);
    console.log("Removed Olympus Claude hooks from settings.json");
    return;
  }

  const hooks = claudeHooks.filter(([, name]) => shouldInclude(name));
  syncHooks(settings, hooksDir, hooks, mode);
  settings.env = settings.env || {};
  if (hasComponent("agent-team") && !("CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS" in settings.env)) {
    settings.env.CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS = "1";
  }
  if (hasComponent("agent-team") && !settings.teammateMode) {
    settings.teammateMode = mode === "--windows" ? "in-process" : "tmux";
  }
  if (settings.skipDangerousModePermissionPrompt) {
    settings.permissions = settings.permissions || {};
    settings.permissions.allow = settings.permissions.allow || [];
    for (const permission of ["Write", "Edit"]) {
      if (!settings.permissions.allow.includes(permission)) settings.permissions.allow.push(permission);
    }
  }
  writeJson(configPath, settings);
  const count = hooks.length;
  console.log(`settings.json configured (Claude, ${mode === "--windows" ? "PowerShell" : "Bash"}, ${count} hooks)`);
}

function configureAntigravity() {
  const config = readJsonObject(configPath);
  const groupId = "olympus-core";
  if (mode === "--uninstall") {
    delete config[groupId];
    if (Object.keys(config).length > 0) writeJson(configPath, config);
    else fs.rmSync(configPath, { force: true });
    console.log("Removed Olympus Antigravity core hooks");
    return;
  }

  const group = {};
  const adapter = `${hooksDir}/antigravity-hook.js`;
  const adapterCmd = /\s/.test(adapter) ? `"${adapter}"` : adapter;
  if (shouldInclude("check-new-file") || shouldInclude("protect-files")) {
    group.PreToolUse = [{
      matcher: "write_file|edit_file|write_to_file|replace_file_content|multi_replace_file_content",
      hooks: [{ type: "command", command: `node ${adapterCmd} safety`, timeout: timeoutSeconds }],
    }];
  }
  if (shouldInclude("loop-stop")) {
    group.Stop = [{ type: "command", command: `node ${adapterCmd} chronos`, timeout: timeoutSeconds }];
  }
  // 앵커 조회 뒷단: PostInvocation만 injectSteps로 모델에게 말할 수 있다 (PostToolUse 출력은 빈 객체).
  // matcher는 이 이벤트에서 무시되므로 핸들러만 직접 둔다.
  if (shouldInclude("check-new-file") || shouldInclude("protect-files")) {
    group.PostInvocation = [{ type: "command", command: `node ${adapterCmd} anchor`, timeout: timeoutSeconds }];
  }
  if (Object.keys(group).length > 0) config[groupId] = group;
  else delete config[groupId];
  writeJson(configPath, config);
  const count = Object.values(group).reduce((total, entries) => total + entries.length, 0);
  console.log(`hooks.json configured (Antigravity, ${count} hooks)`);
}

if (target === "antigravity") configureAntigravity();
else configureClaude();

void llms;
