const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..", "..");
const read = (relativePath) =>
  fs.readFileSync(path.join(repoRoot, relativePath), "utf8");

const GUIDE = "skills/zephermine/references/acceptance-checklist-guide.md";
const STATES = ["proved", "weak", "missing", "contradicted"];

// 완료 기준은 젭마인이 ID로 정의하고 구현·감리 하네스가 같은 장부로 이행한다.
// 한 스킬이라도 가이드를 가리키지 않으면 그 경로에서 약속이 다시 끊긴다.
const CONSUMERS = [
  "skills/zephermine/SKILL.md",
  "skills/agent-team/SKILL.md",
  "skills/agent-team/references/artifacts-review.md",
  "skills/agent-team-codex/SKILL.md",
  "skills/orchestrator/commands/workpm.md",
  "skills/orchestrator/commands/workpm-mcp.md",
  "skills/auto-continue-loop/SKILL.md",
  "skills/minos/SKILL.md",
  "skills/argos/SKILL.md",
  "skills/clio/SKILL.md",
];

test("acceptance checklist guide defines IDs, files and the four states", () => {
  const guide = read(GUIDE);
  assert.match(guide, /AC-<NN>-<k>/);
  assert.match(guide, /checklist\.md/);
  assert.match(guide, /checklist-status\.md/);
  for (const state of STATES) {
    assert.match(guide, new RegExp(`\`${state}\``), `guide is missing state ${state}`);
  }
});

test("every harness that plans, builds or audits points at the shared guide", () => {
  for (const file of CONSUMERS) {
    const text = read(file);
    assert.match(text, /acceptance-checklist-guide\.md/, `${file} does not reference the guide`);
    if (file !== "skills/zephermine/SKILL.md") {
      assert.match(text, /checklist-status\.md/, `${file} does not use the status ledger`);
    }
  }
});

test("the planning QA example keeps its IDs and AC mapping through Minos input and report", () => {
  const design = read("skills/zephermine/references/operation-qa-guide.md");
  const minos = read("skills/minos/SKILL.md");
  const report = read("skills/minos/references/result-report.md");
  const header = design.match(/^\| (ID \| 케이스 .+관련 AC) \|$/m);
  assert.ok(header && minos.includes(header[1]), "Minos must consume the planning table");
  const row = design.match(/^\| (QA-\d+) \| .* \| (AC-\d+-\d+) \|$/m);
  assert.ok(row && report.includes(`| ${row[1]} | ${row[2]} |`), "report lost the original QA to AC link");
  const audit = read("skills/argos/references/verify-protocol.md");
  assert.ok(audit.includes(header[1]) && audit.includes(`| ${row[1]} | ${row[2]} |`),
    "Argos must consume the same scenario table and preserve the design IDs");
  for (const consumer of [report, audit]) assert.match(consumer, /^\| TC-\d+ \| — \| .*NOT RUN/m);
  assert.match(minos, /checklist-status\.md/);
  assert.match(minos, /읽기 전용 QA[\s\S]*missing → contradicted/);
  assert.match(report, /현재 상태 → 권고 상태/);
  assert.match(read(GUIDE), /### QA 결과 반영[\s\S]+구현 리더만/);
});

test("Zeus resumes QA in the selected plan and accepts either implementation route", () => {
  const transitions = read("skills/zeus/references/phase-transitions.md");
  const { artifacts } = JSON.parse(transitions.split("```json")[1].split("```")[0]);
  const plan = path.posix.dirname(artifacts.plan);
  assert.notEqual(plan, ".");
  assert.equal(artifacts.qaScenarios, path.posix.join(plan, "qa-scenarios.md"));
  assert.equal(path.posix.normalize(artifacts.sections), plan + "/sections/");
  assert.ok(read("skills/minos/SKILL.md").includes("<planning_dir>/qa-scenarios.md"));
  const report = read("skills/zeus/references/final-report-format.md");
  const gate = report.split("## Phase 6 진입 조건")[1];
  assert.match(gate, /^\| 1 \| .*SECTION_MANIFEST.*Step 23/m);
  assert.match(gate, /Healer[^\n]+AC·감리[^\n]+UNVERIFIED/);
  assert.match(gate, /^\| 2 \| [^|]*agent-team[^|]*workpm[^|]*checklist-status\.md/m);
  assert.match(gate, /P0\/P1[\s\S]+SUCCESS/);
});

test("both implementation routes reconcile active ACs before accepting a resumed gate", () => {
  const heading = "시작·재개·완료 전 대조";
  const rules = read(GUIDE).split("### " + heading)[1].split("###")[0];
  assert.match(rules, /누락[^\n]*missing/);
  assert.match(rules, /삭제[^\n]*집계[^\n]*제외/);
  assert.match(rules, /현재 병합 결과/);
  for (const name of ["agent-team", "agent-team-codex"]) {
    const skill = read(`skills/${name}/SKILL.md`);
    assert.ok(skill.includes(heading), name);
    assert.doesNotMatch(skill, /while [^\n]*(?:모든 행|미이행 AC)/i);
    assert.match(skill, /통합 게이트 통과 및 유효 AC 전부/);
  }
});

test("Zeus and Minos preserve the same server identity and leave other projects running", () => {
  const runtime = read("skills/zeus/references/docker-setup.md");
  const receiver = read("skills/minos/references/server-setup.md");
  const transfer = read("skills/zeus/references/phase-transitions.md");
  for (const text of [runtime, receiver]) {
    for (const field of ["owner", "compose_project", "compose_file", "baseURL", "127.0.0.1"]) {
      assert.ok(text.includes(field), `missing server identity: ${field}`);
    }
    assert.match(text, /-p "\{compose_project\}" -f "\{compose_file\}"/);
    assert.doesNotMatch(text, /Stop-Process|kill -9|--remove-orphans|docker compose down/);
  }
  assert.match(transfer, /phases\.docker\.result/);
  assert.match(transfer, /환경이 없어 보류한 AC[^\n]+원래 AC·QA ID와 대상 버전[^\n]+최초 판정과 새 근거/);
  assert.match(receiver, /재사용/);
  assert.match(runtime, /헬스체크 실패[^\n]+weak/);
});

test("audit and release reconcile the active contract even when the ledger looks complete", () => {
  const release = read("skills/clio/SKILL.md");
  for (const text of [read("skills/argos/references/verify-protocol.md"), release]) {
    assert.match(text, /시작·재개·완료 전 대조[\s\S]*SECTION_MANIFEST[\s\S]*missing/);
  }
  assert.match(release, /artifacts\.plan/);
  assert.doesNotMatch(release, /npm test[^\n]+\|\|\s*pytest/);
  const decision = release.split("### 1-4.")[1];
  const gates = Array.from(decision.matchAll(/^\| \*\*(NO-GO|CONDITIONAL GO|GO)\*\* \| (.*)/gm));
  assert.deepEqual(gates.map(m => m[1]), ["NO-GO", "CONDITIONAL GO", "GO"]);
  assert.match(gates[0][2], /missing.*argos FAIL.*minos FAIL/);
  assert.match(gates[1][2], /CONDITIONAL/);
});

test("planning resume checkpoints and Zeus keep the same sequence as the plan producer", () => {
  const resume = read("skills/zephermine/references/session-setup.md");
  const zeus = read("skills/zeus/SKILL.md");
  const transitions = read("skills/zeus/references/phase-transitions.md");
  for (const [artifact, step] of [
    ["team-review.md", "11"], ["모든 섹션 파일과 AC", "21"],
    ["operation-scenarios.md", "22"], ["qa-scenarios.md", "22A"], ["checklist.md", "23"],
  ]) {
    const checkpoint = resume.split("\n").find(line => line.includes(artifact) && line.includes("| resume |"));
    assert.ok(checkpoint?.includes(`| Step ${step} (`), `incorrect checkpoint after ${artifact}`);
  }
  assert.match(zeus, /Step 13[^\n]+runtime-self-review\.md/);
  assert.match(transitions, /SECTION_MANIFEST[^\n]*모든 항목[^\n]*Step 20/);
  assert.match(transitions, /Step 21[^\n]*Step 22[^\n]*Step 22A[^\n]*Step 23/);
});

test("worker briefs carry AC IDs and return evidence per AC", () => {
  // 작업자 반환이 AC 증거가 장부로 들어오는 유일한 입구다.
  const template = read("skills/agent-team/references/teammate-context-template.md");
  assert.match(template, /담당 AC: \{AC-NN-1/);
  assert.match(template, /ID \| 증거/);
});

test("chronos completion contract uses the same state vocabulary as the ledger", () => {
  const chronos = read("skills/auto-continue-loop/SKILL.md");
  for (const state of STATES) {
    assert.match(chronos, new RegExp(`\`${state}\``), `chronos is missing state ${state}`);
  }
});

test("zephermine section template gives each acceptance criterion an ID", () => {
  const template = read("skills/zephermine/references/section-splitting.md");
  assert.match(template, /- \[ \] AC-NN-1 /);
  assert.match(read("skills/zephermine/SKILL.md"), /### 22A\. Consolidate Acceptance Checklist/);
  assert.match(read("skills/zephermine/references/operation-qa-guide.md"), /관련 AC/);
});
