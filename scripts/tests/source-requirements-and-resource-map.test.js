// 젭마인 원문 대조·아프로디테 리소스 대응(arch 113) 회귀 테스트.
// 근무수첩 사례(2026-12-03)에서 AC 11개가 모두 통과했는데도 PPT의 "미작성자에게 메시지 발송"이 빠졌고,
// 디자인 리소스 후보가 핵심 화면에 0개인 채 구현으로 넘어갔다. 이 고리는 문구가 남아 있어야 다음 실행도 따른다(arch 023).
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..", "..");
const read = (...parts) => fs.readFileSync(path.join(repoRoot, "skills", ...parts), "utf8");

function section(source, heading) {
  const start = source.indexOf(heading);
  assert.notEqual(start, -1, `missing ${heading}`);
  const end = source.indexOf("\n### ", start + heading.length);
  return source.slice(start, end === -1 ? undefined : end);
}

function between(source, from, to) {
  // 견본 코드 블록 안에 `## ` 제목 줄이 있는 절은 다음 실제 제목까지 이름으로 자른다.
  const start = source.indexOf(from);
  assert.notEqual(start, -1, `missing ${from}`);
  if (!to) return source.slice(start);
  const end = source.indexOf(to, start + from.length);
  assert.notEqual(end, -1, `missing ${to}`);
  return source.slice(start, end);
}

test("the acceptance guide owns the source-requirement table, its four verdicts, and the substitute-result rule", () => {
  const guide = read("zephermine", "references", "acceptance-checklist-guide.md");
  const rules = between(guide, "## 원문 대조 (요구사항 원문이 지정된 경우)", "## checklist-status.md 형식");
  for (const verdict of ["`반영`", "`부분 반영`", "`제외`", "`미결`"]) {
    assert.ok(rules.includes(verdict), `원문 대조 is missing ${verdict}`);
  }
  assert.match(rules, /`SRC-<n>`/);
  assert.match(rules, /NOT APPLICABLE: 지정된 원문 없음/);
  // 사례의 핵심: 홈 안내 AC가 통과해도 메시지 도착 요구는 확인하지 않는다.
  assert.match(rules, /\*\*대신하는 결과는 반영이 아니다\.\*\*/);
  assert.match(rules, /누가 받는가·어떤 경로로·언제/);
  assert.match(rules, /`읽지 못함 — 이유`/);
  assert.match(rules, /`사후 작성`/);
  // 블라인드 실행(2026-12-03)이 짚은 구멍: 원문이 지정됐는데 표가 없으면 어떤 검사도 걸리지 않았다.
  assert.match(rules, /표가 없다는 이유로 검사를 건너뛰지 않는다/);
  assert.match(rules, /\*\*누락은 제외가 아니다\.\*\*/);
  assert.match(rules, /`미배정 원문`/);
  assert.match(rules, /\*\*사후 작성은 계약 변경이 아니다\.\*\*/);
  // 근무수첩 적용(2026-12-03)에서 드러난 두 빈틈: AI가 뺀 원문 행이 정당한 제외로 통과했고,
  // 코드에는 있지만 AC가 없는 남은 부분을 부를 이름이 없었다.
  assert.match(rules, /만들지 않기로 \*\*사용자가\*\* 정했다/);
  assert.match(rules, /\*\*AI가 뺀 원문 행도 제외가 아니다\.\*\*/);
  assert.match(rules, /`사용자 확인 대기 — SRC-<n>`/);
  assert.match(rules, /남은 부분의 사유 `검증 누락`은/);
  assert.match(rules, /AC가 하나도 없는 행은 구현이 있어도 `반영`·`부분 반영`이 아니라 `미결`/);
  // 블라인드 재실행(2026-12-04, 의원 예약 사례)이 짚은 빈틈.
  assert.match(rules, /Step 23이 AC와 대조해 확정한다\. Step 22A는 표의 판정을 `## 원문 추적`으로 옮기기만 한다/);
  assert.match(rules, /`검증 누락`만 남은 행의 권장안은 더할 AC 문장이다/);
  assert.match(rules, /`미배정 원문`이 아니라 `제외 확인 대기`로만 센다/);
  assert.match(rules, /결과마다 행을 나눈다/);
  assert.match(rules, /AC와, 그 AC를 확인할 Test Scenarios 항목을 함께 더해 메운다/);
  // AC가 원문 행을 가리켜야 checklist.md의 원문 추적을 기계적으로 만든다.
  assert.match(between(guide, "## 항목 작성 규칙", "## checklist.md 형식"), /원문 행 ID\(`SRC-<n>`\)도 근거에 적는다/);
  assert.match(between(guide, "## checklist.md 형식", "## 원문 대조 (요구사항"), /## 원문 추적/);
  // 실제 실패는 구현 완료 보고(11/11 proved)에서 났다. 완료 판정이 원문 행을 함께 보고해야 한다.
  assert.match(between(guide, "## checklist-status.md 형식", "## 작업자 반환 계약"), /\*\*원문 추적이 있으면 함께 보고한다\.\*\*/);
  // 세 번째 블라인드 실행(2026-12-04, 세탁 수거 사례)이 짚은 빈틈.
  // 부분 반영의 남은 미결도 섹션 머리에 오르고, 제외 확인 대기를 드러낼 곳이 정해져 있어야 한다.
  assert.match(rules, /`부분 반영` 행의 남은 부분이 `미결`·`검증 누락`이면 그것도 같은 방식으로 적는다/);
  assert.match(rules, /`integration-notes\.md`에는 적지 않는다/);
  // 집계본 수정 금지와 사후 원문 대조 작성이 부딪히지 않게 예외를 파일 셋 표에 둔다.
  const files = between(guide, "## 파일 셋", "## 항목 작성 규칙");
  assert.match(files, /사후 원문 대조 작성은 예외 — 기준 문장·검증은 바꾸지 못함/);
  assert.match(rules, /파일 셋 표에서 말한 예외가 이것이다/);
  // 계약 변경은 시나리오와 원문 판정까지 함께 고치고, 판정은 checklist 재생성보다 먼저 바뀐다.
  const change = between(guide, "## 계약 변경", "## checklist.md가 없는 경우");
  assert.match(change, /새 AC면 그 AC를 확인할 Test Scenarios 항목도 함께 더하고/);
  assert.match(change, /AC를 더할 때 `반영`\(남은 부분이 더 있으면 `부분 반영`\)으로 바꾸고/);
  assert.match(change, /`proved` 여부는 장부가 따로 센다/);
  assert.ok(change.indexOf("SRC` 행의 판정을 고친다") < change.indexOf("`checklist.md`를 다시 만든다"), "원문 판정은 checklist 재생성보다 먼저");
});

test("zephermine carries the source table from intake through Step 15, sections, 22A, 23 and the summary", () => {
  const skill = read("zephermine", "SKILL.md");
  assert.match(section(skill, "### 2."), /\*\*요구사항 원문이 지정된 경우:\*\*/);
  assert.match(section(skill, "### 4."), /`## 원문 대조` 표에 옮깁니다/);
  assert.match(section(skill, "### 8."), /\*\*조건부 포함: 원문 대조\*\*/);
  const checkpoint = section(skill, "### 15.");
  assert.match(checkpoint, /3\. \*\*원문 판정\*\*/);
  assert.match(checkpoint, /그 행을 맡을 섹션에 남긴 채 진행한다/);
  assert.match(checkpoint, /`제외`는 사용자가 정한 행에만 쓴다/);
  assert.match(section(skill, "### 23."), /AI 덜어내기만 근거면 `미결`로 내린다/);
  assert.match(section(skill, "### 23."), /섹션이 맡은 모든 `SRC` 행이 그 섹션 Requirements에/);
  assert.match(section(skill, "### 23."), /Step 15 3번 원문 판정 → Step 20 6번 섹션 이관·AC 근거 → Step 22A 4번 원문 추적 순으로/);
  assert.match(section(skill, "### 23."), /`검증 누락`\)이 있으면 지금은 설계 중이므로 그 섹션에 AC와 그 AC를 확인할 Test Scenarios 항목을 함께 더해/);
  assert.match(section(skill, "### 24."), /제외 확인 대기 \{없음/);
  assert.match(section(skill, "### 20."), /`미결` 행은 Requirements 머리에/);
  assert.match(section(skill, "### 20."), /`부분 반영` 행의 남은 `미결`·`검증 누락`도 같습니다/);
  assert.match(section(skill, "### 22A."), /`## 원문 추적`을 만들고/);
  assert.match(section(skill, "### 23."), /\*\*원문 대조\*\* — `research-decision\.md` `## Requirement Sources`에 원문 경로가 있는데/);
  assert.match(section(skill, "### 4."), /`## Requirement Sources`/);
  assert.match(section(skill, "### 23."), /다른 결과로 대신하면 `부분 반영`으로 내리고/);
  assert.match(section(skill, "### 23."), /원문에 없는 전제[^\n]+반례[^\n]+부분 반영[^\n]+검증 누락[^\n]+같은 AC와 시나리오/);
  assert.match(section(skill, "### 24."), /^Source requirements: /m);
});

test("source constraints survive planning, section handoff and the final QA cross-check", () => {
  const skill = read("zephermine", "SKILL.md");
  const guide = read("zephermine", "references", "acceptance-checklist-guide.md");
  const rules = between(guide, "**조건별 반례**", "**누락은 제외가 아니다.");
  assert.match(rules, /집합[^\n]*원소[^\n]*정규화 전후/);
  assert.match(rules, /실행 환경[^\n]*기본값[^\n]*설정[^\n]*관찰/);
  assert.match(section(skill, "### 15."), /조건별 반례[^\n]*acceptance-checklist-guide\.md[^\n]*plan\.md/);
  assert.match(section(skill, "### 22."), /섹션 AC[^\n]*반례[^\n]*관련 AC/);
  assert.match(section(skill, "### 23."), /원문[^\n]*plan\.md[^\n]*섹션 AC[^\n]*qa-scenarios\.md[^\n]*기대 결과/);
});

test("competitor research covers new workflows in internal apps and links flows to design decisions", () => {
  const protocol = read("zephermine", "references", "research-protocol.md");
  const trigger = section(protocol, "### 4.6");
  assert.match(trigger, /사내·업무용 앱도 해당한다/);
  // 근무수첩은 "외부 제품은 회사 정책을 입증하지 않는다"로 건너뛰었다.
  assert.match(trigger, /건너뛸 이유가 되지 않는다/);
  assert.match(trigger, /공식 사용 가이드만 열람하면 그 방법을 그대로 적고/);
  const decision = section(protocol, "### 4.7");
  assert.match(decision, /Competitors: yes\/no — \{해당한 4\.6 조건/);
  assert.match(decision, /## Requirement Sources/);
  assert.match(section(protocol, "### 5.5"), /## Flow Comparison/);
  // 5.7 견본 코드 블록 안에 `### 설계 영향`이 있어 절 단위가 아니라 Edge Cases 앞까지 자른다.
  const combine = protocol.slice(protocol.indexOf("### 5.7"), protocol.indexOf("## Edge Cases"));
  assert.match(combine, /### 설계 영향/);
  assert.match(combine, /Main\/Lead가 Step 8 spec 합성 때 채우고/);
  assert.match(combine, /`사후 비교`/);
});

test("build harness reports list non-reflected source rows next to the proved count", () => {
  assert.match(read("agent-team", "SKILL.md"), /📄 원문 추적 \(checklist\.md\)/);
  assert.match(read("agent-team-codex", "SKILL.md"), /반영 아닌 원문 행\(부분 반영·제외·미결 ID\)/);
  assert.match(read("clio", "SKILL.md"), /원문 추적: +\{반영 a/);
  for (const file of ["workpm.md", "workpm-mcp.md"]) {
    assert.match(read("orchestrator", "commands", file), /`## 원문 추적`이 있으면 반영 아닌 원문 행/, file);
  }
});

test("the benchmark guide owns resource composition: candidate review, mapping table, paired-capture verdicts", () => {
  const guide = read("design-plan", "references", "site-benchmark-guide.md");
  const compose = between(guide, "## 8. 보유 리소스 조합");
  // 후보 라이브러리·검색 도구는 Olympus에 없다(2026-12-04 사용자 지적) — 아프로디테는 받은 원본만 확인한다.
  assert.match(compose, /\*\*Olympus는 디자인 후보 라이브러리나 후보 검색 도구를 제공하지 않습니다\.\*\*/);
  assert.match(compose, /후보를 찾거나 만들지 않고/);
  assert.match(compose, /이름·태그·요약만\s*보고 쓰지 않습니다/);
  assert.match(compose, /원본이 없는 화면은 찾아 채우지 않고 `신규 설계`로 둡니다/);
  assert.doesNotMatch(compose, /재검색|리소스 후보/);
  assert.match(compose, /이 경로는 Source Mode를 바꾸지 않습니다/);
  // 블라인드 실행(2026-12-03): 예시가 실제 사례와 같아 빈 칸을 예시로 메우고 싶어진다고 짚었다.
  assert.match(compose, /실제 기록의 빈 칸을 예시 문구로 채우지 않습니다/);
  // 라이브러리 캡처의 브랜드·코드도 권리 확인 없이 재사용하지 않는다.
  assert.match(compose, /Gate D와 4절의 자동 Avoid는 그대로입니다/);
  assert.match(compose, /\| `NOT RUN` \| 캡처 쌍을 만들 수 없음/);
  assert.match(compose, /\*\*리소스 조합 실적\*\*은 `반영`과 `의도한 변형` 행만 세고, 그중 `사후 기록` 행 수를 따로 적습니다/);
  // 블라인드 재실행(2026-12-04, 카페 주문 사례)이 짚은 빈틈.
  assert.match(compose, /판정은 이 순서로 정합니다\. ① 채택한 원본이 없으면/);
  assert.match(compose, /캡처 쌍 없이도 `불일치`/);
  assert.match(compose, /\*\*한 부품 안에서 방식이 섞이면 행을 나눕니다\.\*\*/);
  assert.match(compose, /사용 권리 확인 기록이 있음/);
  assert.match(compose, /`불일치`가 남은 화면은 리소스 조합을 마쳤다고 보고하지 않고 잔여 이슈로 올립니다/);
  for (const reuse of ["`시각 패턴 참고`", "`코드·자산 재사용`", "`신규 설계`"]) {
    assert.ok(compose.includes(reuse), `8절 is missing ${reuse}`);
  }
  for (const verdict of ["`반영`", "`의도한 변형`", "`불일치`"]) {
    assert.ok(compose.includes(verdict), `8절 is missing ${verdict}`);
  }
  assert.match(compose, /캡처만 보고 새로 그린 컴포넌트를 `코드·자산 재사용`으로 보고하지 않습니다/);
  // Experience Contract(2-3)는 Layout Blueprint(4-1)보다 먼저라, 근거는 1-2에서 쓰는 brief 기록이어야 한다.
  assert.match(compose, /`Evidence`에 brief의 `## 원본 확인` 기록을 적습니다/);
  assert.match(compose, /Layout Blueprint\(4-1\)보다 먼저 씁니다/);
  assert.match(compose, /\| 채택 안 함 \|/);
  // 사용자의 ui 레시피는 0-1에서 /recipe로 찾는다 — "찾지 않는다"의 유일한 예외.
  assert.match(compose, /예외는 사용자의 `ui` 레시피 라이브러리입니다/);
  // 세 번째 블라인드 실행(2026-12-04, 꽃 배달 사례)이 짚은 빈틈.
  assert.match(compose, /권리 확인 없이 이미 들어간 자산은 `Avoid`와 함께 `Asset Provenance`에 Status `remove`로/);
  assert.match(compose, /대조 뒤 방식을 고쳐 `반영`·`의도한 변형`이 된 행에도 `사후 기록`을 붙입니다/);
  assert.match(compose, /복사한 파일 경로만으로는 원본과 화면이 이어졌다고 보지 않습니다/);
  // 6-1 대조는 원본과 구현 캡처 쌍이어야 하며 자체 시안 비교로 대신하지 않는다.
  assert.match(section(guide, "### Gate E"), /원본 캡처와 구현 캡처를 한 쌍으로/);
  // 리소스 조합에서 Adopt를 "해당 없음"으로 적지 않게 한다.
  assert.match(read("design-plan", "references", "experience-contract-guide.md"), /보유 리소스 조합\s*\n?\(\[site-benchmark-guide\.md\]/);
});

test("design-plan routes resource composition through 1-2, 4-1, 5-1, 5-3, 6-1 and completion evidence", () => {
  const skill = read("design-plan", "SKILL.md");
  assert.match(section(skill, "### 0-1."), /`## 원문 대조`가 있으면 화면별 과업과 완료 조건은 그 `SRC` 행/);
  assert.match(section(skill, "### 0-2."), /화면별 참고 원본\(캡처·요소·컴포넌트\)을 주고 조합 요청/);
  assert.match(section(skill, "### 0-2."), /사이트·앱 하나를 벤치마크로 지정/);
  assert.match(section(skill, "### 1-2."), /아프로디테가 후보를 찾지 않습니다/);
  assert.match(section(skill, "### 1-2."), /`\/recipe`로 찾아 쓰기로 한 `ui` 레시피/);
  assert.match(section(skill, "### 1-2."), /Experience Contract `Evidence`가 이 기록을 가리킵니다/);
  assert.doesNotMatch(skill, /재검색|리소스 후보/);
  assert.match(section(skill, "### 4-1."), /화면별 리소스 대응 표/);
  assert.match(section(skill, "### 5-1."), /리소스 대응 표가 있으면 맡은 화면의 행과 원본 캡처·코드 경로/);
  assert.match(section(skill, "### 5-3."), /원본 경로 → 사용처/);
  const conformance = section(skill, "### 6-1.");
  assert.match(conformance, /\*\*원본 캡처와 구현 캡처를 한 쌍\*\*/);
  assert.match(conformance, /자체 시안 간 비교와 6-4 품질 검증은 이 대조를 대신하지 않습니다/);
  const evidence = between(skill, "## Completion Evidence", "## Options");
  assert.match(evidence, /`신규 설계` 화면은\s*리소스 조합 실적에 넣지 않음/);
  assert.match(evidence, /리소스 조합 실적은 `반영`·`의도한 변형` 행만/);
  assert.match(evidence, /brief `## 원본 확인`\(채택하지 않은 원본과 이유 포함\)/);
});
