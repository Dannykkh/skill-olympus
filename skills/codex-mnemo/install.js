#!/usr/bin/env node
// Codex-Mnemo (long-term memory system) install/uninstall script
//
// Usage:
//   node skills/codex-mnemo/install.js              # install
//   node skills/codex-mnemo/install.js --check      # health check
//   node skills/codex-mnemo/install.js --uninstall  # uninstall
//
// Codex-Mnemo core components:
//   - Hook: save-turn (auto-save User+Assistant conversations via notify event)
//   - AGENTS.md rules: response tags, past conversation search

const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFileSync } = require("child_process");

// ── Config ──
const args = process.argv.slice(2);
const isUninstall = args.includes("--uninstall");
const isCheck = args.includes("--check") || args.includes("--doctor");
const isWindows = process.platform === "win32";

// Source directory (location of this script)
const sourceDir = path.resolve(__dirname);

// Codex global directory. Keep this aligned with Codex CLI and the repository
// sync installers: CODEX_HOME wins, ~/.codex is only the compatibility default.
const codexDir = process.env.CODEX_HOME
  ? path.resolve(process.env.CODEX_HOME)
  : path.join(os.homedir(), ".codex");

  const hookSource = (file) => {
    const local = path.join(sourceDir, "hooks", file);
    return ["mnemo-project-root.js", "mnemo-record-store.js"].includes(file) && !fs.existsSync(local)
      ? path.join(sourceDir, "..", "..", "hooks", file) : local;
  };
const scriptSource = (file) => {
  const local = path.join(sourceDir, "scripts", file);
  return ["mnemo_project_root.py", "mnemo_markdown.py", "mnemo_index.py"].includes(file) && !fs.existsSync(local)
    ? path.join(sourceDir, "../mnemo/scripts", file) : local;
};
const runtimeScripts = ["reconcile_codex_conversations.py", "mnemo_project_root.py", "mnemo_markdown.py", "mnemo_index.py", "trace_subagents.py"];

// ── Utility functions ──
function normalizePath(p) {
  return p.replace(/\\/g, "/");
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function removeFile(filePath) {
  try {
    fs.unlinkSync(filePath);
    return true;
  } catch {
    return false;
  }
}

function readText(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
}

function filesAreIdentical(sourcePath, installedPath) {
  try {
    const source = fs.readFileSync(sourcePath);
    const installed = fs.readFileSync(installedPath);
    return source.equals(installed);
  } catch {
    return false;
  }
}

function quoteSh(value) {
  return `'${String(value).replace(/'/g, "'\\''")}'`;
}

function commandExists(command) {
  if (!command) return false;
  const normalized = command.replace(/\\/g, "/");
  const looksLikePath = /[/:\\]/.test(command);
  if (looksLikePath) {
    return fs.existsSync(path.normalize(command));
  }

  try {
    if (isWindows) {
      execFileSync("where.exe", [command], {
        stdio: "ignore",
        timeout: 5000,
      });
    } else {
      execFileSync("sh", ["-lc", `command -v ${quoteSh(command)}`], {
        stdio: "ignore",
        timeout: 5000,
      });
    }
    return true;
  } catch {
    if (isWindows && !/\.(exe|cmd|bat)$/i.test(normalized)) {
      return commandExists(`${command}.exe`);
    }
    return false;
  }
}

function getPreferredPowerShell() {
  const winPs = "C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe";
  if (fs.existsSync(winPs)) return winPs;

  const pwsh = "C:/Program Files/PowerShell/7/pwsh.exe";
  if (fs.existsSync(pwsh)) return pwsh;
  if (commandExists("pwsh")) return "pwsh";
  return "powershell.exe";
}

// ── AGENTS.md rules merge ──
const MARKER_START = "<!-- CODEX-MNEMO:START -->";
const MARKER_END = "<!-- CODEX-MNEMO:END -->";

function installAgentsMdRules(agentsMdPath, templatePath) {
  let content = "";
  try {
    content = fs.readFileSync(agentsMdPath, "utf8");
  } catch {
    content = "";
  }

  const template = fs.readFileSync(templatePath, "utf8");

  // Remove existing Codex-Mnemo rules
  const regex = new RegExp(
    `\\n?${escapeRegex(MARKER_START)}[\\s\\S]*?${escapeRegex(MARKER_END)}\\n?`,
    "g",
  );
  content = content.replace(regex, "").trim();

  // Append new rules
  const rulesBlock = `\n\n${MARKER_START}\n${template}\n${MARKER_END}`;
  content = content + rulesBlock + "\n";

  ensureDir(path.dirname(agentsMdPath));
  fs.writeFileSync(agentsMdPath, content, "utf8");
}

function uninstallAgentsMdRules(agentsMdPath) {
  try {
    let content = fs.readFileSync(agentsMdPath, "utf8");
    const regex = new RegExp(
      `\\n?${escapeRegex(MARKER_START)}[\\s\\S]*?${escapeRegex(MARKER_END)}\\n?`,
      "g",
    );
    content = content.replace(regex, "").trim();
    fs.writeFileSync(agentsMdPath, content + "\n", "utf8");
    return true;
  } catch {
    return false;
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ── TOML config.toml handling ──
// Manage notify settings via simple string manipulation without external libraries

const INSTALL_TUI_SETTINGS = {
  notifications: false,
  animations: true,
  whimsy: false,
};

function buildNotifyCommand(hooksDir) {
  const d = normalizePath(hooksDir);
  if (isWindows) {
    const shell = getPreferredPowerShell();
    return [shell, "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", `${d}/save-turn.ps1`];
  } else {
    return ["bash", `${d}/save-turn.sh`];
  }
}

function stripLineEndings(content) {
  // BOM이 남아 있으면 맨 위에 줄을 넣을 때 파일 중간으로 밀려 TOML이 깨진다.
  return content.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
}

// 새 줄은 앞 구간의 마지막 줄 바로 아래에 넣는다. 다음 헤더에 붙은 주석과 그 위 빈 줄은 건너뛴다.
// 중복 스킬 블록의 시작 표시 아래에 넣으면 사용자가 고친 블록으로 보여 더는 갱신되지 않고,
// 빈 줄 아래에 넣으면 동기화가 블록 앞 빈 줄을 다시 채워 설치할 때마다 줄과 설정 백업이 늘어난다.
function sectionEnd(lines, end) {
  if (end < lines.length) while (end > 0 && /^\s*#/.test(lines[end - 1])) end--;
  while (end > 0 && !lines[end - 1].trim()) end--;
  return end;
}

function insertRootLine(content, line) {
  const lines = stripLineEndings(content).split("\n");
  const firstTable = lines.findIndex((l) => /^\s*\[/.test(l));
  lines.splice(sectionEnd(lines, firstTable >= 0 ? firstTable : lines.length), 0, line);
  return lines.join("\n");
}

function removeLine(content, regex) {
  const lines = stripLineEndings(content).split("\n");
  return lines.filter((l) => !regex.test(l)).join("\n");
}

// --previous-notify JSON 문자열의 ]는 여러 줄 TOML 배열의 끝이 아니다.
function closesNotifyArray(line) {
  return line.replace(/"(?:\\.|[^"\\])*"|'(?:''|[^'])*'|#.*/g, "").includes("]");
}

function removeNotifyAssignmentsEverywhere(content) {
  const lines = stripLineEndings(content).split("\n");
  const kept = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (/^\s*notify\s*=/.test(line)) {
      if (!/\[/.test(line)) {
        continue;
      }

      // notify = [ ... ] single line
      if (closesNotifyArray(line)) {
        continue;
      }

      // Remove notify = [ ... ] multi-line block
      while (i + 1 < lines.length) {
        i += 1;
        if (closesNotifyArray(lines[i])) {
          break;
        }
      }
      continue;
    }

    kept.push(line);
  }

  return kept.join("\n");
}

function parseTomlStringArray(block) {
  const values = [];
  let i = 0;
  while (i < block.length) {
    const quote = block[i];
    if (quote !== "'" && quote !== '"') {
      i += 1;
      continue;
    }

    i += 1;
    let value = "";
    while (i < block.length) {
      const ch = block[i];
      if (quote === "'" && ch === "'" && block[i + 1] === "'") {
        value += "'";
        i += 2;
        continue;
      }
      if (quote === '"' && ch === "\\" && i + 1 < block.length) {
        value += block[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) {
        i += 1;
        break;
      }
      value += ch;
      i += 1;
    }
    values.push(value);
  }
  return values;
}

function readNotifyArgs(content) {
  const lines = stripLineEndings(content).split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*notify\s*=/.test(lines[i])) continue;

    let block = lines[i];
    while (!closesNotifyArray(lines[i]) && i + 1 < lines.length) {
      i += 1;
      block += `\n${lines[i]}`;
    }
    return parseTomlStringArray(block);
  }
  return [];
}

// Computer Use는 기존 notify argv를 JSON 문자열 인수 하나에 보관한다.
// 안쪽 명령으로 save-turn을 판정하고, 바깥 실행 파일과 인수는 그대로 둔다.
function notifyTarget(notifyArgs) {
  const index = notifyArgs.indexOf("--previous-notify");
  if (index < 0 || notifyArgs[1] !== "turn-ended" ||
      !/(?:^|[\\/])codex-computer-use(?:\.exe)?$/i.test(notifyArgs[0])) {
    return notifyArgs;
  }
  try {
    const previous = JSON.parse(notifyArgs[index + 1]);
    if (Array.isArray(previous) && previous[0] && previous.every(arg => typeof arg === "string")) {
      return previous;
    }
  } catch { /* An invalid chain cannot be safely rewritten. */ }
  return null;
}

function getNotifyScriptPath(notifyArgs) {
  for (let i = 0; i < notifyArgs.length; i++) {
    const arg = notifyArgs[i];
    if (/^-File$/i.test(arg) && notifyArgs[i + 1]) {
      return notifyArgs[i + 1];
    }
  }

  return notifyArgs.find((arg) => /\.(ps1|sh)$/i.test(arg)) || "";
}

function notifyArgsMentionSaveTurn(notifyArgs) {
  return notifyArgs.some((arg) => /save-turn\.(ps1|sh)/i.test(arg));
}

function scriptChainsSaveTurn(scriptPath) {
  if (!scriptPath) return false;
  const normalized = path.normalize(scriptPath);
  const text = readText(normalized);
  return /save-turn\.(ps1|sh)/i.test(text);
}

function notifyChainsSaveTurn(notifyArgs) {
  if (notifyArgsMentionSaveTurn(notifyArgs)) return true;
  return scriptChainsSaveTurn(getNotifyScriptPath(notifyArgs));
}

function notifyLooksLikeDesktopOrIdeNotification(notifyArgs) {
  const haystack = [
    ...notifyArgs,
    readText(path.normalize(getNotifyScriptPath(notifyArgs))),
  ].join("\n");
  return /(ddingdong-noti|ide-response-notify|BurntToast|New-BurntToastNotification|notify-send|ShowBalloonTip)/i.test(
    haystack,
  );
}

function repairNotifyShell(notifyArgs) {
  if (!isWindows || notifyArgs.length === 0) return notifyArgs;
  if (commandExists(notifyArgs[0])) return notifyArgs;

  return [getPreferredPowerShell(), ...notifyArgs.slice(1)];
}

function quotePowerShell(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

// Repair only the two known generated wrappers. Keep other integrations and
// their commands intact; replacing the shell alone does not repair Legacy mode.
function unsafeNotifyForwarders(scriptPath, content) {
  const name = path.basename(scriptPath).toLowerCase();
  if (name === "ide-response-notify-wrapper.ps1") {
    return [
      ["& $previousCommand @previousArguments @notificationArgs",
        "Invoke-MnemoNotifyCommand -Command $previousCommand -CommandArguments @($previousArguments + $notificationArgs) | Out-Null"],
      ["& $termSnapPowerShell @termSnapArguments @notificationArgs",
        "Invoke-MnemoNotifyCommand -Command $termSnapPowerShell -CommandArguments @($termSnapArguments + $notificationArgs) | Out-Null"],
    ].filter(([before]) => content.includes(before));
  }
  if (name === "codex-mnemo-notify-wrapper.ps1") {
    return [["& $cmd @rest @args",
      "Invoke-MnemoNotifyCommand -Command $cmd -CommandArguments @($rest + $args) | Out-Null"]]
      .filter(([before]) => content.includes(before));
  }
  return [];
}

function repairNotifyForwarding(notifyArgs, hooksDir) {
  if (!isWindows) return;
  const scriptPath = getNotifyScriptPath(notifyArgs);
  const original = readText(scriptPath);
  const replacements = unsafeNotifyForwarders(scriptPath, original);
  if (!replacements.length) return;
  const backup = `${scriptPath}.pre-mnemo-transport.bak`;
  if (!fs.existsSync(backup)) fs.copyFileSync(scriptPath, backup);
  let repaired = original;
  for (const [before, after] of replacements) repaired = repaired.replaceAll(before, after);
  const helper = quotePowerShell(normalizePath(path.join(hooksDir, "invoke-notify.ps1")));
  // Preserve UTF-8 decoding under Windows PowerShell 5.1 as well as PowerShell 7.
  repaired = `\uFEFF. ${helper}\n${repaired.replace(/^\uFEFF/, "")}`;
  fs.writeFileSync(scriptPath, repaired, "utf8");
  console.log("      Repaired native notify JSON forwarding (original wrapper backed up)");
}

function writeNotifyWrapper(hooksDir, previousNotifyArgs) {
  if (!previousNotifyArgs || previousNotifyArgs.length === 0) return null;

  ensureDir(hooksDir);
  if (isWindows) {
    const wrapperPath = path.join(hooksDir, "codex-mnemo-notify-wrapper.ps1");
    const saveTurnPath = normalizePath(path.join(hooksDir, "save-turn.ps1"));
    const previous = previousNotifyArgs.map(quotePowerShell).join(", ");
    const content = [
      "# codex-mnemo-notify-wrapper.ps1",
      "# Generated by skills/codex-mnemo/install.js. Runs Mnemo, then the previous Codex notify command.",
      '$ErrorActionPreference = "SilentlyContinue"',
      `. ${quotePowerShell(normalizePath(path.join(hooksDir, "invoke-notify.ps1")))}`,
      `& ${quotePowerShell(saveTurnPath)} @args`,
      `$previous = @(${previous})`,
      "if ($previous.Count -gt 0) {",
      "    $cmd = $previous[0]",
      "    $rest = @()",
      "    if ($previous.Count -gt 1) { $rest = $previous[1..($previous.Count - 1)] }",
      "    Invoke-MnemoNotifyCommand -Command $cmd -CommandArguments @($rest + $args) | Out-Null",
      "}",
      "exit 0",
      "",
    ].join("\n");
    fs.writeFileSync(wrapperPath, `\uFEFF${content}`, "utf8");
    return [
      getPreferredPowerShell(),
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      normalizePath(wrapperPath),
    ];
  }

  const wrapperPath = path.join(hooksDir, "codex-mnemo-notify-wrapper.sh");
  const saveTurnPath = normalizePath(path.join(hooksDir, "save-turn.sh"));
  const previous = previousNotifyArgs
    .map((arg) => `'${String(arg).replace(/'/g, "'\\''")}'`)
    .join(" ");
  const content = [
    "#!/usr/bin/env bash",
    "# Generated by skills/codex-mnemo/install.js. Runs Mnemo, then the previous Codex notify command.",
    "set +e",
    `bash '${saveTurnPath.replace(/'/g, "'\\''")}' "$@"`,
    `previous=( ${previous} )`,
    'if [ "${#previous[@]}" -gt 0 ]; then',
    '  "${previous[@]}" "$@"',
    "fi",
    "exit 0",
    "",
  ].join("\n");
  fs.writeFileSync(wrapperPath, content, "utf8");
  fs.chmodSync(wrapperPath, 0o755);
  return ["bash", normalizePath(wrapperPath)];
}

function setTuiOption(content, key, value) {
  const lines = stripLineEndings(content).split("\n");
  const rootEnd = lines.findIndex((line) => /^\s*\[/.test(line));
  const dottedKey = new RegExp(`^\\s*tui\\.${key}\\s*=`);
  for (let i = 0; i < (rootEnd < 0 ? lines.length : rootEnd); i++) {
    if (dottedKey.test(lines[i])) {
      lines[i] = `tui.${key} = ${value}`;
      return lines.join("\n");
    }
  }
  const tuiHeader = lines.findIndex((line) => /^\s*\[tui\]\s*(?:#.*)?$/.test(line));
  if (tuiHeader >= 0) {
    let end = tuiHeader + 1;
    const optionKey = new RegExp(`^\\s*${key}\\s*=`);
    while (end < lines.length && !/^\s*\[/.test(lines[end])) {
      if (optionKey.test(lines[end])) {
        lines[end] = `${key} = ${value}`;
        return lines.join("\n");
      }
      end++;
    }
    lines.splice(sectionEnd(lines, end), 0, `${key} = ${value}`);
    return lines.join("\n");
  }
  return insertRootLine(content, `tui.${key} = ${value}`);
}

function stringifyNotify(args) {
  const escaped = args.map((x) => `'${x.replace(/'/g, "''")}'`);
  return `notify = [${escaped.join(", ")}]`;
}

function installTomlNotify(configPath, notifyArgs, hooksDir) {
  let content = "";
  try {
    content = fs.readFileSync(configPath, "utf8");
  } catch {
    content = "";
  }

  const existingNotifyArgs = readNotifyArgs(content);
  const target = notifyTarget(existingNotifyArgs);
  if (!target) {
    console.error("      Invalid --previous-notify command. Existing config.toml preserved.");
    process.exit(1);
  }
  const hadNotify = /^\s*notify\s*=/m.test(content);
  const hasSaveTurn = hadNotify && notifyChainsSaveTurn(target);
  const nested = target !== existingNotifyArgs;
  let finalNotifyArgs = notifyArgs;

  // 판정 순서 중요: save-turn 체인 검사가 IDE 알림 검사보다 먼저여야 한다.
  // 외부 도구가 "save-turn 체인 + 자체 알림"을 겸하는 래퍼를 notify에 설치한 경우,
  // IDE 알림 검사를 먼저 하면 save-turn을 정상 체인 중인 래퍼까지 제거해
  // 외부 도구의 notify 통합이 조용히 끊긴다 (2026-06-13 실제 발생).
  if (hasSaveTurn || nested) {
    repairNotifyForwarding(target, hooksDir);
  }
  if (hasSaveTurn) {
    finalNotifyArgs = nested ? existingNotifyArgs : repairNotifyShell(target);
    console.log("      Refreshing existing save-turn notify chain");
  } else if (
    !nested &&
    hadNotify &&
    existingNotifyArgs.length > 0 &&
    notifyLooksLikeDesktopOrIdeNotification(existingNotifyArgs)
  ) {
    console.log("      Removing existing desktop/IDE notification chain");
  } else if (hadNotify && existingNotifyArgs.length > 0 && hooksDir) {
    const wrapperNotifyArgs = writeNotifyWrapper(hooksDir, target);
    if (wrapperNotifyArgs) {
      if (nested) {
        // Computer Use가 먼저 실행되도록 기존 알림 인수만 Mnemo 래퍼로 교체한다.
        finalNotifyArgs = [...existingNotifyArgs];
        finalNotifyArgs[finalNotifyArgs.indexOf("--previous-notify") + 1] = JSON.stringify(wrapperNotifyArgs);
      } else {
        finalNotifyArgs = wrapperNotifyArgs;
      }
      console.log("      Preserving existing notify via codex-mnemo wrapper");
    }
  }

  if (!nested || !hasSaveTurn) {
    console.log(
      hadNotify
        ? "      Replacing existing notify config with codex-mnemo format"
        : "      Adding notify config",
    );
    content = removeNotifyAssignmentsEverywhere(content);
    const assignment = nested ? `notify = ${JSON.stringify(finalNotifyArgs)}` : stringifyNotify(finalNotifyArgs);
    content = insertRootLine(content, assignment);
  }
  // Keep spinners and general animations; disable decorative Astra stars.
  for (const [key, value] of Object.entries(INSTALL_TUI_SETTINGS)) {
    content = setTuiOption(content, key, value);
  }

  if (content.length > 0 && !content.endsWith("\n")) {
    content += "\n";
  } else {
    content += "";
  }

  ensureDir(path.dirname(configPath));
  fs.writeFileSync(configPath, content, "utf8");
  return finalNotifyArgs;
}

function removeTomlNotify(configPath) {
  try {
    let content = fs.readFileSync(configPath, "utf8");
    content = removeNotifyAssignmentsEverywhere(content);
    content = removeLine(content, /^\s*tui\.notifications\s*=/);

    fs.writeFileSync(configPath, content, "utf8");
    return true;
  } catch {
    return false;
  }
}

// ── Install ──
function installImprovementModules() {
  const local = path.join(sourceDir, "scripts/bundle-improvement.js");
  const helper = fs.existsSync(local) ? local : path.join(sourceDir, "../mnemo/scripts/bundle-improvement.js");
  require(helper).bundleImprovement(sourceDir, path.join(codexDir, "skills", "codex-mnemo"));
}

function install() {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  CODEX-MNEMO: Codex CLI Long-Term Memory System Install       ║
║  Named after Mnemosyne, goddess of memory                     ║
╚═══════════════════════════════════════════════════════════════╝
`);

  const hooksDir = path.join(codexDir, "hooks");
  const configPath = path.join(codexDir, "config.toml");
  const agentsMdPath = path.join(codexDir, "AGENTS.md");

  // [1/3] Copy hook files
  console.log("[1/3] Installing hook files...");

  const hookFiles = isWindows
    ? [
        "save-turn.ps1",
        "invoke-notify.ps1",
        "store-turn.js",
        "mnemo-record-store.js",
        "codex-hook-bridge.js",
        "mnemo-project-root.js",
      ]
    : [
        "save-turn.sh",
        "store-turn.js",
        "mnemo-record-store.js",
        "codex-hook-bridge.js",
        "mnemo-project-root.js",
      ];

  // Verify every source file before writing anything. The loop below used to
  // exit(1) mid-way on the first missing file, leaving the earlier hooks copied
  // and the rest not — a partial install that looks like a successful one.
  // The hooks only work as a set, so all-or-nothing is the safe outcome.
  const missingHooks = hookFiles.filter(
    (f) => !fs.existsSync(hookSource(f))
  );
  if (missingHooks.length > 0) {
    console.error("      Error: hook source file(s) missing — nothing was installed:");
    for (const f of missingHooks) {
      console.error(`        - ${path.join(sourceDir, "hooks", f)}`);
    }
    console.error("      The repository looks incomplete. Re-clone it, or restore");
    console.error("      the skills/ directory (git checkout -- skills/).");
    process.exit(1);
  }
  installImprovementModules();

  ensureDir(hooksDir);

  for (const hookFile of hookFiles) {
    const src = hookSource(hookFile);
    const dest = path.join(hooksDir, hookFile);

    copyFile(src, dest);
    if (!isWindows) {
      fs.chmodSync(dest, 0o755);
    }
    console.log(`      - ${hookFile}`);
  }

  // Install reconcile script (used by Claude's SessionStart hook wrapper
  // to back-fill conversations from Codex rollout JSONL).
  const scriptsDir = path.join(codexDir, "scripts");
  let scriptsInstalled = 0;
  for (const scriptFile of runtimeScripts) {
    const src = scriptSource(scriptFile);
    if (!fs.existsSync(src)) continue;
    ensureDir(scriptsDir);
    const dest = path.join(scriptsDir, scriptFile);
    copyFile(src, dest);
    if (!isWindows) {
      fs.chmodSync(dest, 0o755);
    }
    console.log(`      - scripts/${scriptFile}`);
    scriptsInstalled++;
  }
  if (scriptsInstalled === 0) {
    console.log("      - (no reconcile scripts found, skipped)");
  }
  console.log("      Done!");

  // [2/3] config.toml notify settings
  console.log("\n[2/3] Configuring config.toml notify...");
  const notifyArgs = buildNotifyCommand(hooksDir);
  const installedNotifyArgs = installTomlNotify(
    configPath,
    notifyArgs,
    hooksDir,
  );
  console.log(`      ${stringifyNotify(installedNotifyArgs)}`);
  console.log(`      ${Object.entries(INSTALL_TUI_SETTINGS)
    .map(([key, value]) => `tui.${key} = ${value}`).join(", ")}`);
  console.log("      Done!");

  // [3/3] Install AGENTS.md rules
  console.log("\n[3/3] Installing AGENTS.md long-term memory rules...");
  const templatePath = path.join(sourceDir, "templates", "agents-md-rules.md");
  if (fs.existsSync(templatePath)) {
    installAgentsMdRules(agentsMdPath, templatePath);
    console.log("      Done!");
  } else {
    console.log("      Template not found, skipping");
  }

  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  CODEX-MNEMO installation complete!                           ║
╠═══════════════════════════════════════════════════════════════╣
║  Installed components:                                        ║
║  - Hook: save-turn (auto-save conversations via notify)       ║
║  - AGENTS.md: response tags, past conversation search rules   ║
╠═══════════════════════════════════════════════════════════════╣
║  Usage:                                                       ║
║  - Conversations are automatically saved to conversations/    ║
║  - #tags at the end of responses are captured automatically   ║
║  - Ask "what did we do before?" for automatic search          ║
╠═══════════════════════════════════════════════════════════════╣
║  Restart Codex CLI to apply changes.                          ║
╚═══════════════════════════════════════════════════════════════╝
`);
}

// ── Health Check ──
function check() {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  CODEX-MNEMO: Health Check                                    ║
╚═══════════════════════════════════════════════════════════════╝
`);

  const hooksDir = path.join(codexDir, "hooks");
  const configPath = path.join(codexDir, "config.toml");
  const agentsMdPath = path.join(codexDir, "AGENTS.md");
  let issues = 0;

  console.log("[1/4] Checking hook files and source parity...");
  const hookFiles = isWindows
    ? [
        "save-turn.ps1",
        "invoke-notify.ps1",
        "store-turn.js",
        "mnemo-record-store.js",
        "codex-hook-bridge.js",
        "mnemo-project-root.js",
      ]
    : [
        "save-turn.sh",
        "store-turn.js",
        "mnemo-record-store.js",
        "codex-hook-bridge.js",
        "mnemo-project-root.js",
      ];
  for (const hookFile of hookFiles) {
    const sourcePath = hookSource(hookFile);
    const filePath = path.join(hooksDir, hookFile);
    if (!fs.existsSync(sourcePath)) {
      console.log(`      MISSING SOURCE ${hookFile}`);
      issues += 1;
    } else if (fs.existsSync(filePath)) {
      const stat = fs.statSync(filePath);
      if (filesAreIdentical(sourcePath, filePath)) {
        console.log(`      OK ${hookFile} (${stat.size} bytes, source parity)`);
      } else {
        console.log(`      DRIFT ${hookFile} (installed file differs from source)`);
        issues += 1;
      }
    } else {
      console.log(`      MISSING ${hookFile}`);
      issues += 1;
    }
  }

  console.log("\n[2/4] Checking reconcile/trace scripts and source parity...");
  for (const reconcileFile of runtimeScripts) {
    const reconcileSource = scriptSource(reconcileFile);
    const reconcileInstalled = path.join(codexDir, "scripts", reconcileFile);
    if (!fs.existsSync(reconcileSource)) {
      console.log(`      MISSING SOURCE scripts/${reconcileFile}`);
      issues += 1;
    } else if (!fs.existsSync(reconcileInstalled)) {
      console.log(`      MISSING ${reconcileInstalled}`);
      issues += 1;
    } else if (!filesAreIdentical(reconcileSource, reconcileInstalled)) {
      console.log(`      DRIFT scripts/${reconcileFile} (installed file differs from source)`);
      issues += 1;
    } else {
      const stat = fs.statSync(reconcileInstalled);
      console.log(`      OK scripts/${reconcileFile} (${stat.size} bytes, source parity)`);
    }
  }
  console.log("\n[3/4] Checking config.toml notify...");
  const config = readText(configPath);
  if (!config) {
    console.log(`      MISSING ${configPath}`);
    issues += 1;
  } else {
    const notifyArgs = readNotifyArgs(config);
    if (notifyArgs.length === 0) {
      console.log("      MISSING notify assignment");
      issues += 1;
    } else {
      const command = notifyArgs[0];
      const executableOk = commandExists(command);
      console.log(`      notify command: ${command}`);
      console.log(`      command executable: ${executableOk ? "yes" : "no"}`);
      if (!executableOk) issues += 1;

      const target = notifyTarget(notifyArgs);
      if (!target) {
        console.log("      INVALID --previous-notify command");
        issues += 1;
      } else if (target !== notifyArgs) {
        const previousOk = commandExists(target[0]);
        console.log(`      previous notify command: ${target[0]}`);
        console.log(`      previous command executable: ${previousOk ? "yes" : "no"}`);
        if (!previousOk) issues += 1;
      }
      const scriptPath = getNotifyScriptPath(target || []);
      if (scriptPath) {
        const scriptExists = fs.existsSync(path.normalize(scriptPath));
        console.log(`      notify script: ${scriptPath}`);
        console.log(`      script exists: ${scriptExists ? "yes" : "no"}`);
        if (!scriptExists) issues += 1;
      }

      const hasSaveTurn = target && notifyChainsSaveTurn(target);
      console.log(`      save-turn chained: ${hasSaveTurn ? "yes" : "no"}`);
      if (!hasSaveTurn) issues += 1;
      if (isWindows && scriptPath) {
        const unsafe = unsafeNotifyForwarders(scriptPath, readText(scriptPath));
        if (unsafe.length) {
          console.log("      UNSAFE native notify forwarding: Legacy mode removes JSON quotes");
          issues += 1;
        } else {
          console.log("      wrapper source: no known unsafe forwarding (runtime delivery NOT RUN)");
        }
      }
    }
  }

  console.log("\n[4/4] Checking AGENTS.md rules...");
  const agentsMd = readText(agentsMdPath);
  const hasRules = agentsMd.includes(MARKER_START) && agentsMd.includes(MARKER_END);
  const hasTags = /#tags:\s*\S+/.test(agentsMd);
  // 규칙 템플릿 제목이 바뀌어도 이전 설치본을 문제로 보지 않게 옛 제목도 함께 인정한다.
  const hasSearch = /^## 과거 (?:대화 검색 규칙|작업·결정 검색|대화·결정 검색)\s*$/m.test(agentsMd);
  console.log(`      mnemo block: ${hasRules ? "yes" : "no"}`);
  console.log(`      response tags: ${hasTags ? "yes" : "no"}`);
  console.log(`      past search: ${hasSearch ? "yes" : "no"}`);
  if (!hasRules || !hasTags || !hasSearch) issues += 1;

  console.log("");
  if (issues === 0) {
    console.log("All checks passed. Codex-Mnemo is installed.");
  } else {
    console.log(`${issues} issue(s) found. Reinstall or refresh with:`);
    console.log("  node skills/codex-mnemo/install.js");
  }
  console.log("");

  process.exit(issues > 0 ? 1 : 0);
}

// ── Uninstall ──
function uninstall() {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  CODEX-MNEMO: Codex CLI Long-Term Memory System Uninstall     ║
╚═══════════════════════════════════════════════════════════════╝
`);

  const hooksDir = path.join(codexDir, "hooks");
  const configPath = path.join(codexDir, "config.toml");
  const agentsMdPath = path.join(codexDir, "AGENTS.md");

  // [1/3] Remove hook files
  console.log("[1/3] Removing hook files...");
  const hookFiles = [
    "save-turn.ps1",
    "invoke-notify.ps1",
    "append-user.ps1",
    "append-assistant.ps1",
    "codex-hook-bridge.js",
    "store-turn.js",
        "mnemo-record-store.js",
        "mnemo-project-root.js",
    "sync-sessions.ps1",
    "codex-mnemo-notify-wrapper.ps1",
    "save-turn.sh",
    "append-user.sh",
    "append-assistant.sh",
    "codex-mnemo-notify-wrapper.sh",
  ];
  for (const file of hookFiles) {
    if (removeFile(path.join(hooksDir, file))) {
      console.log(`      - ${file} removed`);
    }
  }
  // Remove reconcile scripts installed under <CODEX_HOME>/scripts/.
  const scriptsDir = path.join(codexDir, "scripts");
  for (const file of runtimeScripts) {
    if (removeFile(path.join(scriptsDir, file))) {
      console.log(`      - scripts/${file} removed`);
    }
  }
  console.log("      Done!");

  // [2/3] Remove config.toml notify settings
  console.log("\n[2/3] Removing config.toml notify settings...");
  if (removeTomlNotify(configPath)) {
    console.log("      Removed");
  }
  console.log("      Done!");

  // [3/3] Remove AGENTS.md rules
  console.log("\n[3/3] Removing AGENTS.md long-term memory rules...");
  if (uninstallAgentsMdRules(agentsMdPath)) {
    console.log("      Removed");
  }
  console.log("      Done!");

  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  CODEX-MNEMO uninstall complete!                              ║
╠═══════════════════════════════════════════════════════════════╣
║  Note: Conversation history (conversations/) is preserved.    ║
║  Delete manually if you want to remove it entirely.           ║
╠═══════════════════════════════════════════════════════════════╣
║  Restart Codex CLI to apply changes.                          ║
╚═══════════════════════════════════════════════════════════════╝
`);
}

// The audit imports the same Computer Use and wrapper handling without installing.
module.exports = { readNotifyArgs, notifyTarget, getNotifyScriptPath, notifyChainsSaveTurn };

if (require.main === module) {
  if (!fs.existsSync(codexDir)) {
    console.log(`Note: ${codexDir} directory not found, creating it.`);
    ensureDir(codexDir);
  }
  if (isCheck) check();
  else if (isUninstall) uninstall();
  else install();
}
