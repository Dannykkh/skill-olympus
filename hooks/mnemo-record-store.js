#!/usr/bin/env node
"use strict";

// 각 어댑터가 해석한 레코드만 받는다. 이벤트 식별·원본 조회는 호출자가 소유한다.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { setTimeout: pause } = require("node:timers/promises");
const { storageSafe } = require("./mnemo-project-root.js");
const hash = value => crypto.createHash("sha256").update(value).digest("hex");
const redact = value => String(value || "").replace(/<private>[\s\S]*?(?:<\/private>|$)/gi, "[PRIVATE]").trim();
const runtimes = new Set(["claude", "codex", "grok", "antigravity", "devin", "opencode"]);

// Windows는 다른 프로세스가 대상 파일을 열어 둔 동안 덮어쓰는 rename을 EPERM 등으로 거부한다.
// 잠금 밖의 storageSafe가 conversations/ 파일을 하나씩 잠깐 여는 것이 그런 경우다(gotcha 121).
// 그 핸들은 곧 닫히므로 잠깐 기다렸다 다시 시도하고, 끝까지 막히면 원래 오류를 던진다.
const renameWaitsMs = [5, 10, 20, 40, 80, 160];
const renameBusyCodes = new Set(["EPERM", "EACCES", "EBUSY"]);
function pauseSync(ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); }
function replaceFile(from, to) {
  for (let attempt = 0; ; attempt++) {
    try { return fs.renameSync(from, to); } catch (error) {
      if (process.platform !== "win32" || !renameBusyCodes.has(error.code) || attempt === renameWaitsMs.length) throw error;
      pauseSync(renameWaitsMs[attempt]);
    }
  }
}

function atomicWrite(file, contents) {
  const temporary = `${file}.${process.pid}.${crypto.randomUUID()}.tmp`;
  const fd = fs.openSync(temporary, "wx", 0o600);
  try {
    try { fs.writeFileSync(fd, contents); fs.fsyncSync(fd); }
    finally { fs.closeSync(fd); }
    replaceFile(temporary, file);
  }
  finally { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); }
}

function atomicJson(file, value) {
  atomicWrite(file, JSON.stringify(value, null, 2) + "\n");
}

function ensureScaffold(root) {
  const memory = path.join(root, "memory");
  fs.mkdirSync(memory, { recursive: true });
  for (const category of ["architecture", "learned", "gotchas"]) {
    const dir = path.join(memory, category);
    fs.mkdirSync(dir, { recursive: true });
    const categoryIndex = path.join(dir, "index.md");
    if (!fs.existsSync(categoryIndex)) fs.writeFileSync(categoryIndex, `# ${category}\n`, { flag: "wx", mode: 0o600 });
  }
  const index = path.join(root, "MEMORY.md");
  if (!fs.existsSync(index)) {
    fs.writeFileSync(index, "# MEMORY.md - 프로젝트 장기기억\n\n## 키워드 인덱스\n\n| 키워드 | 상세 파일 |\n|---|---|\n\n- [설계 결정](memory/architecture/index.md)\n- [학습](memory/learned/index.md)\n- [주의사항](memory/gotchas/index.md)\n", { flag: "wx", mode: 0o600 });
  }
}

function record(root, runtime, identity, parts, options = {}) {
  if (!runtimes.has(runtime)) throw new Error("Unknown Mnemo runtime");
  const now = options.now || new Date();
  const pad = n => String(n).padStart(2, "0");
  const date = options.date || `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
  const time = now.toTimeString().slice(0, 8);
  const marker = options.marker || `<!-- mnemo-${runtime}-event:${hash(String(identity))} -->`;
  const clean = parts.map(part => ({ role: part.role, text: redact(part.text) })).filter(part => part.text);
  return { runtime, date, marker, parts: clean, aliases: options.aliases || [], uuid: options.uuid || "", globalIdentity: options.globalIdentity !== false,
    queuedAt: now.toISOString(),
    header: `---\ndate: ${date}\nproject: ${path.basename(root)}\nkeywords: []\nsummary: ""\n---\n\n# ${date}\n\n`,
    content: clean.map(part => `\n## [${time}] ${part.role}\n\n${part.text}\n`).join("") + marker + "\n" };
}

// 대화와 함께 대기열에 넣어 다른 프로세스가 미완료 쓰기를 재개해도 편집 근거를 보존한다.
function observeTurn(root, entry, { session, turnId, files = [] }) {
  const relative = new Set();
  for (const name of files) {
    if (typeof name !== "string" || !name || /[\r\n\0]/.test(name)) continue;
    const absolute = path.resolve(root, name);
    const local = path.relative(root, absolute);
    if (!local || path.isAbsolute(local) || local === ".." || local.startsWith(".." + path.sep)) continue;
    relative.add(local.split(path.sep).join("/"));
  }
  entry.observation = { session: String(session || "unknown"), turn_id: String(turnId ?? ""), files: [...relative] };
}

function rotateObservations(root, category) {
  const dir = path.join(root, "memory", category);
  const file = path.join(dir, "observations.jsonl");
  if (fs.statSync(file).size < 10 * 1024 * 1024) return;
  const offset = path.join(root, "memory", ".mnemo-distill-offset");
  if (!fs.existsSync(offset)) return;
  const match = /^(-?\d+)\s+(-?\d+)\s+(\d+)$/.exec(fs.readFileSync(offset, "utf8").trim());
  if (!match) return;
  const counts = match.slice(1);
  const lines = fs.readFileSync(file, "utf8").trimEnd().split("\n").length;
  counts[category === "gotchas" ? 0 : 1] -= lines;
  const archive = path.join(dir, "archive", "observations-" + Date.now() + "-" + crypto.randomUUID() + ".jsonl");
  fs.mkdirSync(path.dirname(archive), { recursive: true });
  replaceFile(file, archive);
  try { atomicWrite(offset, counts.join(" ")); }
  catch (error) { replaceFile(archive, file); throw error; }
}

const errorShape = /^\s*(?:(?:fatal|error|err)\s*:|Traceback \(most recent call last\)|[A-Za-z_.]*(?:Error|Exception)\s*:|(?:bash|sh|cmd|zsh)?:?[^\n]{0,40}(?:command not found|No such file or directory|Permission denied)|ENOENT|ERR_[A-Z_]+|npm ERR!|error TS\d+|error CS\d+)/im;
function saveObservation(root, entry, saved) {
  const answer = entry.parts.find(part => part.role === "Assistant");
  const id = entry.runtime === "codex" ? hash(entry.marker)
    : /^<!-- mnemo-(?:grok|antigravity|opencode)-event:([a-f0-9]{64}) -->$/.exec(entry.marker)?.[1];
  if (!answer || !id) return;
  const response = redact(answer.text);
  const failed = errorShape.test(response);
  const category = failed ? "gotchas" : "learned";
  const dir = path.join(root, "memory", category);
  const file = path.join(dir, "observations.jsonl");
  fs.mkdirSync(dir, { recursive: true });
  // Markdown만 저장한 직후 중단된 경우를 포함한다. 정상 저장에는 과거 로그를 읽지 않는다.
  if (!saved) {
    const archive = path.join(dir, "archive");
    const logs = [file];
    if (fs.existsSync(archive)) {
      for (const name of fs.readdirSync(archive)) {
        if (/^observations-.*\.jsonl$/.test(name)) logs.push(path.join(archive, name));
      }
    }
    if (logs.some(log => {
      if (!fs.existsSync(log)) return false;
      const body = fs.readFileSync(log, "utf8");
      if (body.includes('"record_id":"' + id + '"')) return true;
      // Codex shell observations predating the journal have no record_id.
      const { turn_id, session } = entry.observation;
      if (entry.runtime !== "codex" || !turn_id || !body.includes(turn_id)) return false;
      return body.split("\n").some(line => {
        if (!line.includes(turn_id)) return false;
        try {
          const row = JSON.parse(line);
          return row.cli === "codex" && row.turn_id === turn_id && row.session === session;
        } catch { return false; }
      });
    })) return;
  }
  const scrub = value => value.replace(/(api[_-]?key|token|secret|password|authorization)["'\s:=]+[A-Za-z0-9_./+=-]{8,}/gi, "$1: [REDACTED]");
  const scrubbed = scrub(response);
  const input = entry.runtime === "codex" ? scrub(redact(entry.parts.find(part => part.role === "User")?.text)) : "";
  const { session, turn_id, files } = entry.observation;
  const observation = { timestamp: entry.queuedAt, event: failed ? "turn_error" : "turn_success",
    cli: entry.runtime, session, turn_id, files, record_id: id,
    input: input.length > 1000 ? input.slice(0, 1000) + "...[truncated]" : input,
    output: scrubbed.length > 3000 ? scrubbed.slice(0, 3000) + "...[truncated]" : scrubbed };
  fs.appendFileSync(file, JSON.stringify(observation) + "\n", "utf8");
  rotateObservations(root, category);
}

function validate(entry) {
  entry.runtime ||= "codex"; // 이전 Codex 대기 파일에는 runtime이 없으므로 호환한다.
  if (!runtimes.has(entry.runtime) || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) ||
      !/^<!-- [a-z-]+:[a-zA-Z0-9-]+ -->$/.test(entry.marker) || typeof entry.content !== "string" || typeof entry.header !== "string")
    throw new Error("Invalid pending Mnemo record");
  if (typeof entry.queuedAt !== "string" || !Number.isFinite(Date.parse(entry.queuedAt))) throw new Error("Invalid pending Mnemo timestamp");
  return entry;
}

// An example may contain a verbatim copy of an entire record. Ignore closed
// Markdown fences, but never let an unfinished message hide the rest of a day.
function* unquotedMarkers(text, matches) {
  const fences = /^ {0,3}(`{3,}|~{3,})(.*)$/gm;
  let start = -1, end = -1;
  for (const hit of matches) {
    while (end <= hit.index) {
      const open = fences.exec(text);
      start = open?.index ?? Infinity;
      end = Infinity;
      if (!open) break;
      let close;
      while ((close = fences.exec(text))) {
        if (close[1][0] === open[1][0] && close[1].length >= open[1].length && !close[2].trim()) {
          end = fences.lastIndex;
          break;
        }
      }
      if (!close) start = Infinity;
    }
    if (hit.index < start) yield hit;
  }
}

// A transcript scan already has the exact match. Standalone journal checks
// must also consider later copies when an earlier marker has a damaged body.
function* markerPositions(text, marker, match) {
  if (!marker) return;
  if (match) {
    if (match[0] === marker && text.startsWith(marker, match.index)) yield match.index;
    return;
  }
  function* occurrences() {
    for (let at = text.indexOf(marker); at >= 0; at = text.indexOf(marker, at + marker.length)) {
      yield { index: at };
    }
  }
  for (const hit of unquotedMarkers(text, occurrences())) yield hit.index;
}

function completeMarker(text, entry, match) {
  // 옛 Grok/agy/Devin의 선두 표식만 남은 부분 쓰기를 완료로 판정하지 않는다.
  const parts = entry.parts || [];
  const normal = value => value.replace(/\r\n/g, "\n").replace(/## \[[0-9:]+\] (User|Assistant)/g, "## [] $1").trim();
  const expected = normal(entry.content.slice(0, entry.content.lastIndexOf(entry.marker)));
  const markers = [entry.marker];
  if (entry.runtime === "claude" && entry.uuid) {
    // Python 복구가 Stop보다 먼저 쓴 답도 UUID와 본문을 함께 대조한다.
    markers.push(`<!-- mnemo-claude-event:${hash("assistant-uuid:" + entry.uuid)} -->`);
  }
  for (const marker of markers) {
    for (const at of markerPositions(text, marker, match)) {
      // A file saved with CRLF can be up to twice the LF body length.
      const start = Math.max(0, at - 2 * entry.content.length);
      const before = normal(text.slice(start, at));
      if (before === expected || before.endsWith("\n" + expected)) return true;
    }
  }
  for (const alias of entry.aliases || []) {
    for (const position of markerPositions(text, alias, match)) {
      const next = /<!-- (?:mnemo-[a-z-]+-event|turn|turnhash|grok-event|devin-event|antigravity-turn):[A-Za-z0-9-]+ -->/.exec(text.slice(position+alias.length));
      const body = text.slice(position+alias.length, next ? position+alias.length+next.index : text.length);
      const headings = [...body.matchAll(/^## \[[0-9:]+\] (User|Assistant)\s*$/gm)];
      if (parts.every(part => headings.some((heading,i) => heading[1]===part.role &&
          body.slice(heading.index+heading[0].length,headings[i+1]?.index ?? body.length).trim()===part.text))) return true;
    }
  }
  return false;
}

function append(dir, entry) {
  validate(entry);
  const target = `${entry.date}-${entry.runtime}.md`;
  if (entry.globalIdentity) {
    for (const name of fs.readdirSync(dir)) {
      if (name === target || !name.endsWith(`-${entry.runtime}.md`)) continue;
      if (completeMarker(fs.readFileSync(path.join(dir, name), "utf8"), entry)) return false;
    }
  }
  // Check today once on the descriptor used for the append, inside the lock.
  const file = path.join(dir, target);
  let fd;
  try { fd = fs.openSync(file, "a+"); }
  catch (error) {
    // Another writer may deny write access while allowing a replay check.
    if (entry.globalIdentity && fs.existsSync(file) && completeMarker(fs.readFileSync(file, "utf8"), entry)) return false;
    throw error;
  }
  try {
    const size = fs.fstatSync(fd).size;
    if (completeMarker(fs.readFileSync(fd, "utf8"), entry)) return false;
    const bytes = Buffer.from((size ? "" : entry.header) + entry.content, "utf8");
    try {
      let written = 0;
      while (written < bytes.length) {
        const count = fs.writeSync(fd, bytes, written, bytes.length - written);
        if (!count) throw new Error("Mnemo write made no progress");
        written += count;
      }
      fs.fsyncSync(fd);
    } catch (error) { fs.ftruncateSync(fd, size); fs.fsyncSync(fd); throw error; }
    return true;
  } finally { fs.closeSync(fd); }
}

function addClaudeUuid(dir, entry) {
  if (entry.runtime !== "claude" || !entry.uuid) return;
  const file = path.join(dir, ".mnemo-index.json");
  let index = { version: 1 };
  if (fs.existsSync(file)) {
    try { index = JSON.parse(fs.readFileSync(file, "utf8")); }
    catch { throw new Error("[index-read] unreadable shared index; preserved"); }
  }
  if (!index || typeof index !== "object" || Array.isArray(index)) throw new Error("[index-read] invalid shared index; preserved");
  index.claude ||= {};
  if (typeof index.claude !== "object" || Array.isArray(index.claude)) throw new Error("[index-read] invalid Claude index; preserved");
  const ids = index.claude[entry.date] || [];
  if (!Array.isArray(ids)) throw new Error("[index-read] invalid Claude date index; preserved");
  // 자정을 넘긴 재전달은 최초 기록일의 UUID를 다음 날짜로 복제하지 않는다.
  if (!Object.values(index.claude).some(day => Array.isArray(day) && day.includes(entry.uuid))) {
    index.claude[entry.date] = [...ids, entry.uuid];
    atomicJson(file, index);
  }
}

const waits = [50, 100, 200, 400, 800, 800, 800];
async function retry(action, deadline, waitUntilDeadline = false) {
  for (let i = 0; ; i++) {
    try { return action(); } catch (error) {
      if ((!waitUntilDeadline && i === waits.length) || Date.now() >= deadline) throw error;
      // Stagger lock contenders so a burst of CLI events does not wake in 800 ms waves.
      const delay = waitUntilDeadline ? crypto.randomInt(10, Math.min(120, 30 + i * 10)) : waits[i];
      await pause(Math.min(delay, deadline - Date.now()));
    }
  }
}
function clearLock(dir, owner) {
  // Only unlink the exact claim we observed. Another process may already have
  // reclaimed a dead owner and installed its own nonempty directory here.
  if (owner) fs.unlinkSync(path.join(dir, owner));
  fs.rmdirSync(dir);
}

function acquire(dir) {
  if (fs.existsSync(dir)) {
    const files = fs.readdirSync(dir);
    if (!files.length && Date.now() - fs.statSync(dir).mtimeMs > 60000) {
      clearLock(dir);
    } else {
      const owner = files.length === 1 && files[0];
      const claim = owner && /^owner-(\d+)-[a-f0-9-]+\.json$/.exec(owner);
      // Older hooks used a fixed owner.json. Their live locks remain valid.
      const pid = owner === "owner.json" ? JSON.parse(fs.readFileSync(path.join(dir, owner), "utf8")).pid
        : claim ? Number(claim[1]) : 0;
      let dead = false;
      if (Number.isSafeInteger(pid) && pid > 0) {
        try { process.kill(pid, 0); } catch (error) { dead = error.code === "ESRCH"; }
      }
      if (!dead) throw new Error("Mnemo journal is busy");
      clearLock(dir, owner);
    }
  }
  // Publish the claim and directory together. Rename cannot replace another
  // writer's nonempty directory, including one installed during stale cleanup.
  const nonce = crypto.randomUUID();
  const staged = `${dir}.${nonce}.tmp`;
  const owner = `owner-${process.pid}-${nonce}.json`;
  fs.mkdirSync(staged);
  try {
    fs.writeFileSync(path.join(staged, owner), JSON.stringify({ pid: process.pid }), { flag: "wx", mode: 0o600 });
    fs.renameSync(staged, dir);
    return owner;
  } catch (error) {
    clearLock(staged, fs.existsSync(path.join(staged, owner)) ? owner : undefined);
    throw error;
  }
}

async function withWriteLock(dir, action) {
  const lock = path.join(dir, ".mnemo-write.lock");
  const owner = await retry(() => acquire(lock), Date.now() + 8000, true);
  try { return await action(); } finally { clearLock(lock, owner); }
}

function journal(root) {
  if (!path.isAbsolute(root)) throw new Error("Unsafe Mnemo storage");
  root = fs.realpathSync.native(root);
  if (!storageSafe(root)) throw new Error("Unsafe Mnemo storage");
  const dir = path.join(root, "conversations");
  const pending = path.join(dir, ".mnemo-pending");
  fs.mkdirSync(pending, { recursive: true });
  return {
    put(entry) {
      validate(entry);
      const file = path.join(pending, hash(`${entry.runtime}\0${entry.marker}`) + ".json");
      atomicJson(file, entry);
      return file;
    },
    async flush(ownMarkers = new Set()) {
      const deadline = Date.now() + 4000, results = new Map(), errors = [];
      const files = fs.readdirSync(pending).filter(name => /^[a-f0-9]{64}\.json$/.test(name));
      const entries = [];
      for (const name of files) {
        try { entries.push({ file: path.join(pending, name), entry: validate(JSON.parse(fs.readFileSync(path.join(pending, name), "utf8"))) }); }
        catch (error) { errors.push(error.message); }
      }
      entries.sort((a,b) => a.entry.queuedAt.localeCompare(b.entry.queuedAt) ||
        (a.entry.batchIndex ?? 0) - (b.entry.batchIndex ?? 0));
      for (const { file, entry } of entries) {
        // A live Codex shell still has post-save work. Only recover its queue
        // after that notifier exits, unless this call is delivering the same turn.
        if (Number.isSafeInteger(entry.notifyPid) && entry.notifyPid > 0 && !ownMarkers.has(entry.marker)) {
          try { process.kill(entry.notifyPid, 0); continue; }
          catch (error) { if (error.code !== "ESRCH") continue; }
        }
        try {
          if (entry.runtime === "opencode") ensureScaffold(root);
          const saved = await retry(() => append(dir, entry), deadline);
          if (entry.observation) saveObservation(root, entry, saved);
          results.set(entry.marker, saved ? "saved" : "duplicate");
          // 본문을 확인한 뒤에만 UUID를 갱신한다. 색인 실패도 대기 파일을 남겨 재시도한다.
          addClaudeUuid(dir, entry);
          fs.unlinkSync(file);
        } catch (error) {
          // 관찰까지 끝나야 저장 완료다. 이후의 Claude 색인 오류는 기존 본문 결과를 유지한다.
          if (!results.has(entry.marker)) results.set(entry.marker, "pending");
          errors.push(error.message);
        }
      }
      return { results, error: errors.join("; ") };
    },
    async locked(action) {
      return withWriteLock(dir, () => action(this));
    },
    confirmed(entry) {
      const names = entry.globalIdentity ? fs.readdirSync(dir).filter(name => name.endsWith(`-${entry.runtime}.md`))
        : [`${entry.date}-${entry.runtime}.md`];
      return names.some(name => {
        const file = path.join(dir, name);
        return fs.existsSync(file) && completeMarker(fs.readFileSync(file, "utf8"), entry);
      });
    },
  };
}

async function storeRecords(root, entries) {
  const tx = journal(root);
  // 밀리초가 같아도 해시 파일명 순서가 입력·응답의 순서를 바꾸지 않게 한다.
  const files = entries.map((entry, batchIndex) => tx.put({ ...entry, batchIndex }));
  let flushed = { results: new Map(), error: "" };
  let statuses = entries.map(() => "pending");
  try {
    await tx.locked(async j => {
      flushed = await j.flush(new Set(entries.map(entry => entry.marker)));
      // A replay can publish the same pending name while another writer flushes
      // it. Confirm the body under the lock instead of treating queue presence
      // as proof that this record is still missing.
      statuses = entries.map(entry => flushed.results.get(entry.marker) || (j.confirmed(entry) ? "duplicate" : "pending"));
    });
  }
  catch (error) { flushed.error = error.message; }
  return { statuses, error: flushed.error, savedCount: [...flushed.results.values()].filter(status => status === "saved").length,
    pendingFiles: files.filter((file,i) => statuses[i] === "pending") };
}

module.exports = { ensureScaffold, record, journal, storeRecords, atomicJson, redact, hash, observeTurn, completeMarker, unquotedMarkers, rotateObservations };

const recoveryDigest = /^(missing|[a-f0-9]{64})$/;
const isMap = value => value !== null && typeof value === "object" && !Array.isArray(value);

function validateRecoveryIndex(contents) {
  let index;
  try { index = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(contents)); }
  catch { throw new Error("invalid recovery index"); }
  if (!isMap(index) || index.version !== 1 || !isMap(index.claude)) throw new Error("invalid recovery index");
  for (const key of ["claude", "codex", "codex_aborted"]) {
    if (!(key in index)) continue;
    if (!isMap(index[key]) || !Object.values(index[key]).every(ids => Array.isArray(ids) && ids.every(id => typeof id === "string"))) {
      throw new Error("invalid recovery index entries");
    }
  }
}

function checkRecoveryInput(file, expected, label) {
  const info = fs.lstatSync(file, { throwIfNoEntry: false });
  if (info && !info.isFile()) throw new Error(label + " is not a regular file");
  if ((info ? hash(fs.readFileSync(file)) : "missing") !== expected) {
    throw new Error(label + " changed during recovery; retry");
  }
}

// A recovery must not overwrite a live hook's response, even if that hook never
// touches the index. Check every input before publishing any file, index last.
async function commitRecoveryIndex(dir, expected, command) {
  const input = new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(0));
  const batch = command === "commit-index" ? { index: input, runtime: "claude", expected: {}, updates: {} } : JSON.parse(input);
  if (!isMap(batch) || !["claude", "codex"].includes(batch.runtime) || !isMap(batch.expected) || !isMap(batch.updates)) {
    throw new Error("invalid recovery request");
  }
  if (batch.index !== null && typeof batch.index !== "string") throw new Error("invalid recovery index");
  if (!fs.lstatSync(dir).isDirectory()) throw new Error("invalid recovery directory");
  const filename = new RegExp(`^\\d{4}-\\d{2}-\\d{2}-${batch.runtime}\\.md$`);
  for (const [name, digest] of Object.entries(batch.expected)) {
    if (!filename.test(name) || typeof digest !== "string" || !recoveryDigest.test(digest)) throw new Error("invalid recovery input");
  }
  for (const [name, text] of Object.entries(batch.updates)) {
    if (!Object.hasOwn(batch.expected, name) || typeof text !== "string") throw new Error("invalid recovery update");
  }
  const contents = batch.index === null ? null : Buffer.from(batch.index, "utf8");
  if (contents) validateRecoveryIndex(contents);
  await withWriteLock(dir, () => {
    const file = path.join(dir, ".mnemo-index.json");
    checkRecoveryInput(file, expected, "index");
    // A late Codex delivery may have created tomorrow's file for yesterday's turn.
    if (batch.runtime === "codex" && fs.readdirSync(dir).some(name => filename.test(name) && !Object.hasOwn(batch.expected, name))) {
      throw new Error("conversation dates changed during recovery; retry");
    }
    for (const [name, digest] of Object.entries(batch.expected)) checkRecoveryInput(path.join(dir, name), digest, name);
    for (const [name, text] of Object.entries(batch.updates)) atomicWrite(path.join(dir, name), text);
    if (contents) atomicWrite(file, contents);
  });
}

if (require.main === module) {
  const [command, dir, expected] = process.argv.slice(2);
  if (!["commit-index", "commit-recovery"].includes(command) || !dir || !path.isAbsolute(dir) || !recoveryDigest.test(expected ?? "")) {
    process.exitCode = 2;
  } else {
    commitRecoveryIndex(dir, expected, command).catch(error => { console.error(error.message); process.exitCode = 1; });
  }
}
