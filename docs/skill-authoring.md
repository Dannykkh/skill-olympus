# Skill and Hook Authoring Reference

Reference material moved out of the root `AGENTS.md` so that it is read only when you add or restructure a
skill or hook. The cross-CLI authoring gate stays in [AGENTS.md](../AGENTS.md#cross-cli-authoring-and-sync-gate)
because it applies to every skill change.

## Directory Structure

```
skills/
  {skill-name}/           # kebab-case directory name
    SKILL.md              # Required: skill definition
    scripts/              # Optional: deterministic helpers
    references/           # Optional: details loaded only when needed
    assets/               # Optional: files copied into generated output
```

Release zips are not kept in `skills/`; see [Release Zip Assets](#release-zip-assets).

## Naming Conventions

- **Skill directory**: `kebab-case` (e.g., `vercel-deploy`, `log-monitor`)
- **SKILL.md**: Always uppercase, always this exact filename
- **Scripts**: `kebab-case.sh` (e.g., `deploy.sh`, `fetch-logs.sh`)
- **Zip file**: Must match directory name exactly: `{skill-name}.zip`

## SKILL.md Format

```markdown
---
name: {skill-name}
description: {One sentence describing when to use this skill. Include trigger phrases like "Deploy my app", "Check logs", etc.}
---

# {Skill Title}

{Brief description of what the skill does.}

## How It Works

{Numbered list explaining the skill's workflow}

## Usage

```bash
bash "<module_root>/scripts/{script}.sh" [args]
```

`module_root` is the directory containing the exact `SKILL.md` loaded for this run. Never hardcode
`~/.claude`, `~/.codex`, or `~/.gemini` as the location of the skill's own resources.

**Arguments:**
- `arg1` - Description (defaults to X)

**Examples:**
{Show 2-3 common usage patterns}

## Output

{Show example output users will see}

## Present Results to User

{Template for how Claude should format results when presenting to users}

## Troubleshooting

{Common issues and solutions, especially network/permissions errors}
```

## Best Practices for Context Efficiency

Skills are loaded on-demand — only the skill name and description are loaded at startup. The full `SKILL.md` loads into context only when the agent decides the skill is relevant. To minimize context usage:

- **Keep SKILL.md concise** — put detailed reference material in separate files (progressive disclosure)
- **Write short, routing-focused descriptions** — include trigger words and boundaries; put workflow details in the body
- **Use progressive disclosure** — reference supporting files that get read only when needed
- **Prefer scripts over inline code** — script execution doesn't consume context (only output does)
- **File references work one level deep** — link directly from SKILL.md to supporting files

## Script Requirements

- Add a script only when repeated deterministic execution materially improves reliability.
- For Bash helpers, use `#!/bin/bash`, `set -e`, stderr for status, stdout for machine-readable output,
  and a cleanup trap when temporary files are created.
- Resolve scripts, references, and assets from `module_root`; do not assume a runtime-specific install home.
- When a helper is not portable across the supported operating systems, document the supported runtime and
  provide a main-context fallback instead of claiming cross-CLI parity.

## Release Zip Assets

Build `{skill-name}.zip` only at release time, from the committed files (`git show HEAD:<path>`), into a
temporary folder outside the repository, and attach it to the GitHub Release. Do not leave zip copies in
`skills/`: untracked copies drift from the source and get swept into `git add -A`.

## End-User Installation

For this repository, recommend the all-runtime installer:

```bash
# Windows
install.bat

# macOS/Linux/Git Bash
bash install.sh
```

The managed global locations are:

| Runtime | Skill location |
|---------|----------------|
| Claude Code | `~/.claude/skills/{skill-name}/SKILL.md` |
| Codex CLI | `${CODEX_HOME:-~/.codex}/skills/{skill-name}/SKILL.md` |
| Antigravity CLI | `~/.gemini/antigravity-cli/skills/{skill-name}/SKILL.md` |
| Grok Build | Claude compatibility surface at `~/.claude/skills/` |
| [OpenCode](opencode.md) | Claude skills and catalog, dedicated Mnemo and command plugins under `~/.config/opencode/plugins/` |

Antigravity workspace-only skills use `.agents/skills/{skill-name}/SKILL.md`.

For a standalone manual Claude installation:

**Claude Code:**
```bash
cp -r skills/{skill-name} ~/.claude/skills/
```

**claude.ai:**
Add the skill to project knowledge or paste SKILL.md contents into the conversation.

If the skill requires network access, instruct users to add required domains at `claude.ai/settings/capabilities`.

---

## Skills vs Agents: When to Use

Based on [Vercel's agent evaluation research](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals):

|Use Case|Recommended|Reason|
|---|---|---|
|Framework knowledge|AGENTS.md|Passive context = 100% pass rate|
|Code generation rules|AGENTS.md|Always available, no decision point|
|User-triggered workflows|Skills|기본 활성 진입점은 명시 호출; source-only는 자연어 요청으로 카탈로그 직접 로드|
|Version migrations|Skills|One-time, explicit action|
|Architecture changes|Skills|Requires user confirmation|

### Key Insight

> **Retrieval-led reasoning > Pre-training knowledge**
>
> When documentation exists in this repo, READ IT before relying on training data.
> Training data may be outdated; local docs are authoritative.

---

## Hooks (Automatic Enforcement)

훅은 특정 이벤트에서 자동 실행되어 규칙을 강제합니다.

Claude 통합 설치기와 Mnemo 단독 설치기는 `skills/mnemo/scripts/claude-tool-hook.js`에서
공유하는 명령으로 훅을 등록하고 확인한다. 같은 설정 폴더에 설치한 Bash·PowerShell 명령만
교체하거나 제거한다. 같은 그룹의 개인 명령과 다른 경로의 동명 스크립트는 기존 matcher를 유지한다.
`settings.json`의 UTF-8 BOM을 허용하고 JSON을 읽을 수 없으면 덮어쓰지 않고 실패한다.
`node skills/mnemo/install.js --check`로 네 가지 등록의 이벤트·명령·경로·matcher와 중복을 확인한다.

### Available Hooks

|훅|타이밍|트리거|동작|
|---|---|---|---|
|check-new-file.sh|PreToolUse|새 파일 생성|유사 파일 경고|
|protect-files.sh / .ps1|PreToolUse|민감 파일 수정|대상 경로 검사 후 거부 사유를 stderr로 보내고 종료 코드 2 반환|
|validate-api.sh|PostToolUse|API 파일 수정|구문/타입 검사|
|save-conversation.sh|UserPromptSubmit|모든 입력|사용자 입력을 대화 파일에 저장|
|save-response.sh|Stop|세션 종료|Assistant 응답을 대화 파일에 저장|
|save-tool-use.sh|PostToolUse|Claude는 기존 미기록 12종을 실행 전에 제외|편집·명령·MCP 등 사용 로그와 gotchas/learned 관찰, 편집 관련 결정 안내|
|reconcile-conversations.sh|SessionStart|세션 시작|Claude transcript + Codex rollout JSONL 기준으로 save-response/save-turn이 놓친 턴을 backfill (멱등)|
|orchestrator-detector.js|UserPromptSubmit|Zeus·Agent Team·WorkPM 명시 호출|실행 의도일 때만 해당 정본 경로 안내|
|loop-stop.sh|Stop|Chronos 루프 활성 시|세션 종료 가로채서 프롬프트 재투입 (자동 반복)|

### 3-Layer Architecture

```
Layer 1: AGENTS.md (Passive Guidelines)
  → 핵심 규칙이 항상 컨텍스트에 존재
  → AI가 처음부터 좋은 코드 작성

Layer 2: Hooks (Automatic Enforcement)
  → 규칙 위반 자동 감지
  → 즉시 피드백

Layer 3: Skills (On-demand Analysis)
  → 기본 활성 하네스는 slash/별칭으로 진입
  → source-only 분석 모듈은 자연어 요청 시 카탈로그 원본 직접 로드
```

### Hook Configuration (settings.json)

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Write",
        "hooks": [{ "type": "command", "command": "bash hooks/check-new-file.sh" }]
      },
      {
        "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "bash hooks/protect-files.sh" }]
      }
    ],
    "PostToolUse": []
  }
}
```
