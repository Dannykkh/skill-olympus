#!/usr/bin/env node
"use strict";
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const shared = fs.existsSync(path.join(__dirname,'mnemo-record-store.js'))
  ? path.join(__dirname,'mnemo-record-store.js') : path.resolve(__dirname,'../../../hooks/mnemo-record-store.js');
const { journal, record, atomicJson, redact, hash, observeTurn } = require(shared);

// Stop은 대개 마지막 턴이다. 긴 세션 전체를 파싱하지 않고 UTF-8 행 단위로 거슬러 올라간다.
function* updatesNewestFirst(file) {
  const fd = fs.openSync(file, 'r');
  try {
    let offset = fs.fstatSync(fd).size;
    const fragments = [];
    while (offset > 0) {
      const size = Math.min(offset, 128 * 1024);
      const chunk = Buffer.allocUnsafe(size);
      offset -= size;
      if (fs.readSync(fd, chunk, 0, size, offset) !== size) throw new Error('Grok updates truncated');
      let end = size;
      while (end > 0) {
        const newline = chunk.lastIndexOf(10, end - 1);
        fragments.push(chunk.subarray(newline + 1, end));
        if (newline < 0 && offset > 0) break;
        const line = fragments.length === 1 ? fragments[0] : Buffer.concat(fragments.reverse());
        fragments.length = 0;
        end = newline;
        if (!line.length) continue;
        let item;
        try { item = JSON.parse(line.toString('utf8')); } catch { continue; }
        if (item?.method === 'session/update') yield item.params;
      }
    }
  } finally { fs.closeSync(fd); }
}

function editedFiles(root, { cwd, sessionId, promptId, transcriptPath }) {
  if (!promptId || typeof sessionId !== 'string' || !/^[\w-]+$/.test(sessionId) ||
      typeof cwd !== 'string' || !path.isAbsolute(cwd)) return [];
  try {
    const rel = path.relative(fs.realpathSync.native(root), fs.realpathSync.native(cwd));
    if (path.isAbsolute(rel) || rel === '..' || rel.startsWith('..' + path.sep)) return [];
    const home = process.env.GROK_HOME || path.join(os.homedir(), '.grok');
    const base = fs.realpathSync.native(path.join(home, 'sessions'));
    const expected = path.join(base, encodeURIComponent(cwd), sessionId, 'updates.jsonl');
    if (transcriptPath && (!path.isAbsolute(transcriptPath) || path.relative(expected, transcriptPath))) return [];
    if (path.relative(expected, fs.realpathSync.native(expected)) || !fs.statSync(expected).isFile()) return [];

    const statuses = new Map(), files = new Set();
    let matched = false;
    for (const row of updatesNewestFirst(expected)) {
      if (row?.sessionId !== sessionId) continue;
      const update = row.update;
      if (matched && update?.sessionUpdate === 'user_message_chunk') break;
      if (row._meta?.promptId !== promptId) continue;
      matched = true;
      const id = update?.toolCallId;
      if (typeof id !== 'string' || !id || !['tool_call','tool_call_update'].includes(update.sessionUpdate)) continue;
      // 위치와 완료 상태는 서로 다른 이벤트다. 같은 호출의 나중 결과만 인정한다.
      if (update.status && !statuses.has(id)) {
        const ok = update.status === 'completed' && !update.rawOutput?.Error && !update.error;
        statuses.set(id, ok ? update.rawOutput?.EditsApplied?.absolute_path || true : false);
      }
      const confirmed = statuses.get(id);
      if (update.kind !== 'edit' || !confirmed || !Array.isArray(update.locations)) continue;
      for (const location of update.locations) {
        const name = location?.path;
        if (typeof name !== 'string' || !name) continue;
        const absolute = path.resolve(cwd, name);
        if (confirmed !== true && (!path.isAbsolute(confirmed) || path.relative(absolute, confirmed))) continue;
        files.add(absolute);
      }
    }
    return [...files].reverse();
  } catch { return []; } // 원본이 없거나 읽는 동안 바뀌어도 대화는 보존한다.
}

// 복구 도구가 같은 턴에 같은 표식을 만들 수 있도록 식별·본문 규칙을 함께 쓴다.
const promptText = prompt => String(prompt || '').replace(/^\s*<user_query>\s*([\s\S]*?)\s*<\/user_query>\s*$/, '$1');
const eventKey = (sessionId, role, identity) => hash(`${hash(sessionId)}\0${role}\0${identity}`);
const eventRecord = (root, key, role, text, now) =>
  record(root,'grok',key,[{role,text}],{now,aliases:[`<!-- grok-event:${key} -->`]});

async function appendEvent(root, payload, now = new Date(), detailed = false) {
  // Grok은 자식 세션의 위임 지시도 UserPromptSubmit으로 보낸다.
  if (payload.subagentType) return detailed ? {status:'empty'} : false;
  const event = payload.hookEventName;
  if (event !== 'user_prompt_submit' && (event !== 'stop' || payload.reason !== 'end_turn')) return detailed ? {status:'empty'} : false;
  const role = event === 'user_prompt_submit' ? 'User' : 'Assistant';
  const raw = role === 'User' ? promptText(payload.prompt) : payload.lastAssistantMessage;
  const value = redact(raw);
  if (!value) return detailed ? {status:'empty'} : false;
  const tx = journal(root);
  const files = role === 'Assistant' ? editedFiles(root, payload) : [];
  const result = await tx.locked(async j => {
    const statePath = path.join(root,'conversations','.grok-events.json');
    const state = fs.existsSync(statePath) ? JSON.parse(fs.readFileSync(statePath,'utf8')) : {version:1,seen:{},sessions:{}};
    if (state.version !== 1 || !state.seen || !state.sessions) throw new Error('unsupported Grok event index');
    const sessionId = String(payload.sessionId || payload.transcriptPath || '') || crypto.randomUUID();
    const session = hash(sessionId);
    const previous = state.sessions[session] || {sequence:0};
    const textHash = hash(value);
    const field = ['eventId','messageId','promptId','turnId'].find(key => ['string','number'].includes(typeof payload[key]) && String(payload[key]).length);
    const repeatedPhase = previous.role === role && previous.textHash === textHash;
    const sequence = previous.sequence + (role === 'User' && (field || !repeatedPhase) ? 1 : 0);
    const identity = field ? `${field}:${payload[field]}` : `phase:${sequence}:${textHash}`;
    const key = eventKey(sessionId, role, identity);
    const entry = eventRecord(root, key, role, value, now);
    if (role === 'Assistant') observeTurn(root, entry, {
      session: payload.sessionId || 'unknown',
      turnId: String(payload.promptId || payload.turnId || ''),
      files,
    });
    j.put(entry);
    // seen는 완전한 Markdown 또는 완전한 대기 레코드가 있음을 뜻한다.
    if (!state.seen[key]) state.sessions[session] = {sequence,role,textHash};
    state.seen[key] = true;
    atomicJson(statePath,state);
    const flushed = await j.flush();
    return {status:flushed.results.get(entry.marker) || 'pending',error:flushed.error};
  });
  return detailed ? result : result.status === 'saved';
}
if (require.main === module) {
  (async () => {
    if (/^(1|true|yes)$/i.test(process.env.MNEMO_DISABLE || '')) return;
    const payload = JSON.parse(fs.readFileSync(0,'utf8').replace(/^\uFEFF+/,''));
    const result = await appendEvent(path.resolve(process.argv[2]),payload,new Date(),true);
    if (result.error) console.error(`[grok-mnemo] ${result.error}`);
    process.stdout.write(result.status === 'empty' ? 'duplicate' : result.status);
  })().catch(error => {console.error(`[grok-mnemo] ${error.message}`);process.exitCode=1;});
}
module.exports = {appendEvent, eventKey, eventRecord, promptText};
