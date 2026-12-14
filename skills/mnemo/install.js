#!/usr/bin/env node
// Mnemo (Long-Term Memory System) Install/Uninstall Script
//
// Usage:
//   node skills/mnemo/install.js              # Install
//   node skills/mnemo/install.js --check      # Health check (verify install status)
//   node skills/mnemo/install.js --uninstall  # Uninstall
//
// Mnemo Core Components:
//   - Hooks: save-conversation, save-response (auto-save conversations)
//   - CLAUDE.md Rules: response tags, past conversation search, MEMORY.md auto-update

const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawnSync } = require("child_process");

// ── Config ──
const args = process.argv.slice(2);
const isUninstall = args.includes("--uninstall");
const isCheck = args.includes("--check");
const isWindows = process.platform === "win32";

// Source directory (location of this script)
const sourceDir = path.resolve(__dirname);
const runtimeScripts = ["reconcile_conversations.py", "mnemo_project_root.py", "mnemo_markdown.py", "mnemo_index.py"];
const claudeMdTemplate = path.join(sourceDir, "templates", "claude-md-rules.md");

// Claude global directory
const claudeDir = process.env.CLAUDE_CONFIG_DIR
  ? path.resolve(process.env.CLAUDE_CONFIG_DIR) : path.join(os.homedir(), ".claude");

// Python은 선택 의존성이다. 대화 저장·관찰 로그 훅은 전부 PowerShell/셸이라 Python 없이
// 돌아가고, 핸드오프·계보·앵커 스크립트만 Python을 쓴다. 그래서 없다고 설치를 막지 않고
// 무엇이 되고 무엇이 안 되는지만 알린다 — 없는 줄 모르고 쓰다 중요한 순간에 실패하는 것이
// 진짜 사고이기 때문이다.
function detectPython() {
  // Windows 스토어의 python·python3 stub는 실행하면 스토어로 리다이렉트하므로
  // --version이 실제로 성공하는지까지 확인한다 (reconcile 훅과 같은 판정).
  // 찾히지만 실행되지 않은 이름은 stub일 가능성이 높아 따로 알린다.
  const broken = [];
  for (const cmd of ["python", "py", "python3"]) {
    try {
      const probe = spawnSync(cmd, ["--version"], { encoding: "utf8", timeout: 5000, windowsHide: true });
      if (probe.error) continue;
      const version = `${probe.stdout || ""}${probe.stderr || ""}`.trim();
      const major = /Python (\d+)\./.exec(version);
      if (probe.status === 0 && major && Number(major[1]) >= 3) return { cmd, version };
      if (probe.status !== 0) broken.push(cmd);  // Python 2처럼 실행은 되는 이름은 별칭이 아니다
    } catch {
      // 다음 후보로 넘어간다
    }
  }
  return { broken };
}

// Python이 없을 때 무엇이 멈추는지 한 곳에서 설명한다.
function reportPythonStatus(python, { asIssue = false } = {}) {
  if (python && python.cmd) {
    console.log(`      ✅ ${python.version} (${python.cmd}) — 핸드오프 도구 사용 가능`);
    return 0;
  }
  console.log("      ⚠️  Python 3을 찾지 못했습니다 (설치 실패 아님)");
  console.log("         확인함  : python → py → python3 중 --version이 되는 첫 명령");
  if (python && python.broken && python.broken.length) {
    console.log(`         실행 안 됨: ${python.broken.join(", ")} — 이름만 있는 Windows 스토어 별칭일 수 있음.`);
    console.log("                   설정 > 앱 > 고급 앱 설정 > 앱 실행 별칭에서 python.exe·python3.exe 끄기");
  }
  console.log("         설치    : Windows  winget install -e --id Python.Python.3.12 (새 터미널에서 다시 확인)");
  console.log("                   macOS    brew install python · Linux  배포판의 python3 패키지");
  console.log("         동작함  : 대화 자동 저장, 도구 관찰 로그, MEMORY.md 규칙");
  console.log("         안 됨   : create_handoff / validate_handoff / list_handoffs /");
  console.log("                   check_staleness / harvest_lineage / check_memory_anchors");
  console.log("         대안    : 핸드오프는 skills/mnemo/references/handoff-template.md 를");
  console.log("                   보고 docs/handoffs/ 에 직접 작성하면 됩니다.");
  return asIssue ? 1 : 0;
}

function findHookSource(file) {
  return [path.join(sourceDir, "hooks", file), path.join(sourceDir, "../../hooks", file)]
    .find((candidate) => fs.existsSync(candidate));
}

// ── Utility Functions ──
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

function writeJson(filePath, data) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

// ── CLAUDE.md Rules Merge ──
const MARKER_START = "<!-- MNEMO:START -->";
const MARKER_END = "<!-- MNEMO:END -->";

function installClaudeMdRules(claudeMdPath, templatePath) {
  let content = "";
  try {
    content = fs.readFileSync(claudeMdPath, "utf8");
  } catch {
    content = "";
  }

  const template = fs.readFileSync(templatePath, "utf8");

  // Remove existing Mnemo rules
  const regex = new RegExp(`\\n?${MARKER_START}[\\s\\S]*?${MARKER_END}\\n?`, "g");
  content = content.replace(regex, "").trim();

  // Append new rules
  const rulesBlock = `\n\n${MARKER_START}\n${template}\n${MARKER_END}`;
  content = content + rulesBlock + "\n";

  ensureDir(path.dirname(claudeMdPath));
  fs.writeFileSync(claudeMdPath, content, "utf8");
}

// 설치된 블록이 지금 템플릿과 같은지 본다. install-claude-md.js와 이 스크립트는 둘 다
// `START\n템플릿\nEND`로 쓰므로 줄바꿈 형식과 앞뒤 공백만 맞춰 비교한다.
function rulesBlockMatchesTemplate(content, templatePath) {
  if (!fs.existsSync(templatePath)) return true; // 템플릿 없는 사본에서는 블록이 있는지만 본다
  const normalize = (text) => text.replace(/\r\n/g, "\n").trim();
  const start = content.indexOf(MARKER_START);
  const end = content.indexOf(MARKER_END, start);
  return content.split(MARKER_START).length === 2 && end > start &&
    normalize(content.slice(start + MARKER_START.length, end)) === normalize(fs.readFileSync(templatePath, "utf8"));
}

function uninstallClaudeMdRules(claudeMdPath) {
  try {
    let content = fs.readFileSync(claudeMdPath, "utf8");
    const regex = new RegExp(`\\n?${MARKER_START}[\\s\\S]*?${MARKER_END}\\n?`, "g");
    content = content.replace(regex, "").trim();
    fs.writeFileSync(claudeMdPath, content + "\n", "utf8");
    return true;
  } catch {
    return false;
  }
}

// ── Hooks Config ──
const { mnemoHooks, readJsonObject: readJson, syncHooks, verifyMnemoHooks, restoreNativeMemory } =
  require("./scripts/claude-tool-hook");

function mergeHooksConfig(settingsPath, hooksDir) {
  const settings = readJson(settingsPath);
  syncHooks(settings, hooksDir, mnemoHooks, isWindows ? "--windows" : "--bash");
  // Project-local Mnemo is the semantic memory authority. Keep the previous
  // preference for uninstall, without deleting any native memory history.
  const nativeState = path.join(claudeDir, ".mnemo-native-memory.json");
  if (!fs.existsSync(nativeState)) writeJson(nativeState, {
    present: Object.prototype.hasOwnProperty.call(settings, "autoMemoryEnabled"),
    value: settings.autoMemoryEnabled,
  });
  settings.autoMemoryEnabled = false;
  writeJson(settingsPath, settings);
}

function removeHooksConfig(settingsPath, hooksDir) {
  const settings = readJson(settingsPath);
  syncHooks(settings, hooksDir, mnemoHooks, "--uninstall");
  const backup = restoreNativeMemory(settings, settingsPath);
  if (fs.existsSync(settingsPath)) writeJson(settingsPath, settings);
  if (backup) fs.unlinkSync(backup);
}

// ── Install ──
function installImprovementModules() {
  const local = path.join(sourceDir, "scripts/bundle-improvement.js");
  const helper = fs.existsSync(local) ? local : path.join(sourceDir, "../mnemo/scripts/bundle-improvement.js");
  require(helper).bundleImprovement(sourceDir, path.join(claudeDir, "skills", "mnemo"));
}

function install() {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  MNEMO: Long-Term Memory System Install                       ║
║  Named after Mnemosyne, goddess of memory                     ║
╚═══════════════════════════════════════════════════════════════╝
`);

  const hooksDir = path.join(claudeDir, "hooks");
  const settingsPath = path.join(claudeDir, "settings.json");
  const claudeMdPath = path.join(claudeDir, "CLAUDE.md");

  readJson(settingsPath); // 설정을 읽을 수 없으면 기존 훅도 바꾸지 않는다.
  installImprovementModules();

  // [1/3] Copy hook files
  console.log("[1/3] Installing hook files...");
  ensureDir(hooksDir);

  const hookFiles = isWindows
    ? ["save-conversation.ps1", "save-tool-use.ps1", "save-response.ps1", "reconcile-conversations.ps1", "mnemo-project-root.js", "mnemo-record-store.js", "claude-event-store.js"]
    : ["save-conversation.sh", "save-tool-use.sh", "save-response.sh", "reconcile-conversations.sh", "mnemo-project-root.js", "mnemo-record-store.js", "claude-event-store.js"];

  for (const file of hookFiles) {
    // Search for hook file source: skills/mnemo/hooks/ → root hooks/ fallback
    const src = findHookSource(file);
    const dest = path.join(hooksDir, file);
    if (src) {
      copyFile(src, dest);
      if (!isWindows) {
        fs.chmodSync(dest, 0o755);
      }
      console.log(`      - ${file}`);
    } else {
      console.log(`      ⚠ ${file} source not found (checked skills/mnemo/hooks/ and root hooks/)`);
    }
  }
  console.log("      Done!");

  for (const file of runtimeScripts) {
    copyFile(path.join(sourceDir, "scripts", file), path.join(claudeDir, "scripts", file));
  }

  // [2/3] Configure settings.json hooks
  console.log("\n[2/3] Configuring settings.json hooks...");
  mergeHooksConfig(settingsPath, hooksDir);
  console.log("      Done!");

  // [3/3] Install CLAUDE.md rules
  console.log("\n[3/3] Installing CLAUDE.md long-term memory rules...");
  const templatePath = claudeMdTemplate;
  if (fs.existsSync(templatePath)) {
    installClaudeMdRules(claudeMdPath, templatePath);
    console.log("      Done!");
  } else {
    console.log("      Template not found, skipping");
  }

  // [Verify] Check install results
  console.log("\n[Verify] Checking install status...");
  let allOk = true;

  // Verify hook files exist
  for (const file of hookFiles) {
    const dest = path.join(hooksDir, file);
    if (fs.existsSync(dest)) {
      console.log(`      ✅ ${file}`);
    } else {
      console.log(`      ❌ ${file} - file missing!`);
      allOk = false;
    }
  }

  if (verifyMnemoHooks(readJson(settingsPath), hooksDir, isWindows)) allOk = false;

  // Check CLAUDE.md rules
  try {
    const claudeMdContent = fs.readFileSync(claudeMdPath, "utf8");
    if (claudeMdContent.includes(MARKER_START)) {
      console.log("      ✅ CLAUDE.md long-term memory rules");
    } else {
      console.log("      ❌ CLAUDE.md long-term memory rules not inserted!");
      allOk = false;
    }
  } catch {
    console.log("      ❌ CLAUDE.md file missing!");
    allOk = false;
  }

  if (!allOk) {
    process.exitCode = 1;
    console.log("\n      ⚠️  Some items were not installed correctly.");
    console.log("      Using install.bat or install.sh may provide a more reliable install.");
  }

  console.log("\n[런타임] 핸드오프 도구용 Python 확인...");
  reportPythonStatus(detectPython());

  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  MNEMO Install Complete!                                      ║
╠═══════════════════════════════════════════════════════════════╣
║  Installed Components:                                        ║
║  - Hooks: save-conversation, save-tool-use, save-response    ║
║  - CLAUDE.md: response tags, past search, MEMORY.md update   ║
╠═══════════════════════════════════════════════════════════════╣
║  Usage:                                                       ║
║  - Conversations are auto-saved to conversations/             ║
║  - Claude auto-appends #tags at the end of responses          ║
║  - Ask "didn't we do ~ before?" for automatic search          ║
║  - Important decisions are auto-recorded in MEMORY.md         ║
╠═══════════════════════════════════════════════════════════════╣
║  Restart Claude Code to apply changes.                        ║
╚═══════════════════════════════════════════════════════════════╝
`);
}

// ── Health Check ──
function check() {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  MNEMO: Health Check                                          ║
╚═══════════════════════════════════════════════════════════════╝
`);

  const hooksDir = path.join(claudeDir, "hooks");
  const settingsPath = path.join(claudeDir, "settings.json");
  const claudeMdPath = path.join(claudeDir, "CLAUDE.md");
  let issues = 0;

  // 1. Hook files exist
  console.log("[1/4] Checking hook files...");
  const hookFiles = isWindows
    ? ["save-conversation.ps1", "save-tool-use.ps1", "save-response.ps1", "reconcile-conversations.ps1", "mnemo-project-root.js", "mnemo-record-store.js", "claude-event-store.js"]
    : ["save-conversation.sh", "save-tool-use.sh", "save-response.sh", "reconcile-conversations.sh", "mnemo-project-root.js", "mnemo-record-store.js", "claude-event-store.js"];

  for (const file of hookFiles) {
    const dest = path.join(hooksDir, file);
    if (fs.existsSync(dest)) {
      const stat = fs.statSync(dest);
      const source = findHookSource(file);
      if (source && !fs.readFileSync(source).equals(fs.readFileSync(dest))) {
        console.log(`      DRIFT ${file}`);
        issues++;
      } else {
        console.log(`      ✅ ${file} (${stat.size} bytes)`);
      }
    } else {
      console.log(`      ❌ ${file} - file missing!`);
      console.log(`         → Fix: node skills/mnemo/install.js  (reinstall)`);
      issues++;
    }
  }

  // 2. settings.json hook registration
  for (const file of runtimeScripts) {
    const source = path.join(sourceDir, "scripts", file);
    const installed = path.join(claudeDir, "scripts", file);
    if (!fs.existsSync(installed) || !fs.readFileSync(source).equals(fs.readFileSync(installed))) {
      console.log(`      MISSING or stale scripts/${file}`);
      issues++;
    }
  }
  console.log("\n[2/4] Checking settings.json hook registration...");
  const settings = readJson(settingsPath);
  if (settings.autoMemoryEnabled !== false) { console.log("      Project memory requires autoMemoryEnabled=false"); issues++; }

  issues += verifyMnemoHooks(settings, hooksDir, isWindows);

  // 3. CLAUDE.md rules
  console.log("\n[3/4] Checking CLAUDE.md long-term memory rules...");
  try {
    const claudeMdContent = fs.readFileSync(claudeMdPath, "utf8");
    if (!claudeMdContent.includes(MARKER_START) || !claudeMdContent.includes(MARKER_END)) {
      console.log("      ❌ Mnemo rules block missing");
      issues++;
    } else if (!rulesBlockMatchesTemplate(claudeMdContent, claudeMdTemplate)) {
      // install.bat·install.sh는 CLAUDE_CONFIG_DIR 쪽 CLAUDE.md를 이 검사가 실패할 때만 다시 쓴다.
      // 블록이 있는지만 보면 템플릿만 바뀐 릴리즈가 그 폴더에 닿지 않는다 (gotcha 120).
      console.log("      DRIFT CLAUDE.md Mnemo rules block (differs from template or duplicated)");
      console.log("         → Fix: node skills/mnemo/install.js  (reinstall)");
      issues++;
    } else {
      console.log("      ✅ Mnemo rules block matches template");
    }
  } catch {
    console.log("      ❌ CLAUDE.md file missing");
    issues++;
  }

  // 4. 선택 런타임 — 없어도 저장은 계속되므로 issues로 올리지 않는다.
  console.log("\n[4/4] Checking optional runtime (Python 3 for handoff tools)...");
  reportPythonStatus(detectPython());

  // Results
  console.log("");
  if (issues === 0) {
    console.log("  ✅ All checks passed! Mnemo is correctly installed.");
  } else {
    console.log(`  ❌ ${issues} issue(s) found. Reinstall recommended:`);
    console.log("     node skills/mnemo/install.js");
    console.log("     or: install.bat / install.sh");
  }
  console.log("");

  process.exit(issues > 0 ? 1 : 0);
}

// ── Uninstall ──
function uninstall() {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  MNEMO: Long-Term Memory System Uninstall                     ║
╚═══════════════════════════════════════════════════════════════╝
`);

  const hooksDir = path.join(claudeDir, "hooks");
  const settingsPath = path.join(claudeDir, "settings.json");
  const claudeMdPath = path.join(claudeDir, "CLAUDE.md");

  // 손상된 설정에서 등록을 제거할 수 없다면 기존 훅 파일도 유지한다.
  console.log("[1/3] Removing settings.json hook config...");
  removeHooksConfig(settingsPath, hooksDir);
  console.log("[2/3] Removing hook files...");
  const hookFiles = [
    "save-conversation.ps1", "save-conversation.sh",
    "save-tool-use.ps1", "save-tool-use.sh",
    "save-response.ps1", "save-response.sh",
    "reconcile-conversations.ps1", "reconcile-conversations.sh", "mnemo-project-root.js", "mnemo-record-store.js", "claude-event-store.js"
  ];
  for (const file of hookFiles) {
    if (removeFile(path.join(hooksDir, file))) {
      console.log(`      - ${file} removed`);
    }
  }
  for (const file of runtimeScripts) {
    removeFile(path.join(claudeDir, "scripts", file));
  }
  console.log("      Done!");

  // [3/3] Remove CLAUDE.md rules
  console.log("\n[3/3] Removing CLAUDE.md long-term memory rules...");
  if (uninstallClaudeMdRules(claudeMdPath)) {
    console.log("      Removed");
  }
  console.log("      Done!");

  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  MNEMO Uninstall Complete!                                    ║
╠═══════════════════════════════════════════════════════════════╣
║  Note: Conversation logs (conversations/) are preserved.      ║
║  Delete them manually if you want full removal.               ║
╠═══════════════════════════════════════════════════════════════╣
║  Restart Claude Code to apply changes.                        ║
╚═══════════════════════════════════════════════════════════════╝
`);
}

// ── Run ──
// Create the directory instead of bailing out. codex-mnemo and antigravity-mnemo have
// always done this ("directory not found, creating it") — only this script treated
// a missing ~/.claude as fatal, which is what made a fresh machine install nothing.
// The assets here are plain file copies, so they are valid without the claude CLI,
// and Claude Code picks them up on its first run. Only MCP registration needs the
// CLI, and install.bat/install.sh guard that step separately.
// --check keeps failing loudly: nothing is installed if the directory is absent.
if (!fs.existsSync(claudeDir)) {
  if (isUninstall) process.exit(0);
  if (isCheck) {
    console.error(`Error: ${claudeDir} not found — Mnemo is not installed.`);
    process.exit(1);
  }
  console.log(`Note: ${claudeDir} directory not found, creating it.`);
  ensureDir(claudeDir);
}

if (isCheck) {
  check();
} else if (isUninstall) {
  uninstall();
} else {
  install();
}
