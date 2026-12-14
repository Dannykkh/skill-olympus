#!/usr/bin/env node
// UserPromptSubmit also receives background reports and expanded pasted text.
// Look for an invocation on the first line, never a keyword in the body.
const INVOCATION = /(?:^|\s)(\/?)(zeus|제우스|agent[- ]?team|poseidon|포세이돈|에이전트\s*팀|팀\s*실행|pmworker|(?:workpm|daedalus|다이달로스)(?:[- ]?mcp|\s+--mcp)?)(?:[ \t]*(으로|로|을|를))?(?=\s|$)/i;
const META = /사용법|사용 방법|설명|예시|예제|예[:：]|비교|오발동|실행 (?:방법|로그|여부)|어떻게|뭐야|무엇|\b(?:explain|example|usage|compare|what|how)\b/i;
const NEGATED = /(?:하|쓰|돌리)지\s*(?:마|말|않)|금지|말고|\b(?:not|never|don['’]t)\b/i;
const TASK = /구현|만들|개발|추가|처리|수행|구축|생성|고쳐|\b(?:build|create|implement|fix|deploy|add)\b/i;

function processPrompt({ prompt, source }) {
  if (source === 'system' || typeof prompt !== 'string') return null;
  const text = prompt.trim();
  if (!text || /^[<>`"'!]/.test(text)) return null;

  const [line] = text.split(/[\r\n]/, 1);
  const match = INVOCATION.exec(line);
  if (!match) return null;
  const [token, slash, name, particle] = match;
  const before = line.slice(0, match.index);
  const [args] = text.slice(match.index + token.length).trimStart().split(/[\r\n]/, 1);
  if (before.startsWith('/') || /\bwithout\b/i.test(before)) return null;
  if (META.test(before) || META.test(args) || NEGATED.test(before) || NEGATED.test(args)) return null;
  if (/^(?:훅|스킬|명령어|관련|점검|검토|감사|없이|제외|(?:--)?help\b|[?？])/i.test(args)) return null;

  const run = /\b(?:run|use|start|invoke|activate)$/i.test(before)
    || /^(?:실행|시작|진행|호출|가동|돌려|해\s*줘)/.test(args);
  // Generic team terminology belongs to Claude's native workflow.
  if (!slash && /^(?:agent team|에이전트\s*팀)$/i.test(name) && !/^실행/.test(args)) return null;

  // Mid-sentence mentions need an explicit verb or "with <skill>" task.
  // A leading slash, standalone alias or section path is also a command.
  if (before || particle) {
    const via = slash || particle === '으로' || particle === '로';
    if (!run && !(via && TASK.test(args))) return null;
  } else if (!slash && args && !run && !TASK.test(args) && !/^(?:--|["']|\S+[\\/])/.test(args)) {
    return null;
  }

  let skill = 'workpm';
  let command = 'workpm';
  if (/^(?:zeus|제우스)$/i.test(name)) skill = 'zeus';
  else if (/^(?:agent|poseidon|포세이돈|에이전트|팀)/i.test(name)) skill = 'agent-team';
  else if (/^pmworker$/i.test(name)) command = 'pmworker';
  else if (/mcp$/i.test(name)) command = 'workpm-mcp';

  // This hint does not override the user's intent or duplicate a native skill invocation.
  const hint = `For explicit execution only, use skills/${skill}/SKILL.md once (project, active skill root, then SKILLS-CATALOG.md).`;
  const detail = skill === 'workpm'
    ? ` Follow workpm's source-only resolver for \${orchestrator_root}/commands/${command}.md.`
    : '';
  return {
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: hint + detail,
    },
  };
}

/**
 * Read input from stdin
 */
function readStdin() {
  return new Promise((resolve, reject) => {
    let input = '';

    // stdin 워치독: 활성 턴 진행 중 제출된 프롬프트는 stdin이 전달되지 않을 수 있어
    // 무한 대기 → 훅 타임아웃(60s) 에러가 발생함. 15초 내 미도착 시 fail-open으로 조용히 종료.
    const watchdog = setTimeout(() => resolve(''), 15000);

    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      input += chunk;
    });

    process.stdin.on('end', () => {
      clearTimeout(watchdog);
      resolve(input);
    });

    process.stdin.on('error', (err) => {
      clearTimeout(watchdog);
      reject(err);
    });
  });
}

/**
 * Main entry point
 */
async function main() {
  try {
    const input = await readStdin();

    if (!input) {
      process.exit(0);
    }

    const data = JSON.parse(input);
    const result = processPrompt(data);

    if (result) {
      console.log(JSON.stringify(result));
    }

    process.exit(0);
  } catch (error) {
    console.error(`Hook error: ${error.message}`);
    process.exit(1);
  }
}

// Handle empty stdin
process.stdin.on('close', () => {
  // Handled by readStdin Promise
});

// Run
main();
