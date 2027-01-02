const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..", "..");
const read = (relativePath) =>
  fs.readFileSync(path.join(repoRoot, relativePath), "utf8");

// MCP는 웹·서버·로컬 프로그램 모두에 들어가므로 HTTP가 있을 때만 생기는 api-spec.md와
// 분리된 별도 산출물이다. 다만 REST가 있으면 스키마를 복사하지 않고 엔드포인트를 참조한다.
test("mcp-spec-guide is a separate contract that references REST instead of copying it", () => {
  const guide = read("skills/zephermine/references/mcp-spec-guide.md");
  assert.match(guide, /\*\*이름과 파라미터 이름으로 참조만\*\*/);
  assert.match(guide, /## Agent Task Requirements/);
  assert.match(guide, /\| 입력으로 아는 것 \|/);
  assert.match(guide, /`화면 액션 파생`/);
  assert.match(guide, /## Internal Commands/);
  assert.match(guide, /## Server/);
  assert.match(guide, /## Tools/);
});

test("mcp-spec-guide conventions cover exposure, risk, limits, audit and change review", () => {
  const guide = read("skills/zephermine/references/mcp-spec-guide.md");
  assert.match(guide, /\*\*노출은 기본으로 꺼짐\.\*\*/);
  assert.match(guide, /DB·파일을 직접 읽거나 쓰는 도구/);
  assert.match(guide, /`destructiveHint: true`/);
  assert.match(guide, /\*\*호출 한도\*\*/);
  assert.match(guide, /\*\*같은 대상 중복 방지\*\*/);
  assert.match(guide, /\*\*에이전트 경유 기록\*\*/);
  assert.match(guide, /\*\*모델용 문구\*\*/);
  assert.match(guide, /노출을 새로 켜거나, 위험 표시를 낮추거나/);
});

test("api-spec-guide links to the MCP spec without carrying MCP sections", () => {
  const guide = read("skills/zephermine/references/api-spec-guide.md");
  assert.match(guide, /mcp-spec-guide\.md/);
  assert.match(guide, /`mcp`\(MCP 도구만 호출/);
  assert.doesNotMatch(guide, /## Agent Task Requirements/);
  assert.doesNotMatch(guide, /## MCP Tools/);
});

test("zephermine runs Step 17A and carries mcp-spec into sections", () => {
  const skill = read("skills/zephermine/SKILL.md");
  assert.match(skill, /### 17A\. Generate MCP Specification/);
  assert.match(skill, /\[mcp-spec-guide\.md\]\(references\/mcp-spec-guide\.md\)/);
  const sections = read("skills/zephermine/references/section-splitting.md");
  assert.match(sections, /MCP 도구가 `mcp-spec\.md`와 일치함/);
});

// 설계 없이 구현하는 포세이돈 자유 모드는 mcp-spec.md를 거치지 않으므로 규약 정본을 직접
// 가리키지 않으면 검토 없이 열린 도구·DB 직접 접근 도구가 다시 생긴다.
for (const file of ["skills/zephermine/references/direct-build-guide.md"]) {
  test(`${file} fixes and reviews the MCP conventions`, () => {
    const text = read(file);
    assert.match(text, /\*\*MCP 규약 고정\*\*/);
    assert.match(text, /references\/mcp-spec-guide\.md`의 `## Conventions`/);
    assert.match(text, /\| MCP 규약 \(MCP 작업만\) \|/);
  });
}

test("argos audits implemented MCP tools against mcp-spec.md", () => {
  const skill = read("skills/argos/SKILL.md");
  assert.match(skill, /### Phase 3A: MCP 일치 검증/);
  assert.match(skill, /mcp-spec\.md          → Phase 3A/);
  const protocol = read("skills/argos/references/verify-protocol.md");
  assert.match(protocol, /#### 3A-3\. 도구별 계약 검사/);
  assert.match(protocol, /❌ 미승인 노출/);
});

// Code Mode(search+execute)는 큰 OpenAPI를 감쌀 때의 선택지일 뿐이다. 도구 단위 장치가
// 사라지므로 기본값은 도구별 정의이고, 고르면 막는 수단을 명세에 남겨야 아르고스가 대조할 수 있다.
test("mcp-spec-guide keeps per-tool definitions as default and records Code Mode safeguards", () => {
  const guide = read("skills/zephermine/references/mcp-spec-guide.md");
  assert.match(guide, /\| 도구 방식 \| 도구별 정의 \(기본\) \/ Code Mode/);
  assert.match(guide, /\*\*도구 수와 방식\*\*/);
  assert.match(guide, /기본은 도구별 정의이고, Code Mode를 고르면 `## Server`의 `도구 방식`에 고른 이유와 막는 수단/);
  assert.match(guide, /덮어쓰기·삭제·외부 발송·결제는 `execute`가 부를 수 없게/);
  assert.match(guide, /Code Mode를 골랐다면 `## Server`의 `도구 방식`에 고른 이유와 막는 수단이 있고/);
  const verify = read("skills/argos/references/verify-protocol.md");
  assert.match(verify, /\| Code Mode \(`execute`\) \|/);
});

// 기존 MCP 서버를 감싸는 단일 도구 형태는 `code` 하나만 보이고, 도구를 패키지 안에서 등록한다.
// 이 형태를 따로 적지 않으면 아르고스가 정상 구현을 미구현·미승인 노출로 판정하고,
// 감싼 서버의 삭제·발송 도구가 사용자 확인 없이 `code` 안에서 불리는 것을 놓친다.
test("guide, argos and iris treat the single code tool as its own Code Mode form", () => {
  const guide = read("skills/zephermine/references/mcp-spec-guide.md");
  assert.match(guide, /\| 단일 도구 \| `code` 하나 \|/);
  assert.match(guide, /`code` 방식이면 감쌀 서버에 등록하지 않습니다/);
  assert.match(guide, /`tools\/list`에는 `code`만 나오므로/);
  assert.match(guide, /메서드·경로 허용 목록/);
  assert.match(guide, /`없음 — SDK 함수가 등록`/);
  const verify = read("skills/argos/references/verify-protocol.md");
  assert.match(verify, /codeMcpServer\(\.\.\.\)는 code/);
  assert.match(verify, /\| Code Mode \(`code`\) \|/);
  assert.match(verify, /`없음 — SDK 함수가 등록`/);
  const iris = read("skills/iris/SKILL.md");
  assert.match(iris, /가이드의 `문서 표기`에 맞춰 대조합니다/);
});

// 주요 클라이언트는 도구 설명을 필요할 때 찾아 읽으므로 토큰을 아끼려고 도구를 합칠 이유가 없다.
// 대신 서버 안내문이나 설명 첫 문장이 부실하면 도구를 찾지 못한다. 안내문이 명세 → 섹션 → 감리로
// 이어지지 않으면 구현에서 빠져도 드러나지 않는다.
test("client-side tool discovery comes before Code Mode and server instructions reach the audit", () => {
  const guide = read("skills/zephermine/references/mcp-spec-guide.md");
  const conventions = guide.split("\n## Conventions\n").at(-1).split("\n## ")[0];
  const [defaults, codeMode] = conventions.split("\n### Code Mode를 고를 때\n");
  assert.ok(codeMode, "Code Mode 상세가 별도 절에 있어야 기본 방식이 묻히지 않는다");
  assert.match(defaults, /\*\*도구 수와 방식\*\*: 기본은 도구별 정의입니다/);
  assert.match(defaults, /엔드포인트를 1:1로 열 이유가 되지는 않습니다/);
  assert.match(defaults, /\*\*서버 안내문 \(`instructions`\)\*\*/);
  assert.match(defaults, /첫 문장에는 사용자가 실제로 쓸 말/);
  assert.doesNotMatch(defaults, /@cloudflare\/codemode/);
  assert.match(codeMode, /@cloudflare\/codemode/);
  assert.match(guide, /^\| 서버 안내문 \| /m);
  assert.match(guide, /^- \[ \] 서버 안내문에 /m);
  const sections = read("skills/zephermine/references/section-splitting.md");
  assert.match(sections, /MCP 서버를 만드는 섹션에는 `서버 안내문`도 옮깁니다/);
  const verify = read("skills/argos/references/verify-protocol.md");
  assert.match(verify, /^\| 설명 일치 \| .*`instructions`.*서버 안내문/m);
  // 완료 검사 목록 세 곳이 계약 항목을 줄여 적고 있어, 한 곳만 빠져도 안내문 없이 통과한다.
  assert.match(sections, /MCP 도구가 `mcp-spec\.md`와 일치함.*서버 안내문/);
  assert.match(read("skills/zephermine/references/final-checks.md"), /에이전트 작업↔도구 대응.*서버 안내문/);
  assert.match(read("skills/argos/SKILL.md"), /에이전트 설명과 서버 안내문이 명세와 같은지/);
});

// 이리스는 API·MCP만 따로 다루는 진입점이다. 규약을 복사하면 젭마인 가이드와 어긋나므로
// 두 가이드를 정본으로 읽고, 전체 감리·폭넓은 구현은 아르고스·포세이돈으로 넘긴다.
test("iris reads the zephermine guides as the single source and hands off broader work", () => {
  const skill = read("skills/iris/SKILL.md");
  assert.match(skill, /^name: iris$/m);
  assert.match(skill, /skills\/zephermine\/references\/api-spec-guide\.md/);
  assert.match(skill, /skills\/zephermine\/references\/mcp-spec-guide\.md/);
  assert.match(skill, /`NOT RUN`/);
  assert.match(skill, /`\/argos`/);
  assert.match(skill, /`\/agent-team`\(포세이돈\)/);
  assert.doesNotMatch(skill, /workpm|다이달로스/);
  assert.match(skill, /`api-tester`/);
  assert.doesNotMatch(skill, /\*\*노출은 기본으로 꺼짐\.\*\*/);
});
