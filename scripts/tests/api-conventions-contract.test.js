const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const repoRoot = path.resolve(__dirname, "..", "..");
const read = (relativePath) =>
  fs.readFileSync(path.join(repoRoot, relativePath), "utf8");

test("the API conventions live in one place: zephermine api-spec-guide", () => {
  const guide = read("skills/zephermine/references/api-spec-guide.md");
  assert.match(guide, /## Conventions/);
  assert.match(guide, /모든 목록 API는 페이지네이션 필수/);
  const example = guide.match(/### 에러 형식[\s\S]*?```json\s*([\s\S]+?)```/);
  assert.ok(example, "The shared error envelope needs a JSON example");
  const { error, message, details } = JSON.parse(example[1]);
  assert.match(error, /^[A-Z][A-Z0-9_]*$/);
  assert.ok(message && typeof message === "string");
  assert.ok(details && typeof details === "object" && !Array.isArray(details));
  assert.match(guide, /근거 없는 수정·삭제는 쓰지 않고/);
});

test("the user list example respects its request filters and page boundaries", () => {
  const guide = read("skills/zephermine/references/api-spec-guide.md");
  const list = guide.split("#### GET /api/users —")[1].split("#### ")[0];
  const query = new URLSearchParams(list.match(/^- Query: `([^`]+)`/m)[1]);
  const { items, page, size, total } = JSON.parse(list.match(/```json\s*([\s\S]*?)```/)[1]);
  assert.equal(page, Number(query.get("page")));
  assert.equal(size, Number(query.get("size")));
  assert.ok(items.length > 0, "include a matching user in the worked example");
  for (const item of items) {
    assert.equal(item.role, query.get("role"));
    assert.ok([item.name, item.email].some(value => value.includes(query.get("q"))));
  }
  assert.equal(items.length, Math.min(size, Math.max(0, total - (page - 1) * size)));
});

test("the dashboard example distinguishes page rows from the filtered total and amount", () => {
  const guide = read("skills/zephermine/references/test-scenario-guide.md");
  const example = guide.split("#### 결제 목록과 전체 합계 예시")[1].split("\n### ")[0];
  const size = Number(example.match(/`size=(\d+)`/)[1]);
  const rows = header => example.split(header)[1].trim().split(/\r?\n\s*\r?\n/)[0]
    .split(/\r?\n/).slice(1).map(line => line.split("|").slice(1, -1).map(cell => cell.trim()));
  const orders = rows("| 주문 ID | 조직 | 상태 | 일 | 금액(원) |");
  const cases = rows("| 종료일(제외) | page | 표시 ID | total | 전체 합계(원) |");
  for (const [end, page, ids, total, amount] of cases) {
    const matches = orders.filter(([, org, status, day]) =>
      org === "A" && status === "결제" && Number(day) >= 1 && Number(day) < Number(end));
    const expectedIds = matches.map(row => Number(row[0])).sort((a, b) => a - b)
      .slice((page - 1) * size, page * size);
    assert.deepEqual(ids.split(",").map(Number), expectedIds);
    assert.equal(Number(total), matches.length);
    assert.equal(Number(amount), matches.reduce((sum, row) => sum + Number(row[4]), 0));
  }
  // 페이지가 바뀌어도 총계는 같고, 같은 행이 보여도 기간이 달라지면 총계가 달라지는 대조군.
  const [first, next, filtered] = cases;
  assert.notEqual(first[2], next[2]);
  assert.deepEqual(first.slice(3), next.slice(3));
  assert.equal(first[2], filtered[2]);
  assert.notEqual(first[4], filtered[4]);
});

test("planned and direct work carry the same metric and query checks through implementation and QA", () => {
  const rule = "표시 수치와 조회 범위";
  const guide = read("skills/zephermine/references/test-scenario-guide.md");
  assert.ok(guide.includes(`### ${rule}`));
  for (const file of [
    "zephermine/references/section-splitting.md", "zephermine/references/direct-build-guide.md",
    "zephermine/references/operation-qa-guide.md", "zephermine/references/final-checks.md",
    "agent-team/SKILL.md", "agent-team-codex/SKILL.md", "api-tester/SKILL.md",
    "design-plan/references/build-validation.md", "argos/references/verify-protocol.md", "minos/SKILL.md",
  ]) {
    const text = read(`skills/${file}`);
    assert.ok(text.includes("test-scenario-guide.md") && text.includes(rule), file);
  }
  const iris = read("skills/iris/SKILL.md");
  for (const step of ["### 3. 구현", "### 4. 점검"]) {
    assert.ok(iris.split(step)[1].split("### ")[0].includes(rule), step);
  }
});

test("public account examples keep account status private across spec and QA", () => {
  const guide = read("skills/zephermine/references/api-spec-guide.md");
  const signup = guide.match(/^#### POST \/api\/users\b[\s\S]*?(?=^#### )/m);
  assert.ok(signup, "Missing public signup example");
  const scenarios = read("skills/zephermine/references/test-scenario-guide.md");
  const tester = read("skills/api-tester/SKILL.md");
  const accepted = signup[0].match(/Response (\d{3})[^\n]*신규·기존/);
  assert.ok(accepted, "Signup must specify a common public response");
  for (const state of ["신규 이메일", "기존 이메일"]) {
    const row = scenarios.split("\n").find((line) => line.startsWith(`| ${state} |`));
    assert.ok(row?.includes(accepted[1]), `Mismatched signup response for ${state}`);
  }
  for (const source of [signup[0], scenarios, tester]) {
    assert.doesNotMatch(source, /EMAIL_DUPLICATE|이미 존재하는 이메일|비밀번호가 틀립니다|계정이 잠겼습니다/);
  }
  assert.doesNotMatch(tester, /echo .*\$\{?TOKEN/);
});

test("zephermine section files carry the conventions into the Quality Gate", () => {
  const sections = read("skills/zephermine/references/section-splitting.md");
  assert.match(sections, /목록 API는 페이지네이션·크기 상한·정렬 허용 컬럼을 지킴/);
  assert.match(sections, /반복문 안에서 쿼리·API 호출 없음 \(N\+1\)/);
});

// 설계 없이 구현하는 포세이돈 자유 모드는 젭마인 섹션 파일을 거치지 않으므로
// 규약 정본을 직접 가리키지 않으면 페이지네이션이 다시 빠진다.
for (const file of ["skills/zephermine/references/direct-build-guide.md"]) {
  test(`${file} fixes and reviews the API conventions`, () => {
    const text = read(file);
    assert.match(text, /\*\*API 규약 고정\*\*/);
    assert.match(text, /references\/api-spec-guide\.md`의 `## Conventions`/);
    assert.match(text, /\| API 규약 \(API 작업만\) \|/);
  });
}
