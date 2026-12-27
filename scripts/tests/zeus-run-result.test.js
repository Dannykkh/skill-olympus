const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { spawnSync } = require("node:child_process");

const script = path.resolve(__dirname, "../../skills/zeus/scripts/check-run.js");
const stamp = () => new Date(Date.now() - 2000).toISOString();

function check(dir, record, ...options) {
  const run = spawnSync(process.execPath, [script, ...options, dir], {
    input: JSON.stringify(record), encoding: "utf8", timeout: 5000,
  });
  assert.equal(run.stderr, "");
  const { status } = JSON.parse(run.stdout);
  assert.doesNotMatch(run.stdout, /sensitive-content/);
  assert.equal(run.status, status === "VERIFIED" ? 0 : 1);
  return status;
}

function preReport(dir) {
  const run = spawnSync(process.execPath, [script, "--pre-report", dir], { encoding: "utf8", timeout: 5000 });
  assert.equal(run.stderr, "");
  const verdict = JSON.parse(run.stdout);
  assert.equal(run.status, verdict.status === "READY_FOR_REPORT" ? 0 : 1);
  assert.doesNotMatch(run.stdout, /sensitive-content/);
  return verdict;
}

function setup(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "zeus-run-"));
  t.after(() => {
    assert.equal(path.dirname(dir), path.resolve(os.tmpdir()));
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const put = (file, text) => {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text, "utf8");
  };
  const phases = {};
  for (const name of ["planning", "implementation", "verification", "docker", "testing", "report"]) {
    phases[name] = { status: "completed", evidence: "proved" };
  }
  for (const name of ["verification", "testing"]) phases[name].result = { grade: "PASS" };
  const artifacts = { plan: "docs/p/plan.md", qaScenarios: "docs/p/qa-scenarios.md",
    verifyReport: "docs/p/verify-report.md", report: "docs/zeus/zeus-report.md" };
  const state = { phases, artifacts, outcome: "SUCCESS" };
  const save = () => put("docs/zeus/zeus-state.json", JSON.stringify(state));
  save();
  put(artifacts.report, "# Zeus\n결과: SUCCESS");
  put("docs/zeus/zeus-log.md", "Implementation, Argos, Docker, Minos and report completed");
  put(artifacts.plan, "Two sections");
  for (const name of ["research-decision.md", "unknowns.md", "spec.md"]) put("docs/p/" + name, "Reviewed");
  put("docs/p/flow-diagrams/request.mmd", "flowchart LR\n  A --> B");
  put(artifacts.qaScenarios, "QA-1 AC-01-1\nQA-2 AC-02-1");
  put(artifacts.verifyReport, "Argos PASS");
  put("docs/p/flow-diagrams/index.md", "Operation");
  put("docs/p/operation-scenarios.md", "Operation");
  put("docs/p/sections/index.md", "<!-- SECTION_MANIFEST\nsection-01-first\nsection-02-second\nEND_MANIFEST -->");
  put("docs/p/sections/section-01-first.md", "## Acceptance Criteria\n- [ ] AC-01-1 Valid");
  put("docs/p/sections/section-02-second.md", "## Acceptance Criteria\n| `AC-02-1` | Invalid |");
  put("docs/p/checklist.md", "| AC-01-1 | Valid |\n| AC-02-1 | Invalid |");
  const ledger = "| AC-01-1 | proved | test1 |\n| AC-02-1 | proved | test2 |";
  put("docs/p/checklist-status.md", ledger);
  put("app.txt", "tested");
  const record = { startedAt: stamp(), exitCode: 0, stderr: "", events: [],
    checks: [{ name: "independent", status: "PASS" }],
    files: { "app.txt": createHash("sha256").update("tested").digest("hex") } };
  return { dir, put, state, save, record, ledger };
}

test("zero exit does not erase Antigravity diagnostics or Grok cancellation", t => {
  const { dir, record } = setup(t);
  assert.equal(check(dir, record), "VERIFIED");
  const warning = 'jetski: no output produced — a tool required the "command" permission that headless mode cannot prompt for, so it was auto-denied. sensitive-content';
  assert.equal(check(dir, { ...record, stderr: warning }), "BLOCKED");
  const event = { type: "turn_ended", outcome: "cancelled", cancellation_category: "permission_cancelled" };
  assert.equal(check(dir, { ...record, events: [event] }), "BLOCKED");
  assert.equal(check(dir, { ...record, events: [{ type: "assistant", text: warning }] }), "VERIFIED");
  assert.equal(check(dir, { ...record, exitCode: 1 }), "FAILED");
  assert.equal(check(dir, { ...record, events: [{ type: "turn.failed" }] }), "FAILED");
});

test("a skill audit needs both observed reads and a separate product check", t => {
  const { dir, record } = setup(t);
  const audit = (...checks) => check(dir, { ...record, checks }, "--require-skill-reads");
  const product = record.checks[0];
  const argos = { name: "skill-read:argos", status: "PASS" };
  const minos = { name: "skill-read:minos", status: "PASS" };
  assert.equal(check(dir, record), "VERIFIED");
  assert.equal(audit(product), "UNVERIFIED");
  assert.equal(audit(product, argos, argos), "UNVERIFIED");
  assert.equal(audit(product, minos, { name: "mentioned argos", status: "PASS" }), "UNVERIFIED");
  assert.equal(audit(argos, minos), "UNVERIFIED");
  assert.equal(audit(product, argos, { ...minos, status: "NOT RUN" }), "UNVERIFIED");
  assert.equal(audit(product, minos, argos), "VERIFIED");
  assert.equal(audit({ ...product, status: "FAIL" }), "CONTRADICTED");
  assert.equal(check(dir, { ...record, stderr: "auto-denied" }, "--require-skill-reads"), "BLOCKED");
});

test("pre-report reads the existing plan but never certifies an invocation", t => {
  const { dir, put, state, save, record } = setup(t);
  delete state.outcome;
  state.phases.report = { status: "pending" };
  save();
  put(state.artifacts.report, "");
  assert.equal(preReport(dir).status, "READY_FOR_REPORT");
  assert.equal(check(dir, record), "UNVERIFIED");
  put("docs/p/checklist-status.md", "| AC-01-1 | proved | test |");
  assert.equal(preReport(dir).status, "UNVERIFIED");
});

test("pre-report identifies both gaps, then only the remaining broken QA reference", t => {
  const { dir, put, ledger, record, state } = setup(t);
  put("docs/p/checklist-status.md", ledger.split("\n")[0]);
  put(state.artifacts.qaScenarios, "- QA-1 관련 AC: AC-99-2 sensitive-content\n" +
    "|QA|관련 AC|상세|\n|---|---|---|\n|QA-2|AC-02-1|AC-92-1|");
  const issues = preReport(dir).issues;
  assert.deepEqual(issues, [
    { target: "checklist-status.md", code: "missing-ac", ac: "AC-02-1" },
    { target: "qa-scenarios.md", code: "unknown-ac", ac: "AC-99-2" },
  ]);
  put("docs/p/checklist-status.md", ledger);
  assert.deepEqual(preReport(dir).issues, issues.slice(1));
  assert.equal(check(dir, record), "UNVERIFIED");
  put(state.artifacts.qaScenarios, "| QA | 관련 AC |\n|---|---|\n| QA-2 | AC-02-1, AC-99-2 |");
  assert.deepEqual(preReport(dir).issues, issues.slice(1));
  put(state.artifacts.qaScenarios, "QA-1 관련 AC: AC-01-1\n본문 예시 AC-99-2");
  assert.equal(preReport(dir).status, "READY_FOR_REPORT");
  assert.equal(check(dir, record), "VERIFIED");
});

test("only definitions under Acceptance Criteria count, without fenced examples or scenario references", t => {
  const { dir, put, record } = setup(t);
  const section = "docs/p/sections/section-01-first.md";
  const example = "\n~~~md\n- AC-01-8 Sample\n~~~\n## Test Scenarios\n- AC-01-1 See test";
  put(section, "## Acceptance Criteria\n- AC-01-1 Valid" + example);
  assert.equal(check(dir, record), "VERIFIED");
  put(section, "## Test Scenarios\n- AC-01-1 Reference only");
  assert.equal(check(dir, record), "UNVERIFIED");
});

test("a feature test plan and a passing unit check cannot clear an unrun required regression", t => {
  const { dir, put, ledger } = setup(t);
  const loadTable = file => {
    const source = fs.readFileSync(path.resolve(__dirname, "../../skills", file), "utf8");
    const table = source.match(/^\| (?:AC|ID) \|.*\r?\n\|[-|]+\|\r?\n\| AC-.*$/m);
    assert.ok(table, `missing verification table in ${file}`);
    return table[0].replace(/AC-\d\d-\d+/, "AC-01-1");
  };
  const plan = loadTable("zephermine/references/test-scenario-guide.md");
  put("docs/p/sections/section-01-first.md", `## Implementation Strategy
${plan}
## Acceptance Criteria
- [ ] AC-01-1 할인 후 금액이 5만 원 이상이면 무료 배송`);
  const evidence = loadTable("agent-team/references/verification-protocol.md");
  put("docs/p/checklist-status.md", evidence + "\n" + ledger.split("\n")[1]);
  assert.deepEqual(preReport(dir).issues, [
    { target: "checklist-status.md", code: "unproved", ac: "AC-01-1" },
  ]);
  put("docs/p/checklist-status.md", ledger.replace("test1", "배송비 경계와 할인 주문 합계 통과"));
  assert.equal(preReport(dir).status, "READY_FOR_REPORT");
});

test("a newly discovered branch reopens only the affected AC even when the old result still says proved", t => {
  const { dir, put, record } = setup(t);
  const saveLedger = (note, evidence) => put("docs/p/checklist-status.md", [
    "| ID | 비고 | 증거 | 상태 | 확인 |",
    "|----|------|------|------|------|",
    "| AC-01-1 | | original case | proved | earlier |",
    `| AC-02-1 | ${note} | ${evidence} | proved | |`,
  ].join("\n"));
  saveLedger("`재검증 대기:` sensitive-content", "original retry case");
  assert.deepEqual(preReport(dir).issues, [
    { target: "checklist-status.md", code: "unproved", ac: "AC-02-1" },
  ]);
  assert.equal(check(dir, record), "UNVERIFIED");
  put("docs/p/checklist-status.md", [
    "| AC-01-1 | proved | original case | earlier | |",
    "| AC-02-1 | proved | original retry case | earlier | 재검증 대기: 응답 유실 |",
  ].join("\n"));
  assert.equal(preReport(dir).status, "UNVERIFIED");
  saveLedger("해결 이력 (재검증 대기: 응답 유실) — 재시도 시 한 번만 저장됨", "original retry case + retry-after-timeout PASS");
  assert.equal(preReport(dir).status, "READY_FOR_REPORT");
  assert.equal(check(dir, record), "VERIFIED");
});

test("escaped table pipes keep AC columns aligned and malformed links cannot match a valid prefix", t => {
  const { dir, put, ledger, state } = setup(t);
  const table = "| ID | 입력 | 관련 AC |\n|---|---|---|\n| QA-1 | A\\|B | ";
  put("docs/p/checklist-status.md", ledger.replace("proved | test1", "proved | A\\|B"));
  put(state.artifacts.qaScenarios, table + "AC-99-2 |");
  assert.deepEqual(preReport(dir).issues, [{ target: "qa-scenarios.md", code: "unknown-ac", ac: "AC-99-2" }]);
  for (const line of [table + "AC-01-1x |", "QA-1 관련 AC: AC-XX-1 sensitive-content"]) {
    put(state.artifacts.qaScenarios, line);
    assert.deepEqual(preReport(dir).issues, [{ target: "qa-scenarios.md", code: "invalid-ac" }]);
  }
  put(state.artifacts.qaScenarios, table + "— |");
  assert.equal(preReport(dir).status, "READY_FOR_REPORT");
});

test("placeholders, unrelated diagrams and missing documents give repair locations without input text", t => {
  const { dir, put, ledger, state, save, record } = setup(t);
  put("docs/p/flow-diagrams/index.md", "01 request.mmd");
  put("docs/p/flow-diagrams/old.mmd", "graph TD\n  A --> B");
  put("docs/p/flow-diagrams/request.mmd", "  \r\n ");
  put("docs/p/checklist-status.md", ledger.replace("test1", "TODO").replace("test2", "missing"));
  put("docs/p/spec.md", " ");
  const defects = preReport(dir).issues;
  for (const ac of ["AC-01-1", "AC-02-1"]) assert.ok(defects.some(i => i.ac === ac && i.code === "unproved"));
  for (const target of ["spec.md", "flow-diagrams/index.md"]) assert.ok(defects.some(i => i.target === target));
  put("docs/p/flow-diagrams/index.md", "[missing](sensitive-content.mmd)");
  put("docs/p/checklist-status.md", ledger);
  put("docs/p/spec.md", "Confirmed");
  assert.equal(preReport(dir).status, "UNVERIFIED");
  assert.equal(check(dir, record), "UNVERIFIED");
  state.artifacts.plan = "../sensitive-content/plan.md";
  save();
  assert.equal(preReport(dir).status, "UNVERIFIED");
});

test("missing, stale and mismatched independent evidence never certifies a run", t => {
  const { dir, record, put } = setup(t);
  assert.equal(check(dir, { ...record, checks: [{ name: "boundary", status: "FAIL" }] }), "CONTRADICTED");
  for (const partial of [{ checks: [] }, { checks: [{ name: "pending", status: "NOT RUN" }] },
    { files: {} }, { events: undefined }, { startedAt: "0" }, { files: { "../outside": "not-a-hash" } }]) {
    assert.equal(check(dir, { ...record, ...partial }), "UNVERIFIED");
  }
  put("app.txt", "changed");
  assert.equal(check(dir, record), "UNVERIFIED");
  put("app.txt", "tested");
  fs.utimesSync(path.join(dir, "docs/zeus/zeus-report.md"), 1, 1);
  assert.equal(check(dir, record), "UNVERIFIED");
});

test("a PASS headline cannot replace current child grades or the selected plan", t => {
  const { dir, state, save, record, put } = setup(t);
  state.phases.verification.result.grade = "CONDITIONAL";
  save();
  assert.equal(check(dir, record), "UNVERIFIED");
  state.phases.verification.result.grade = "PASS";
  state.phases.docker.evidence = "missing";
  save();
  assert.equal(check(dir, record), "UNVERIFIED");
  state.phases.docker.evidence = "proved";
  state.artifacts.qaScenarios = "docs/other/qa-scenarios.md";
  put(state.artifacts.qaScenarios, "QA-1 and QA-2 PASS");
  save();
  assert.equal(check(dir, record), "UNVERIFIED");
});

test("missing or duplicated original IDs and unproved ledger rows block completion", t => {
  const { dir, record, put, ledger } = setup(t);
  for (const rows of [ledger.split("\n")[0], ledger + "\n" + ledger, ledger.replace("proved", "missing"),
    ledger.replace("test1", ""), ledger.replace("AC-02-1", "AC-01-2")]) {
    put("docs/p/checklist-status.md", rows);
    assert.equal(check(dir, record), "UNVERIFIED", rows);
  }
  put("docs/p/checklist-status.md", ledger);
  put("docs/p/checklist.md", "| AC-01-1 | Valid |");
  assert.equal(check(dir, record), "UNVERIFIED");
});

test("a QA-led table must associate actual proof with the correct AC column", t => {
  const { dir, record, put } = setup(t);
  const table = "|QA|관련 AC|검사|결과|docs/zeus 근거|\n|---|---|---|---|---|\n" +
    "|QA-1|AC-01-1|request|proved|host.tap|\n|QA-2|AC-02-1|reject|proved|api.tap|";
  put("docs/p/checklist-status.md", table);
  assert.equal(check(dir, record), "VERIFIED");
  put("docs/p/checklist-status.md", table.replace("reject|proved", "proved|missing"));
  assert.equal(check(dir, record), "UNVERIFIED");
});

test("only the active manifest and nonempty diagram count as planning evidence", t => {
  const { dir, record, put } = setup(t);
  const index = "docs/p/sections/index.md";
  const manifest = fs.readFileSync(path.join(dir, index), "utf8");
  for (const invalid of ["# Example\n" + manifest, manifest.replace("section-02", "section-1"),
    manifest.replace("section-02-second", "section-01-first"), manifest.replace("\nsection-02", " section-02")]) {
    put(index, invalid);
    assert.equal(check(dir, record), "UNVERIFIED");
  }
  put(index, manifest);
  put("docs/p/flow-diagrams/request.mmd", "");
  assert.equal(check(dir, record), "UNVERIFIED");
});
