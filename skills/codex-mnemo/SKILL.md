---
name: codex-mnemo
description: Codex CLI 과거 대화 검색, 서브에이전트 작업 추적과 장기기억 설정에 사용한다. notify 훅으로 대화 자동 저장, 키워드 태깅, 과거 검색을 제공한다. /mnemo, 므네모, 장기기억, 기억해, 이전에, handoff, 핸드오프, 세션 저장, codex 기억, codex memory 요청에 사용한다.
---

# Codex-Mnemo - Codex CLI 기억 시스템

> 기억의 여신 Mnemosyne에서 유래. Claude Code용 Mnemo를 Codex CLI에 이식.

Codex CLI 세션 간 컨텍스트 유지를 위한 장기기억 시스템입니다.

## 설치

```bash
node skills/codex-mnemo/install.js              # 설치
node skills/codex-mnemo/install.js --check      # 설치/notify 진단
node skills/codex-mnemo/install.js --uninstall  # 제거
```

Windows 설치기는 Mnemo·TermSnap의 알려진 notify 중계 스크립트에서 native 인자 전달을
보정한다. 원본은 같은 경로의 `.pre-mnemo-transport.bak`에 한 번 보존하고 기존 명령·알림
체인은 유지한다. Codex Computer Use가 `--previous-notify`에 기존 알림을 담고 있으면
안쪽 명령의 저장 연결을 확인하고 바깥 알림을 보존한다. `invoke-notify.ps1`이 명시적으로 Windows argv를 인코딩해 PowerShell 5.1과
PowerShell 7 `Legacy` 모드에서도 JSON 따옴표·역슬래시·빈 인자를 보존한다.

`--check`는 설치 파일과 알려진 위험 중계 구문을 정적으로 검사한다. 실제 대화 전송·저장의
성공을 뜻하지 않는다. 소스 checkout의 실행 회귀 검사는 `node --test scripts/tests/codex-notify-forwarding.test.js`
이며, 격리한 프로젝트에서 입력·답변·기존 알림 전달과 재전달 중복 방지를 확인한다.
TermSnap이 중계 스크립트를 다시 생성했다면 설치기를 재실행해 보정하고 다시 검사한다.

---

## 병렬 작업의 변경 파일 검사

변경 파일 검사는 알림의 `thread-id`로 찾은 세션과 첫 `session_meta`의 식별자·작업 경로가
일치할 때만 수행한다. 턴 경계와 `turn-id`가 있으면 해당 턴의 변경만 검사한다.
같은 폴더의 최신 세션을 대신 검사하지 않는다. 식별자가 없는 구형 알림은
기존 대화 저장 경로를 유지하고 변경 검사를 건너뛴다.

관찰의 `session`은 `thread-id`(없으면 `unknown`), `turn_id`는 개별 턴의 ID다.
`files`는 해당 턴에서 확인한 편집 경로를 프로젝트 루트 기준으로 담는다. 셸에서 직접 고친 파일과
종료되지 않은 턴은 관찰에서 빠질 수 있어 인계할 때 Git 변경 후보도 함께 확인한다.

## Claude Code Mnemo와의 차이

| | Claude Code (Mnemo) | Codex CLI (Codex-Mnemo) |
|---|---|---|
| 훅 | 2개 (UserPromptSubmit + Stop) | **1개** (notify: agent-turn-complete) |
| 데이터 전달 | stdin JSON + transcript JSONL 파싱 | **notify payload(JSON)** (argv/stdin/파일경로 모두 처리) |
| 설정 | settings.json (JSON) | **config.toml** (TOML) |
| 규칙 파일 | CLAUDE.md | **AGENTS.md** |
| 저장 경로 | `conversations/*-claude.md` | **`conversations/*-codex.md`** |
| 중복 방지 | 입력 세대·응답 UUID | **turn-id 기반** |

---

## 핵심 원칙

| 원칙 | 설명 |
|------|------|
| **빠르게** | 기본은 훅에서 AI 호출 금지. 단, Chronos auto-continue는 예외 체인 |
| **단순하게** | 파일 기반, DB 없음 |
| **검색 가능하게** | 키워드 + 동의어 확장 |

전역 작업 규칙의 정본은 [templates/agents-md-rules.md](templates/agents-md-rules.md)이며,
설치기가 `<CODEX_HOME>/AGENTS.md`의 `CODEX-MNEMO` 관리 블록에 반영합니다.
요청 언어로 응답하고 코드맵을 우선 조회하며, 과거 검색은 메모리 → 대화 링크·태그 → 본문
→ 원본 세션 파싱·복구 순서입니다. 정확한 검색·기억·핸드오프 정책이 필요할 때 정본을 읽습니다.
읽기 전용 요청에서는 복구 파일을 쓰지 않습니다. `--dry-run`은 복구 후보의 집계를 확인하는
옵션이며 대화 본문을 출력하는 검색 기능으로 간주하지 않습니다.

일반 대화의 선호·약속·변경 이유는 [대화 맥락 회상](references/recall.md)을 따라 조회합니다.
동봉된 `scripts/recall.py`가 기존 태그·예약 ID·근거 링크로 질문과 응답을 함께 반환합니다.
검색어·동의어와 의미 판단은 현재 에이전트가 맡으며 파일을 수정하지 않습니다.

---

## 포함 파일

기존 기억의 경로·근거 형식은 공통 닥터의 `--upgrade-memory`로 정비합니다.
실행 범위와 보존 규칙은 [기억 정비 계약](docs/memory-hygiene.md)을 따릅니다.

```
codex-mnemo/
├── SKILL.md                     # 이 파일
├── install.js                   # 설치/제거 스크립트
├── hooks/
│   ├── save-turn.ps1            # Windows notify 오케스트레이터 (+ Chronos optional chain)
│   ├── save-turn.sh             # Linux/Mac notify 오케스트레이터 (+ Chronos optional chain)
│   ├── invoke-notify.ps1         # Windows native notify 인자 전달
│   └── store-turn.js            # 전체 입력·답변·표식의 동시 저장, 대기 턴 재시도
├── scripts/
│   └── reconcile_codex_conversations.py  # rollout JSONL → conversations/ 복구
└── templates/
    └── agents-md-rules.md       # AGENTS.md 주입 규칙
```

---

## Reconcile (누락 턴 복구)

notify가 전달되지 않은 완료 턴은 `reconcile_codex_conversations.py`가 원본
`<CODEX_HOME>/sessions/YYYY/MM/DD/rollout-*.jsonl`에서 찾아 대화 파일에 복구합니다.
질문·답변 없이 압축만 수행한 턴은 `compaction_only`로 따로 셉니다.

강제 종료로 입력 뒤에 종료 이벤트 없이 다음 턴이 시작되면 `--dry-run --verbose`의
`interrupted` 또는 병합 미리보기의 `manifest.json` 안 `interrupted_root_turns`에서
세션·턴 ID를 찾습니다. 해당 원본 입력과 현재 파일을 대조해 빠진 작업만 이어갑니다.
끝나지 않은 마지막 턴은 실행 중일 수 있어 별도 중단으로 판정하지 않습니다.
완료되지 않은 답변을 추정해 대화 파일에 추가하지 않습니다.

여기서 `<CODEX_HOME>`은 `CODEX_HOME` 환경 변수 값이며, 미설정 시 `~/.codex`입니다.

**Dedup 키**: 완료 턴의 `turn-id`와 대화의 `<!-- turn:... -->` 표식을 사용합니다.
notify에 turn-id가 없는 옛 실행은 입력·답변 전체의 SHA-1 표식을 사용합니다.
복구 도구는 `conversations/.mnemo-index.json`의 `codex` 네임스페이스에 턴 ID를 저장합니다.
Claude 인덱스(`claude` 네임스페이스)와 충돌하지 않습니다.
같은 문답도 턴 ID가 다르면 각각 복구합니다. 자정 뒤 저장한 턴은 기존 날짜에서 확인합니다.
같은 ID가 여러 날짜에 이미 존재하면 원문을 유지하고 `unresolved`에 보고합니다.

**자동 실행**: Claude Code의 `SessionStart` 훅(`reconcile-conversations.ps1/.sh`)이
Claude 기록과 최근 7일의 Codex 기록을 복구합니다. Codex만 사용하는 환경에서는 이
SessionStart 복구가 실행되지 않으므로 과거 전체 누락은 `--all`로 별도 대조합니다.

**수동 실행**:
```bash
python skills/codex-mnemo/scripts/reconcile_codex_conversations.py              # 최근 7일(세션 파일 수정 시각 기준)
python skills/codex-mnemo/scripts/reconcile_codex_conversations.py --all        # 전체 기간
python skills/codex-mnemo/scripts/reconcile_codex_conversations.py --dry-run    # 원본 스캔 집계만 (병합을 건너뛰어 canonicalized·added·subagent_records_removed는 늘 0)
python skills/codex-mnemo/scripts/reconcile_codex_conversations.py --all --staging-dir <임시폴더>  # 병합 미리보기: 결과 대화 파일 + manifest.json, 실제 대화는 그대로
python skills/codex-mnemo/scripts/reconcile_codex_conversations.py --project-root D:/git/foo
```

---

## 서브에이전트 작업 조회

사용자가 워커의 대화·수행 과정·검증 근거를 물으면 PM의 **정확한 세션 ID**로 조회한다.
현재 세션 ID를 일별 대화의 첫 턴이나 최신 파일에서 추정하지 않는다. 사용할 수 있는
네이티브 `thread/list`·`thread/read`가 있으면 우선하며, 로컬 원본 조회는 다음 도구를 쓴다.
`module_root`는 이번에 읽은 이 `SKILL.md`의 디렉터리다.

```bash
python -B "<module_root>/scripts/trace_subagents.py" --project-root "<workspace>" --parent-session "<PM-ID>"
python -B "<module_root>/scripts/trace_subagents.py" --project-root "<workspace>" --parent-session "<PM-ID>" --session "<child-ID>" --term "검사"
```

첫 명령은 같은 프로젝트의 직계·중첩 워커와 마지막 보고·원본 경로를 반환한다. 두 번째는
워커에게 전달된 메시지, 도구 호출·인자·결과와 답변을 행 번호와 함께 읽는다. 검색은 정제된
내용에 적용하며 `--offset`·`--limit`·`next_offset`으로 이어 읽는다. 전체 JSON의 문자 수는
`--max-chars`로 제한한다. `content_omitted`가 있으면 같은 offset에서 예산을 늘려 조회한다.
활성·보관 세션을 조회하며 부모에게서 상속한 과거 턴, 시스템 주입·reasoning은 제외한다.
`<private>`와 식별 가능한 비밀값을 가리고 파일은 생성·수정하지 않는다. 워커의 보고와
실제 도구 결과를 구분하며, 원본이 삭제됐거나 PM과의 계보가 없으면 미확인으로 보고한다.
이 조회 기능은 Codex용이며 다른 CLI의 서브에이전트 추적 parity를 주장하지 않는다.

## 동작 흐름

```
Codex CLI 대화
    ↓
[notify: agent-turn-complete]
    → JSON 페이로드 수신 (argv/stdin/파일경로)
    → thread-id 세션 파일의 첫 session_meta가 하위 에이전트면 저장·관찰·이어가기를 건너뜀
      (notify는 하위 에이전트 턴에도 실행된다. 변경 파일 검사 bridge만 돈다. 세션 파일이 없으면 저장)
    → 저장·복구 모두 AGENTS.md 지침·<environment_context>를 입력 조각별로 제외하고 실제 요청만 유지
    → 복구 요약의 actual_user_messages는 user_message 이벤트 수, fallback_user_turns는 response_item에서 요청을 찾은 턴 수
    → save-turn(오케스트레이터)에서 공통 저장기 호출
      → MEMORY.md + memory/*.md scaffold 자동 생성(없을 때만)
      → store-turn.js: 같은 턴의 실제 입력을 순서대로 저장(추가 입력은 Follow-up)
      → 누적 알림은 세션·작업 경로·턴 시작과 현재 턴의 입력 전체가 알림 끝과 일치할 때만 이전 문맥을 뺌
        (세션 파일 없음·불일치·읽기 실패 시 알림의 사용자 입력을 보존)
      → 비어 있지 않은 답변은 길이와 관계없이 저장, 백슬래시·코드 블록을 그대로 보존
      → conversations/.mnemo-pending/에 private 블록을 제거한 완전한 턴을 먼저 보존
      → 프로젝트 잠금 안에서 문답과 관찰을 순서대로 저장. 턴 식별자와 성공한 편집 경로도 대기 파일에 보존
      → 실행 중인 다른 Codex 알림의 작업은 해당 프로세스에 맡기고 종료된 대기 턴만 회수
      → 쓰기 실패 시 부분 기록을 원래 길이로 되돌리고 제한된 재시도
      → 계속 실패하면 대기 파일과 오류 로그를 남김(성공 로그는 쓰지 않음)
      → 다음 notify가 대기 턴을 재시도하고 성공한 대기 파일만 제거
    → (optional) auto-continue-loop 설치 시 continue-loop 호출
      → loop-state.md 확인
      → 미완료이고 알림 `thread-id`가 루프 소유 UUID와 일치하면 background `codex exec resume <thread-id> -`
```

Node.js가 필수입니다(기존 프로젝트 루트 판별기·hook bridge와 같은 런타임).
`store-turn.js`는 Codex 입력을 해석하고 공통 `mnemo-record-store.js`에 전달합니다.
저장·실패 복구 계약은 [대화 레코드 저장 계약](references/record-storage.md)을 따릅니다.
notify 입력이 비면 thread-id의 원본 세션에서 해당 턴만 읽고, AGENTS·환경·하위 작업 알림을
제외합니다. 파일 잠금이 해제돼도 새 notify가 없으면 대기 턴은 아직 Markdown에 반영되지
않습니다. 원본 세션과 `.mnemo-pending/`을 보존하고 다음 notify 또는 수동 복구를 실행합니다.
프로세스가 OS에서 강제 종료되는 모든 시점의 디스크 영속성을 보장하는 계약은 아닙니다.

사용자가 `/fork`한 일반 세션은 저장한다. `forked_from_id`는 계보이며 하위 에이전트 표시가
아니다. 복구는 포크 뒤 이 세션에 속한 턴만 처리해 상속한 부모 대화를 중복 반영하지 않는다.

---

## 저장 위치

| 파일 | 위치 |
|------|------|
| 대화 로그 | `conversations/YYYY-MM-DD-codex.md` |
| 의미기억 | `MEMORY.md` (프로젝트 루트) |
| 훅 | `<CODEX_HOME>/hooks/save-turn.ps1\|.sh` |
| 설정 | `<CODEX_HOME>/config.toml` |
| 규칙 | `<CODEX_HOME>/AGENTS.md` |
| 핸드오프 | 공통 프로젝트 경로 `docs/handoffs/YYYY-MM-DD-HHMMSS-slug.md` |

> 핸드오프는 CLI별 홈 디렉터리가 아니라 프로젝트 안의 공통 디렉터리 `docs/handoffs/`를 사용합니다.
> Claude, Codex, Antigravity가 같은 프로젝트 핸드오프를 이어받기 위한 의도된 동작입니다.
> 핸드오프 작성 시 Mnemo의 공통 품질 계약을 따른다: `Feature/Flow/Decision Snapshot`에 구현 기능 목록,
> 구성도, 기능 경계, 입력→처리→저장→표시 흐름, 주요 결정/대안/근거를 남긴다. CodeMap은 TermSnap 산출물이므로
> 핸드오프는 CodeMap을 대체하지 않고 현재 세션의 구현 근거와 구성도를 작성한다.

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
