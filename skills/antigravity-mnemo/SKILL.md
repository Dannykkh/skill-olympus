---
name: antigravity-mnemo
description: >
  Google Antigravity CLI의 과거 대화 검색, 장기기억, 세션 핸드오프에 사용한다. /mnemo, 므네모, handoff, 기억해, 이전 대화 검색 요청을 처리한다.
  Install, remove, or diagnose Mnemo conversation memory using the global Stop hook and GEMINI.md rules.
---

# Antigravity Mnemo

일반 대화의 선호·약속·변경 이유는 공통 [대화 맥락 회상](references/recall.md)을 따른다.
동봉된 `scripts/recall.py`가 기존 태그·예약 ID·근거 링크로 질문과 응답을 함께 반환한다.
검색어·동의어와 의미 판단은 현재 에이전트가 맡으며 파일을 수정하지 않는다.

Installs the Antigravity-specific Mnemo adapter without changing project files.

## Commands

기존 기억의 경로·근거 형식은 공통 닥터의 `--upgrade-memory`로 정비한다.
실행 범위와 보존 규칙은 [기억 정비 계약](docs/memory-hygiene.md)을 따른다.

```bash
node "<module_root>/install.js"
node "<module_root>/install.js" --check
node "<module_root>/install.js" --uninstall
```

Resolve `module_root` as the directory containing this exact `SKILL.md`; do not assume the repository is the
current working directory.

`ANTIGRAVITY_HOME` may point to an isolated replacement for `~/.gemini` during testing.

## Managed assets

- `~/.gemini/config/hooks/olympus-save-turn.js`
- named entry `olympus-antigravity-mnemo` in `~/.gemini/config/hooks.json`
- marked rules block in `~/.gemini/GEMINI.md`

The installer checks `settings.json` and `config/hooks.json` before migration. It preserves unrelated settings, personal hooks, and an explicit `enableAgents = false`. A legacy `true` is removed only with the corresponding managed `AfterAgent` command. Modified legacy hooks are preserved under `~/.gemini/_olympus-preserved/`.

## Runtime contract

The Stop hook reads Antigravity's `transcriptPath`, stores every unrecorded user input, the latest model answer, and any finished answer to the same request that an earlier Stop missed in `conversations/YYYY-MM-DD-antigravity.md`, redacts `<private>` blocks, and always permits the Stop event. Transcript position and conversation identity distinguish repeated new input from a replay. Node.js is required; persistence and retry follow the shared [record storage contract](references/record-storage.md).

When agy wraps input in `<USER_REQUEST>` followed by automatic metadata, only the request is saved. Plain messages and steering inputs are preserved. Existing entries from earlier versions are matched against their original bodies to avoid re-queuing them during resume.

The answer journal also carries an observation with the conversation ID, response step and confirmed project-relative edit paths. A tool request alone does not prove a write. The adapter matches an `edit_file` request with its successful result for the same path. A `Created file.` result is accepted only for a single `write_file` call. Check Git changes during handoff for shell edits and unfamiliar tool formats.

## Rules and past-work lookup

The global policy source is [templates/gemini-md-rules.md](templates/gemini-md-rules.md): respond in the request's language, use code maps before broad code searches, and search `MEMORY.md` → relevant memory entries → conversation links/tags → conversation text. Preserve native Antigravity workflows and use Olympus only for their documented additional deliverables.

If these sources are insufficient, narrow the project and time range and confirm the actual source transcript path and format. `hooks/save-turn.js` exports `latestTurn(payload)` for read-only extraction of the latest user/model pair. Earlier turns require scoped, read-only parsing of user/model text. Never call `appendTurn` or replay the Stop hook for a read-only request, and never load an entire transcript into context or claim an unavailable recovery command succeeded.

To restore turns the Stop hook missed, run the recovery command. Without `--project-root` it only counts; the default period is the last 7 days.

```bash
node "<module_root>/scripts/reconcile_antigravity_conversations.js" --project-root "<project>" --all --dry-run
node "<module_root>/scripts/reconcile_antigravity_conversations.js" --project-root "<project>" --days 30
```

It reads `brain/<id>/.system_generated/logs/transcript_full.jsonl` (`transcript.jsonl` truncates long text) and takes the workspace from `conversation_summaries.db`, which needs Node.js 22.13 or later. It writes the same markers as the Stop hook, so a rerun adds nothing. Answers with tool calls are progress notes and are skipped, as are child conversations and conversations without a workspace. Observations are not written. Claude Code's SessionStart hook runs it for the current project.

Use `--check` after installation. A failed check means the adapter is not verified; do not report Mnemo as active.

## 프로젝트 저장 경계

기억·대화·핸드오프는 확정된 프로젝트 루트에 저장한다. 공통 규약은 소스의
`skills/mnemo/references/project-storage.md`, 설치 스킬의
`<module_root>/references/project-storage.md`에서 읽는다.

모든 어댑터와 핸드오프·복구 도구는 공통 `mnemo-project-root.js`를 사용한다.
Git 환경변수·하위 cwd로 저장 위치를 바꾸지 않으며, Git도 `.mnemo-root`도 없는
일반 cwd에는 자동 저장하지 않는다. 비-Git 프로젝트는 명시한 workspace에서
초기화한다. 설치 패키지에는 공통 핸드오프 `scripts/`도 포함된다. 소스 checkout의
핸드오프 도구 정본은 `skills/mnemo/scripts/`이다. 실행에는 Python 3와 Node.js가 필요하다.
Python 명령은 `python`·`py`·`python3` 중 `--version`이 되는 첫 것을 쓴다 — `python`만 실패했다고
Python 없음으로 판정하지 않는다(Windows 스토어 별칭, `references/handoff-memory.md` 3항).

## 프로젝트 스킬 자기개선

핸드오프 정제 또는 명시적 개선 작업에서는 [자기개선 계약](references/self-improvement.md)을 읽는다.
동봉된 내부 모듈을 직접 읽으며 별도 slash 등록이나 Jev API는 필요하지 않다.
핸드오프에서는 후보만 남기고, 승인된 개선 작업에서 실제 비교 검증을 수행한다.
