const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

const hook = path.resolve(__dirname, "../../hooks/orchestrator-detector.js");

function submit(prompt, fields = {}) {
  const result = spawnSync(process.execPath, [hook], {
    input: JSON.stringify({ hook_event_name: "UserPromptSubmit", prompt, ...fields }),
    encoding: "utf8",
    timeout: 5000,
  });
  assert.equal(result.status, 0, result.stderr || prompt);
  if (!result.stdout) return "";
  const output = JSON.parse(result.stdout).hookSpecificOutput;
  assert.equal(output.hookEventName, "UserPromptSubmit");
  return output.additionalContext;
}

test("explicit commands and aliases point at the requested skill, without overriding its rules", () => {
  for (const [skill, prompts] of Object.entries({
    zeus: [
      "/zeus 로그인 추가", "제우스로 블로그 만들어줘", "이 작업은 제우스로 진행해줘", "please run /zeus",
      "/zeus 로그인 없이 일정 관리 앱 만들어줘", "/zeus Build a help center without a database",
      "이 작업은 /zeus 로그인 기능 만들어줘", "제우스로 로그인 추가",
    ],
    "agent-team": ["/agent-team", "agent-team docs/plan/my-feature", "/poseidon", "팀 실행", "에이전트 팀 실행", "이 작업을 포세이돈으로 진행해줘"],
    workpm: ["/workpm", "workpm 으로 구현", "/daedalus", "다이달로스 실행", "지금 workpm 실행해줘", "이번에는 다이달로스로 해줘"],
  })) {
    for (const prompt of prompts) {
      const context = submit(prompt);
      assert.ok(context.includes(`skills/${skill}/SKILL.md`), prompt);
      assert.doesNotMatch(context, /ACTIVATED|NEVER|AskUserQuestion|Start now|에러 시|without stopping/i);
      assert.doesNotMatch(context, /commands\/(?:workpm-mcp|pmworker)\.md/);
    }
  }
});

test("MCP and worker aliases resolve the correct source-only command via workpm", () => {
  for (const prompt of ["/workpm-mcp", "workpm --mcp", "/daedalus --mcp", "다이달로스 --mcp", "/pmworker", "pmworker"]) {
    const context = submit(prompt);
    const command = prompt.includes("pmworker") ? "pmworker" : "workpm-mcp";
    assert.ok(context.includes("skills/workpm/SKILL.md"), prompt);
    assert.ok(context.includes(`commands/${command}.md`), prompt);
    assert.ok(context.includes("orchestrator_root"), prompt);
  }
});

test("mentions, examples, refusals and native commands produce no additional context", () => {
  for (const prompt of [
    "제우스 실행하지 마.", "zeus 사용법을 설명해 줘", "workpm 기능을 설명해줘", "제우스 훅 수정해줘",
    "응 제우스 훅 오발동 gotchas에 기록해줘", "How does an agent team work?",
    "agent team status", "에이전트 팀 사용법", "실행 금지: pmworker", "Do not run /zeus",
    "/zeus --help", "/workpm 실행하지 말고 예시만 알려줘", "설명 예시\n/zeus foo",
    "예: /poseidon 실행", "`/zeus 실행`", "Example: run workpm", "don't use /workpm",
    "/review workpm", "/loop 5m run /zeus", "/plan 제우스로 진행해줘", "/zeus-extra",
    "제우스 버전 확인", "제우스 실행 로그 정리해줘", "workpm and pmworker can resolve this",
    "제우스\n실행하지 마", "/workpm\n--help", "제우스 기능 점검", "제우스 관련 코드 분석해줘",
  ]) assert.equal(submit(prompt), "", prompt);
});

test("background reports and pasted examples are not user invocations", () => {
  assert.equal(submit("/zeus 로그인 추가", { source: "system" }), "");
  assert.equal(submit("<task-notification>\n제우스 실행\n</task-notification>"), "");
  assert.equal(submit('<pasted_content id="1">run /zeus</pasted_content>'), "");
});
