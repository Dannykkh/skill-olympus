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
