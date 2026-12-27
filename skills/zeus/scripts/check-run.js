#!/usr/bin/env node
// Inspect in-progress evidence separately from the caller's final observations.
// Never echo raw CLI data.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const phases = ['planning', 'implementation', 'verification', 'docker', 'testing'];
const result = (status, reason) => ({ status, reason });

// Ignore examples and only take definitions from the section's canonical heading.
function* lines(markdown, criteria = false) {
  let fence, active = !criteria;
  for (const raw of markdown.split(/\r?\n/)) {
    const line = raw.trim();
    if (fence) {
      if (line.startsWith(fence) && [...line].every(c => c === fence[0])) fence = null;
      continue;
    }
    fence = /^(\x60{3,}|~{3,})/.exec(line)?.[1];
    if (fence) continue;
    if (criteria && /^#{1,2}\s/.test(line)) active = /^##\s+Acceptance Criteria\b/i.test(line);
    if (active) yield line.replace(/[\x60*]/g, '').trim();
  }
}

function tableCells(line) {
  return line.slice(1).split(/(?<!\\)\|/).map(cell => cell.trim());
}

function rows(markdown, target, issue, section) {
  const ledger = target === 'checklist-status.md';
  const found = new Map();
  let columns = { id: 0, status: 1, evidence: 2, notes: 4 };
  for (const clean of lines(markdown, !!section)) {
    const cells = tableCells(clean);
    if (ledger && clean.startsWith('|')) {
      const id = cells.findIndex(cell => /^(?:ID|AC(?: ID)?|관련 AC)$/i.test(cell));
      if (id >= 0) {
        columns = { id, status: cells.findIndex(cell => /^(?:상태|결과|최종 판정|status)$/i.test(cell)),
          evidence: cells.findIndex(cell => /(?:증거|근거|evidence)$/i.test(cell)),
          notes: cells.findIndex(cell => /^(?:비고|notes?)$/i.test(cell)) };
        continue;
      }
    }
    const id = clean.startsWith('|') ? cells[columns.id] :
      /^[-+]\s+(?:\[[ xX]\]\s+)?(AC-\S+)/.exec(clean)?.[1];
    if (!id?.startsWith('AC-')) continue;
    if (!/^AC-\d{2}-[1-9]\d*$/.test(id) || (section && !id.startsWith('AC-' + section + '-'))) {
      issue(target, 'invalid-ac');
      continue;
    }
    if (found.has(id)) issue(target, 'duplicate-ac', id);
    found.set(id, ledger ? {
      status: cells[columns.status],
      evidence: cells[columns.evidence],
      pending: /^재검증\s*대기\s*[:：]/.test(cells[columns.notes] ?? ''),
    } : clean);
  }
  return found;
}

// QA can cover several criteria or none. Only explicit links are authoritative.
function qaReferences(markdown) {
  const ids = new Set();
  let column = -1;
  for (const line of lines(markdown)) {
    let refs;
    if (line.startsWith('|')) {
      const cells = tableCells(line);
      const header = cells.findIndex(cell => /^관련\s*AC$/i.test(cell));
      if (header >= 0) { column = header; continue; }
      refs = cells[column];
    } else {
      column = -1;
      refs = /관련\s*AC\s*[:：]\s*(AC-[\w-]+(?:[\s,·/]+AC-[\w-]+)*)/i.exec(line)?.[1];
    }
    for (const id of refs?.match(/\bAC-[\w-]+/gi) || []) ids.add(id);
  }
  return ids;
}

function checkPlan(sibling, issue) {
  // Targets are fixed labels or validated section numbers, never input paths or document text.
  function markdown(name, target = name) {
    try {
      const text = fs.readFileSync(sibling(name), 'utf8').trim();
      if (text) return text;
    } catch { /* missing or outside the project */ }
    issue(target, 'missing-or-invalid');
    return '';
  }
  const index = markdown('sections/index.md');
  const manifest = /^<!-- SECTION_MANIFEST[ \t]*\r?\n([\s\S]+?)\r?\nEND_MANIFEST -->/.exec(index);
  if (!manifest || index.split('<!-- SECTION_MANIFEST').length !== 2) {
    if (index) issue('sections/index.md', 'invalid-manifest');
    return;
  }
  const expected = new Set();
  const sections = new Set();
  const removed = new Set();
  for (const line of manifest[1].split(/\r?\n/)) {
    const section = line.trim();
    const number = /^section-(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*$/.exec(section)?.[1];
    if (!number || number === '00' || sections.has(number)) {
      issue('sections/index.md', 'invalid-manifest');
      return;
    }
    sections.add(number);
    const target = 'section-' + number;
    const content = markdown('sections/' + section + '.md', target);
    if (!content) return;
    const items = rows(content, target, issue, number);
    if (!items.size) {
      issue(target, 'missing-criteria');
      return;
    }
    for (const [id, row] of items) {
      if (/\(삭제\s*—\s*[^\s)]+[^)]*\)/.test(row)) removed.add(id);
      else expected.add(id);
    }
  }
  if (!expected.size) issue('sections/index.md', 'no-active-ac');
  for (const target of ['checklist.md', 'checklist-status.md']) {
    const text = markdown(target);
    if (!text) continue;
    const list = rows(text, target, issue);
    for (const id of list.keys()) {
      if (!expected.has(id) && !removed.has(id)) issue(target, 'unknown-ac', id);
    }
    for (const id of expected) {
      if (!list.has(id)) { issue(target, 'missing-ac', id); continue; }
      if (target === 'checklist-status.md') {
        const { status, evidence, pending } = list.get(id);
        if (pending || status !== 'proved' || !evidence ||
            /^(?:[-—]|N\/A|NOT RUN|UNVERIFIED|TODO|TBD|missing|weak|contradicted|미확인|미실행)$/i.test(evidence)) {
          issue(target, 'unproved', id);
        }
      }
    }
  }
  for (const id of qaReferences(markdown('qa-scenarios.md'))) {
    if (!/^AC-\d{2}-[1-9]\d*$/.test(id)) issue('qa-scenarios.md', 'invalid-ac');
    else if (!expected.has(id)) issue('qa-scenarios.md', 'unknown-ac', id);
  }
  for (const name of ['research-decision.md', 'unknowns.md', 'spec.md', 'operation-scenarios.md']) markdown(name);
  const target = 'flow-diagrams/index.md';
  const flows = markdown(target);
  if (!flows) return;
  const names = new Set(flows.match(/[\p{L}\p{N}_.-]+\.mmd\b/gu));
  const present = file => {
    try { return !!fs.readFileSync(sibling('flow-diagrams/' + file), 'utf8').trim(); }
    catch { return false; }
  };
  const ok = names.size ? [...names].every(present) :
    fs.readdirSync(path.dirname(sibling(target))).some(file => file.endsWith('.mmd') && present(file));
  if (!ok) issue(target, 'missing-diagram');
}

function processFailure({ events, exitCode, stderr, checks }) {
  if (!Array.isArray(events) || typeof stderr !== 'string' ||
      events.some(e => !e || typeof e !== 'object' || Array.isArray(e))) {
    return result('UNVERIFIED', 'missing process observations');
  }
  const denied = /auto-denied|permission_cancelled|no output produced .*permission/i.test(stderr) ||
    events.some(e => e.cancellation_category === 'permission_cancelled' ||
      (e.type === 'permission_resolved' && ['cancelled', 'denied'].includes(e.decision)));
  if (denied) return result('BLOCKED', 'permission denied or cancelled');
  if (exitCode !== 0 || events.some(e => e.is_error === true ||
      e.type === 'turn.failed' || (e.type === 'turn_ended' && e.outcome === 'cancelled') ||
      (e.event === 'result' && e.result?.status === 'ERROR'))) {
    return result('FAILED', 'unsuccessful invocation');
  }
  if (Array.isArray(checks) && checks.some(c => c?.status === 'FAIL')) {
    return result('CONTRADICTED', 'independent check failed');
  }
  return null;
}

function inspectRun(project, run, preReport, requireSkillReads) {
  if (!preReport) {
    const failure = processFailure(run);
    if (failure) return failure;
  }
  const { startedAt, checks, files } = run;
  const start = preReport ? 0 : Date.parse(startedAt);
  if (!preReport && (typeof startedAt !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(startedAt) ||
      !Number.isFinite(start) || start > Date.now())) {
    return result('UNVERIFIED', 'invalid invocation start');
  }
  const root = fs.realpathSync(project);
  function local(name, current = false) {
    if (typeof name !== 'string' || !name || path.isAbsolute(name)) throw Error();
    const file = fs.realpathSync(path.resolve(root, name));
    const rel = path.relative(root, file);
    if (path.isAbsolute(rel) || rel.split(path.sep)[0] === '..') throw Error();
    const info = fs.statSync(file);
    if (!info.isFile() || !info.size || (current && info.mtimeMs < start)) throw Error();
    return file;
  }
  const state = JSON.parse(fs.readFileSync(local('docs/zeus/zeus-state.json', true), 'utf8').replace(/^\uFEFF/, ''));
  local('docs/zeus/zeus-log.md', true);
  if (!preReport) {
    local('docs/zeus/zeus-report.md', true);
    if (state.outcome !== 'SUCCESS' || state.phases?.report?.status !== 'completed') {
      return result('UNVERIFIED', 'final verdict incomplete');
    }
  }
  const issues = [];
  const issue = (target, code, ac) => issues.push(ac ? { target, code, ac } : { target, code });
  for (const key of phases) {
    const phase = state.phases?.[key];
    if (phase?.status !== 'completed' || phase.evidence !== 'proved') issue(key, 'incomplete-phase');
    if (['verification', 'testing'].includes(key) && phase?.result?.grade !== 'PASS') issue(key, 'grade-not-pass');
  }
  const artifacts = state.artifacts || {};
  let plan;
  try { plan = local(artifacts.plan); } catch { /* report the field, never its contents */ }
  if (!plan || path.basename(plan) !== 'plan.md') {
    issue('artifacts.plan', 'missing-or-invalid');
  } else {
    const dir = path.dirname(plan);
    for (const [field, file] of [['qaScenarios', 'qa-scenarios.md'], ['verifyReport', 'verify-report.md']]) {
      let candidate;
      try { candidate = local(artifacts[field]); } catch { /* missing or invalid */ }
      if (candidate !== path.join(dir, file)) issue('artifacts.' + field, 'plan-mismatch');
    }
    checkPlan(name => local(path.join(path.dirname(artifacts.plan), name)), issue);
  }
  if (issues.length) {
    const failure = result('UNVERIFIED', 'incomplete plan, acceptance ledger or phase verdict');
    return preReport ? { ...failure, issues } : failure;
  }
  if (preReport) return result('READY_FOR_REPORT', 'plan, ledger and phase grades present');
  if (!Array.isArray(checks) || !checks.length ||
      checks.some(c => c?.status !== 'PASS' || typeof c.name !== 'string' || !c.name.trim()) ||
      !files || typeof files !== 'object' || Array.isArray(files) || !Object.keys(files).length) {
    return result('UNVERIFIED', 'independent evidence missing');
  }
  if (requireSkillReads) {
    const names = new Set(checks.map(c => c.name.trim()));
    if (!names.has('skill-read:argos') || !names.has('skill-read:minos') ||
        !checks.some(c => !c.name.trim().startsWith('skill-read:'))) {
      return result('UNVERIFIED', 'Argos and Minos reads and an independent product check required');
    }
  }
  for (const [file, hash] of Object.entries(files)) {
    if (crypto.createHash('sha256').update(fs.readFileSync(local(file))).digest('hex') !== hash) {
      return result('UNVERIFIED', 'tested files changed');
    }
  }
  return result('VERIFIED', 'invocation and supplied evidence agree');
}

if (require.main === module) {
  let verdict;
  try {
    const args = process.argv.slice(2);
    const preReport = args[0] === '--pre-report';
    const requireSkillReads = args[0] === '--require-skill-reads';
    if (preReport || requireSkillReads) args.shift();
    if (args.length > 1 || args[0]?.startsWith('--')) throw Error();
    const project = args[0] || process.cwd();
    const run = preReport ? {} : JSON.parse(fs.readFileSync(0, 'utf8').replace(/^\uFEFF/, ''));
    verdict = inspectRun(project, run, preReport, requireSkillReads);
  } catch {
    verdict = result('UNVERIFIED', 'invalid input or missing, stale or invalid project evidence');
  }
  process.stdout.write(JSON.stringify(verdict) + '\n');
  process.exitCode = ['VERIFIED', 'READY_FOR_REPORT'].includes(verdict.status) ? 0 : 1;
}
