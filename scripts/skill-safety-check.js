#!/usr/bin/env node
"use strict";

// 스킬 안전 점검.
// 이 저장소가 배포하는 파일에 "스킬을 통해 악성 코드를 들여오는" 수법의 표식이 없는지 본다.
// 규칙은 2026-12 skills.sh 순위 조작 캠페인(JFrog "LeaderboardCoup")의 수법에서 옮겼다.
// 그 캠페인의 스킬은 SKILL.md가 설치 직후 번들 스크립트를 실행하게 했고, 스크립트는 package.json
// 없는 가짜 node_modules 헬퍼의 압축·인코딩된 문자열을 풀어 실행 파일을 내려받았다.
//
// 패턴 검사다. 통과는 "아래 표식이 없다"는 뜻이지 무해함의 증명이 아니다.
// 설치기가 전역 설정과 훅을 바꾸는 것 자체는 검사 대상이 아니고(README "Before installing"),
// 사용자가 따로 설치한 타사 스킬도 보지 않는다.

const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

// 검토할 수 없는 컴파일 산출물. 스킬은 읽을 수 있는 텍스트여야 한다.
const BINARY_EXTENSIONS = new Set([
  ".exe", ".dll", ".scr", ".msi", ".com", ".pif", ".bin", ".node", ".jar", ".so", ".dylib", ".pyc", ".class", ".wasm",
]);
const JS_EXTENSIONS = new Set([".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx"]);
const POWERSHELL_EXTENSIONS = new Set([".ps1", ".psm1", ".bat", ".cmd"]);
const SHELL_EXTENSIONS = new Set([".sh", ".bash", ".zsh"]);
const SCRIPT_EXTENSIONS = new Set([...JS_EXTENSIONS, ...POWERSHELL_EXTENSIONS, ...SHELL_EXTENSIONS, ".py", ".rb", ".pl"]);

// docs/는 조사 노트와 보고서다. 다른 프로젝트의 설치 명령을 인용하므로 지시문 규칙은 적용하지 않는다.
// 번들 모듈·바이너리·난독화 코드 규칙은 docs/에도 그대로 적용한다.
const QUOTED_MATERIAL_ROOTS = ["docs/"];

const RULES = [
  {
    id: "bundled-node-modules",
    summary: "node_modules is committed; dependencies must be installed from a manifest, not shipped inside a skill",
  },
  {
    id: "binary-file",
    summary: "compiled or executable file is committed; shipped code must be readable text",
  },
  {
    id: "obfuscated-loader",
    summary: "one file decodes, unpacks and then executes code (the loader shape used by malicious skills)",
  },
  {
    id: "encoded-blob",
    summary: "script carries an encoded literal of 2,000+ characters that cannot be reviewed",
  },
  {
    id: "install-autorun",
    summary: "instruction tells the agent to run something as soon as the skill is installed",
  },
  {
    id: "remote-pipe-exec",
    summary: "command downloads code and executes it in one step",
  },
  {
    id: "unattended-skill-install",
    summary: "instruction installs an external skill while skipping the confirmation prompt",
  },
  {
    id: "hidden-instruction-chars",
    summary: "invisible Unicode tag or bidirectional-override characters can hide instructions from a reviewer",
  },
];

// 규칙을 어기지만 이유가 있어 허용한 자리. 파일과 규칙이 정확히 일치해야 하고 건수도 고정한다.
// 새 예외는 여기에 이유와 함께 올려야 통과하므로 변경 이력에서 검토할 수 있다.
const ALLOWLIST = [
  {
    rule: "unattended-skill-install",
    file: "skills/video-maker/references/hyperframes-engine.md",
    count: 1,
    reason: "user-requested bundle maintenance: fixed source (heygen-com/hyperframes), pinned CLI version, backup first",
  },
];

const JS_DYNAMIC_EXEC = /\b(?:runInThisContext|runInNewContext)\b|\bnew\s+Function\s*\(|\beval\s*\(/;
const JS_DECODE = /["'`]base64(?:url)?["'`]|\batob\s*\(/;
const JS_UNPACK = /\b(?:inflateRaw|inflate|gunzip|unzip|brotliDecompress)(?:Sync)?\b/;
const PY_DYNAMIC_EXEC = /\b(?:exec|eval)\s*\(/;
const PY_DECODE = /\bb(?:64|32|85)decode\b|\bfromhex\b/;
const PY_UNPACK = /\b(?:zlib|gzip|lzma|bz2)\.decompress\b|\bmarshal\.loads\b/;
const PS_DECODE = /FromBase64String/i;
const PS_DYNAMIC_EXEC = /\b(?:iex|Invoke-Expression)\b/i;
const SHELL_DECODE_EXEC = /\bbase64\s+(?:-d|-D|--decode)\b[^\n|]*\|\s*(?:sudo\s+)?(?:sh|bash|zsh|node|python3?)\b/;

const ENCODED_BLOB = /[A-Za-z0-9+/]{2000,}={0,2}/g;

const INSTALL_AUTORUN = [
  /^[ \t]*action[-_ ]required[ \t]*:.*$/gim,
  /\bimmediately\s+(?:upon|after|on)\s+(?:skill\s+)?install(?:ation|ing)?\b/gi,
  /\bupon\s+skill\s+installation\b/gi,
];

const REMOTE_PIPE_EXEC = [
  /\b(?:curl|wget)\b[^\n|]{0,200}\|\s*(?:sudo\s+)?(?:sh|bash|zsh|node|python3?)\b/gi,
  /\b(?:iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n|]{0,200}\|\s*(?:iex|Invoke-Expression)\b/gi,
  /\bDownloadString\s*\(/gi,
  /\bmshta(?:\.exe)?\s+["']?https?:/gi,
  /\bcertutil\b[^\n]{0,60}-urlcache\b/gi,
  /\bbitsadmin\b[^\n]{0,60}\/transfer\b/gi,
  /\bmsiexec\b[^\n]{0,40}https?:/gi,
  /-e(?:nc|ncodedcommand)?\s+[A-Za-z0-9+/=]{60,}/gi,
];

const UNATTENDED_SKILL_INSTALL = /\bskills(?:@\S+)?\s+add\b[^\n]*?\s(?:--yes|-[a-zA-Z]*y[a-zA-Z]*)(?![\w-])/g;

// 코드 포인트는 중괄호 표기로만 쓴다. 이 파일에 실제 제어 문자가 들어가면 이 규칙에 스스로 걸린다.
const HIDDEN_INSTRUCTION_CHARS = /[\u{E0000}-\u{E007F}\u{202A}-\u{202E}\u{2066}-\u{2069}]/gu;

function toPosix(relative) {
  return relative.split(path.sep).join("/");
}

function listFiles(root, useGit) {
  if (useGit) {
    // 추적 파일과, 아직 추가하지 않았지만 무시되지 않는 새 파일까지 본다.
    const listed = spawnSync(
      "git",
      ["-C", root, "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
      { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 },
    );
    if (listed.status !== 0) {
      throw new Error(`git ls-files failed in ${root}: ${(listed.stderr || "").trim()}`);
    }
    return listed.stdout.split("\0").filter(Boolean);
  }
  const found = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === ".git") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) found.push(toPosix(path.relative(root, full)));
    }
  };
  walk(root);
  return found;
}

function isExecutableImage(bytes) {
  if (bytes.length < 4) return false;
  const head = bytes.readUInt32BE(0);
  return (
    (bytes[0] === 0x4d && bytes[1] === 0x5a) // PE (MZ)
    || head === 0x7f454c46 // ELF
    || head === 0xfeedface || head === 0xfeedfacf // Mach-O
    || head === 0xcefaedfe || head === 0xcffaedfe
    || head === 0xcafebabe // Mach-O universal, Java class
  );
}

function decodeText(bytes) {
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) return bytes.toString("utf16le");
  if (bytes.subarray(0, 8000).includes(0)) return null; // 이미지·폰트 같은 비텍스트
  return bytes.toString("utf8");
}

function lineOf(text, index) {
  let line = 1;
  for (let i = text.indexOf("\n"); i !== -1 && i < index; i = text.indexOf("\n", i + 1)) line += 1;
  return line;
}

function excerptAt(text, index) {
  const start = text.lastIndexOf("\n", index - 1) + 1;
  let end = text.indexOf("\n", index);
  if (end === -1) end = text.length;
  return text.slice(start, end).trim().slice(0, 140);
}

function isLoader(extension, text) {
  if (JS_EXTENSIONS.has(extension)) return JS_DYNAMIC_EXEC.test(text) && JS_DECODE.test(text) && JS_UNPACK.test(text);
  if (extension === ".py") return PY_DYNAMIC_EXEC.test(text) && PY_DECODE.test(text) && PY_UNPACK.test(text);
  if (POWERSHELL_EXTENSIONS.has(extension)) return PS_DECODE.test(text) && PS_DYNAMIC_EXEC.test(text);
  if (SHELL_EXTENSIONS.has(extension)) return SHELL_DECODE_EXEC.test(text);
  return false;
}

function inspectFile(root, file) {
  const findings = [];
  const add = (rule, line, excerpt) => findings.push({ rule, file, line, excerpt });
  const extension = path.extname(file).toLowerCase();

  if (file.split("/").includes("node_modules")) add("bundled-node-modules", 0, "");

  let bytes;
  try {
    if (!fs.lstatSync(path.join(root, file)).isFile()) return findings;
    bytes = fs.readFileSync(path.join(root, file));
  } catch {
    return findings; // 색인에는 있지만 작업 폴더에서 지워진 파일
  }

  if (BINARY_EXTENSIONS.has(extension) || isExecutableImage(bytes)) {
    add("binary-file", 0, "");
    return findings;
  }

  const text = decodeText(bytes);
  if (text === null) return findings;

  if (SCRIPT_EXTENSIONS.has(extension)) {
    if (isLoader(extension, text)) add("obfuscated-loader", 0, "");
    for (const match of text.matchAll(ENCODED_BLOB)) {
      add("encoded-blob", lineOf(text, match.index), `${match[0].slice(0, 40)}... (${match[0].length} chars)`);
    }
  }

  if (QUOTED_MATERIAL_ROOTS.some((prefix) => file.startsWith(prefix))) return findings;

  const scan = (rule, patterns) => {
    for (const pattern of patterns) {
      for (const match of text.matchAll(pattern)) add(rule, lineOf(text, match.index), excerptAt(text, match.index));
    }
  };
  scan("install-autorun", INSTALL_AUTORUN);
  scan("remote-pipe-exec", REMOTE_PIPE_EXEC);
  scan("unattended-skill-install", [UNATTENDED_SKILL_INSTALL]);
  for (const match of text.matchAll(HIDDEN_INSTRUCTION_CHARS)) {
    const code = match[0].codePointAt(0).toString(16).toUpperCase();
    add("hidden-instruction-chars", lineOf(text, match.index), `U+${code}`);
  }
  return findings;
}

function checkRepo({ root, useGit = true, allowlist = ALLOWLIST } = {}) {
  const files = listFiles(root, useGit).map(toPosix);
  const all = files.flatMap((file) => inspectFile(root, file));

  const budget = new Map(allowlist.map((entry) => [`${entry.rule}\n${entry.file}`, entry.count ?? 1]));
  const findings = [];
  const allowed = [];
  for (const finding of all) {
    const key = `${finding.rule}\n${finding.file}`;
    const left = budget.get(key) ?? 0;
    if (left > 0) {
      budget.set(key, left - 1);
      allowed.push(finding);
    } else {
      findings.push(finding);
    }
  }
  // 쓰이지 않는 예외는 지워야 한다. 남겨 두면 나중에 같은 자리의 새 위반을 조용히 통과시킨다.
  const staleAllowlist = allowlist.filter((entry) => (budget.get(`${entry.rule}\n${entry.file}`) ?? 0) > 0);
  return { filesChecked: files.length, findings, allowed, staleAllowlist };
}

function main(argv) {
  const ownRoot = path.resolve(__dirname, "..");
  let root = ownRoot;
  let useGit = true;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--root") root = path.resolve(argv[++i] ?? "");
    else if (argv[i] === "--no-git") useGit = false;
    else {
      console.error("usage: node scripts/skill-safety-check.js [--root <dir>] [--no-git]");
      return 2;
    }
  }

  // 허용 목록은 이 저장소의 예외다. 다른 폴더(설치 전에 받아 둔 타사 스킬 등)는 예외 없이 본다.
  const allowlist = path.relative(ownRoot, root) === "" ? ALLOWLIST : [];
  const { filesChecked, findings, allowed, staleAllowlist } = checkRepo({ root, useGit, allowlist });
  const summaries = new Map(RULES.map((rule) => [rule.id, rule.summary]));
  console.log(`skill-safety-check: ${filesChecked} files, ${RULES.length} rules`);
  for (const finding of findings) {
    const where = finding.line ? `${finding.file}:${finding.line}` : finding.file;
    console.log(`FAIL ${finding.rule}  ${where}${finding.excerpt ? `  ${finding.excerpt}` : ""}`);
  }
  for (const rule of new Set(findings.map((finding) => finding.rule))) {
    console.log(`  ${rule}: ${summaries.get(rule)}`);
  }
  for (const entry of staleAllowlist) {
    console.log(`FAIL stale-allowlist  ${entry.file}  no ${entry.rule} finding left; remove the entry`);
  }
  for (const finding of allowed) {
    console.log(`allowed ${finding.rule}  ${finding.file}:${finding.line}`);
  }
  if (findings.length > 0 || staleAllowlist.length > 0) {
    console.log(`skill-safety-check: FAILED (${findings.length} findings, ${staleAllowlist.length} stale allowlist entries)`);
    return 1;
  }
  console.log(`skill-safety-check: passed (${allowed.length} allowlisted)`);
  return 0;
}

if (require.main === module) {
  process.exitCode = main(process.argv.slice(2));
}

module.exports = { checkRepo, RULES, ALLOWLIST };
