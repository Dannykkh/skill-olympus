# Chronos 실행 예시와 런타임 연결

선택한 엔진의 목표문·재진입 절차 또는 설치 상태를 확인할 때 해당 절을 읽는다. 아래 경로에서 이 스킬의 스크립트는 실제로 읽은 SKILL.md가 있는 디렉터리를 기준으로 찾는다.

### goal 목표문 필수 요소 (공통)

크로노스가 생성하는 goal 목표문은 지원 런타임에서 동일하게 작동하도록 아래 6가지를 반드시 포함합니다.
특히 **Claude `/goal`의 평가자는 명령을 실행하지 않고 Claude의 대화 출력만 보고 완료를 판정**합니다.
Antigravity의 내부 판정 방식을 추정하지 않으며, 모든 런타임에서 "검증 결과를 대화에 출력"을 공통 계약으로 둡니다.

1. **측정 가능한 end state** — 예: "test/auth 전부 통과 + 커버리지 80% 이상"
2. **검증 방법 명시** — 어떤 명령으로 증명하는지: "`npm test`가 exit 0"
3. **검증 결과를 대화에 출력** — 평가자가 볼 수 있게 실제 실행 결과를 노출 (자가 판단 금지)
4. **바뀌면 안 되는 제약** — 예: "다른 테스트 파일은 수정 금지"
5. **turn/시간 상한** — 무한 루프 방지: "또는 50턴 내 미완료면 중단하고 보고"
6. **주차 규칙** — 막힌 이슈는 사유와 함께 로그에 주차(PARKED)하고 다음 이슈로 진행.
   검증 실패는 새 근거가 있는 시도만 기존 예산 안에서 수행하고, 더 진행할 수 없는 이유와 추천안을 남긴다.
   남은 이슈가 전부 주차 상태면 `Chronos Blocked`와 Owner Decision Brief로 미완료를 보고한다.
   목표 달성과 실행 중단을 구분하며, 네이티브 goal의 차단·상한 정책을 따른다. 이 보고를 성공으로 바꾸지 않는다.

---

## 동작 원리

### 1순위 — goal 목표문 생성 + 연동

```
/chronos 버그 다 고쳐줘 --completion-promise '모든 테스트 통과'

→ 1. 스코프 감지 + 검증 게이트(테스트 명령) 감지 + 로그 초기화
     + setup-loop --runtime {runtime} --goal-mode 실행 → 현재 CLI에서만 훅 충돌 방지
→ 2. 크로노스가 goal 목표문을 생성해 제시:
     ┌─────────────────────────────────────────────────────────┐
     │ /goal 아래 규율로 진행하고, 충족되면 멈춰라:              │
     │  - src/ 안에서 한 번에 한 이슈씩 FIND→FIX→VERIFY          │
     │  - 우선순위 Critical>High>Medium>Low                      │
     │  - 막힌 이슈는 사유를 적어 로그에 주차(PARKED)하고        │
     │    다음 이슈로 — 이슈 하나가 루프를 멈추지 못한다         │
     │  - 새 근거가 있는 재시도만 기존 예산 안에서 수행         │
     │  - 매 수정 후 `npm test`를 실행하고 결과를 대화에 출력    │
     │    (Claude 평가자는 출력만 봄 — 자가 판단 금지)           │
     │  - 각 사이클을 docs/chronos/chronos-log.md에 기록         │
     │  - 50턴 내 미완료면 중단하고 보고 (무한 루프 방지)        │
     │  - 전부 proved + 테스트 PASS 확인 시 <promise>모든 테스트 통과</promise> 출력 │
     │  - 남은 이슈가 전부 주차면 주차 이슈별 Brief를 포함한     │
     │    "Chronos Blocked"로 미완료 보고 (성공 promise 금지)   │
     └─────────────────────────────────────────────────────────┘
→ 3. 사용자가 이 목표문을 /goal로 설정 (입력 한 번)
→ 4. 네이티브 goal이 Stop마다 "목표 충족?" 체크 → 미충족이면 다음 턴 계속
→ 5. 매 턴 크로노스 규율 적용: 한 사이클 한 이슈, 우선순위 순, 검증 실행, 로그 append
→ 6. 검증 PASS + <promise> 출력 → goal 게이트 통과 → 정지
```

### 1.5순위 — 네이티브 /loop 심장박동 (Claude 전용)

`/goal`은 사용자 입력으로만 켜지지만, 네이티브 `/loop`는 **스킬이라 크로노스가 Skill 도구로 직접 호출**할 수 있습니다.
사용자가 목표문 설정을 건너뛰길 원하거나 `--heartbeat`를 지정하면 이 엔진으로 기계 심장박동을 만듭니다.

```
→ 1. setup-loop --runtime claude --goal-mode 실행 → Claude Stop 이중 재투입 차단
→ 2. 크로노스가 Skill 도구로 네이티브 /loop를 인터벌 모드로 호출: /loop 10m {재진입 프롬프트}
     재진입 프롬프트 (고정형 — 멱등하게 작성):
     ┌─────────────────────────────────────────────────────────┐
     │ docs/chronos/chronos-log.md를 읽고(READ 재진입 규약)      │
     │ 크로노스 루프를 이어가라.                                  │
     │  - 전부 proved + gate PASS: Chronos Complete 후 /loop 중지     │
     │  - 전부 주차: Chronos Blocked와 Brief 보고 후 /loop 중지 │
     │  - 아니면: FIND→FIX→VERIFY→LOG 사이클을 계속 수행          │
     │  - 우선순위/주차/검증 규칙은 chronos-log 상단의 규율 참조  │
     └─────────────────────────────────────────────────────────┘
→ 3. 하네스가 인터벌마다 재투입 — 모델이 중간에 멈춰도 다음 발화가 로그에서 이어받는다 (의지가 아니라 기계)
→ 4. 완료 또는 전부 주차 시 해당 결과를 보고한 뒤 /loop 중지 (전부 주차는 blocked이며 성공이 아님)
```

- **인터벌 모드가 기본** (기본 10m): 자가 페이싱(dynamic) 모드는 매 턴 모델이 다음 웨이크업을 예약해야 해서
  "의지" 문제가 재발합니다. 인터벌은 하네스가 무조건 재투입합니다.
- **재진입은 멱등**: 매 발화가 로그·완료 계약을 먼저 확인하고, 이미 완료 상태면 일하지 않고 루프만 중지합니다.
- 규율(검증 게이트·주차·완료 계약)은 로그 상단에 기록해 두므로, 재진입 발화가 컨텍스트 없이 시작해도 복원됩니다.
- Codex/Antigravity에는 Claude식 네이티브 `/loop`가 없으므로 이 엔진은 **Claude 전용** — 다른 CLI는 2·3순위로 폴백. Antigravity `/schedule`은 시간 기반 예약이며 이 완료 게이트와 같지 않습니다.
- `/goal`과 동시 사용 금지 (같은 지속성 레이어 중복 — 하나만).

### 2순위 — Stop 훅 / notify 폴백 (goal 미지원·미설정 환경)

```
→ 1. 프로젝트 루트에서 setup-loop.sh 또는 .ps1에 --runtime claude / codex / antigravity 중 하나를 지정해 해당 CLI 상태만 생성
→ 2. AI가 크로노스 사이클 수행 (FIND→FIX→VERIFY)
→ 3. turn 종료/세션 종료 시도 → 훅 체인이 상태 파일 재검증해 재투입:
     - Claude: loop-stop.sh(Stop 훅)가 block + 같은 프롬프트 재투입
     - Codex: save-turn notify → continue-loop → codex exec resume <thread-id> -
     - Antigravity: `antigravity-hook.js chronos` Stop 훅이 `.chronos/loop-state.md` 검사
→ 4. 검증된 완료 또는 Chronos Blocked 보고 → 훅이 성공/미완 사유를 구분해 상태 파일 삭제 → 종료
```

## 사용법

```bash
# 기본 — 자동 스코프 감지, 엔진 자동 판별
/chronos

# 특정 작업 지시
/chronos 버그 다 고쳐줘

# 특정 디렉토리 대상
/chronos src/backend/

# 최대 반복 제한 (훅/직접 루프에서 강제, goal에서는 budget 힌트)
/chronos 인증 버그 고쳐줘 --max-iterations 10

# 완료 조건 지정 (검증 게이트 — 모든 엔진 공통)
/chronos E2E 테스트 전부 통과시켜줘 --completion-promise '모든 테스트 통과'

# 점수형 게이트 — 품질 점수를 완료 조건으로 (promise에 넣지 않으면 점수는 무시됨)
/chronos UI 품질 개선 --completion-promise 'ui-ux-auditor 총점 90 이상'

# /goal 설정 없이 자동 심장박동으로 (Claude 전용 — 크로노스가 네이티브 /loop를 직접 걺)
/chronos 버그 다 고쳐줘 --heartbeat 10m --completion-promise '모든 테스트 통과'

# 정해진 할일만 순서대로 (체크리스트형)
/chronos 아래만 순서대로 완료하고 종료, 이 외 작업 금지: 1) ... 2) ... 3) ... --completion-promise '3개 완료'

# 중단
#  - goal 사용 중: 세션에서 /goal 해제 (esc 또는 /goal stop)
#  - heartbeat 사용 중: /loop 중지 지시 (네이티브 /loop의 중지 절차)
#  - 훅 폴백: cancel-loop 스크립트
bash  skills/auto-continue-loop/scripts/cancel-loop.sh
pwsh -File skills/auto-continue-loop/scripts/cancel-loop.ps1
```

**공식 호출명:** `/chronos` (별칭: `크로노스`)

> **구 별칭 `/loop` 폐기 (2026-06-11):** Claude Code에 네이티브 `/loop`(주기 반복 실행기)가 들어오면서
> 이름이 충돌해 크로노스 별칭에서 제거했습니다. 크로스-CLI 호출명 통일 정책에 따라 Codex/Antigravity에서도 동일하게 제거.

> **언제 무엇을 쓰나 (네이티브 3종과의 구분):**
>
> | 도구 | 본질 | 쓰는 상황 |
> |------|------|----------|
> | 네이티브 `/goal` | Stop 게이트 (멈춤 방지) | "끝까지 돌리기"만 필요할 때 — 단독으로 충분 |
> | 네이티브 `/loop` | 반복 실행기 (인터벌/자가 페이싱 재투입) | 폴링·정기 작업: "5분마다 배포 확인", "주기적으로 X 실행". 완료 기준·검증 게이트 없음. 크로노스가 1.5순위 심장박동 엔진으로 차용(`--heartbeat`) |
> | `/chronos` | 루프 규율 (검증 게이트 + 우선순위 + 감사 로그) | "검증으로 멈추고, 우선순위대로, 흔적을 남기며" 돌릴 때 — goal을 그 규율에 맞게 녹여줌 |

## 시작 보고

```
크로노스(Chronos) 시작
엔진: {네이티브 /goal | Stop 훅·notify | 직접 루프}
스코프: {디렉토리/파일 목록}
검증 게이트: {감지된 테스트 명령}
반복: 최대 {N}회 (또는 무제한)
완료 조건: {조건} (또는 없음)
로그: docs/chronos/chronos-log.md

{1순위면} → 아래 목표문을 /goal로 설정하세요:
{생성된 goal 목표문}
주의: 목표문을 /goal로 설정하지 않으면 지속성 엔진이 없어 루프가 중간에 멈춥니다.
      설정을 원치 않으면 --heartbeat로 다시 호출하세요 (크로노스가 직접 겁니다).
{1.5순위면} → 네이티브 /loop 심장박동 가동 (인터벌 {N}m) — 중단은 /loop 중지로
{폴백이면} → 중단: bash skills/auto-continue-loop/scripts/cancel-loop.sh
```

## 상태 파일 (.claude/.codex/.chronos loop-state.md) — 훅 폴백 전용, AI 접근 금지

> **⚠️ 이 파일은 2순위(훅/notify) 폴백 엔진에서만 사용됩니다. AI는 절대 읽거나 수정하거나 삭제하지 않습니다.**
> 훅(loop-stop.sh/ps1)이 자동으로 생성, 업데이트, 삭제합니다. 네이티브 `/goal`(1순위)은 이 파일을 쓰지 않습니다.

```markdown
---
active: true
iteration: 3
session_id: abc123
last_turn_id: "turn_123"
max_iterations: 20
completion_promise: "모든 테스트 통과"
started_at: "2026-03-12T10:00:00Z"
---

버그 다 고쳐줘
```

**책임 분리:**

| 주체 | 할 수 있는 것 | 할 수 없는 것 |
|------|-------------|-------------|
| **AI (크로노스 규율)** | FIND→FIX→VERIFY 사이클, 검증 게이트 실행, goal 목표문 생성, 로그 기록, (heartbeat 엔진) `/loop` 호출·완료 시 중지 | loop-state.md 읽기/수정/삭제, `/goal` 자동 호출 |
| **지속성 엔진** | Stop 게이트 판정, 재투입, loop-state.md 관리(폴백) | 코드 수정, 테스트 실행 |
| **사용자** | `/goal` 설정/해제, cancel-loop 스크립트로 수동 중단 | - |

**AI가 루프를 끝내는 유일한 방법:**
- 모든 요구사항이 `proved`이고 정의된 검증 게이트가 PASS이면 `Chronos Complete`, 완료 조건이 설정되어 있으면 일치하는 `<promise>조건</promise>`도 출력
- 미증명 요구사항이 전부 주차되면 `Chronos Blocked`와 Brief를 출력. 상한 소진은 `Chronos Exhausted`로 미완 보고
- 훅은 첫 비어 있지 않은 줄의 `Chronos Blocked`를 우선한다. 완료 조건을 설정했다면 마지막 독립 줄(태그 앞)의 정확한 `<promise>조건</promise>`로만 성공한다. 조건이 없을 때는 첫 비어 있지 않은 줄을 `Chronos Complete`로 쓴다. 종료 시 자신의 상태 파일만 정리한다. 네이티브 goal의 종료·차단은 해당 런타임 정책을 따른다.

---

## 실시간 모니터링

```bash
# Linux/Mac
tail -f docs/chronos/chronos-log.md

# Windows PowerShell
Get-Content docs/chronos/chronos-log.md -Wait
```

---

## 엔진 배선

### 네이티브 `/goal` (1순위)

별도 설치가 필요 없습니다. `/goal`이 있는 Claude/Codex/Antigravity에서 크로노스가 규율을 녹인 목표문을 제시하고, 사용자가 `/goal`로 켭니다.
크로노스는 `/goal`을 자동 호출하지 않습니다(슬래시 커맨드 호출 도구 부재). 목표문 생성·제시까지가 크로노스의 역할입니다.

세 런타임 모두 `/goal` 진입점을 제공하지만 활성화·판정·관리 세부는 런타임이 소유합니다. 크로노스는 공통 자연어 목표문과 외부 검증 출력만 요구하며 문서에 없는 세부 명령을 추측하지 않습니다.

### 네이티브 `/loop` 심장박동 (1.5순위, Claude 전용)

별도 설치가 필요 없습니다. `/goal`과 달리 `/loop`는 스킬이므로 **크로노스가 Skill 도구로 직접 호출**할 수 있습니다
(사용자 입력 불필요 — "심장박동은 기계에" 원리). 진입 시 `setup-loop --runtime claude --goal-mode`로 해당 상태 파일을 제거해
Stop 훅과의 이중 재투입을 하드 가드로 차단합니다.

- 중단: 사용자가 `/loop` 중지를 지시하거나, 재진입 프롬프트가 완료 또는 전부 주차를 확인하고 해당 결과를 보고한 뒤 중지합니다.
- `/goal`이 이미 설정된 세션에서는 heartbeat를 걸지 않습니다 (같은 레이어 중복 금지).

다음 표는 별도로 확인된 Codex와 Claude의 관리 차이입니다. Antigravity는 공식 `/goal` 계약까지만 의존합니다.

| 항목 | Codex `/goal` | Claude `/goal` |
|------|---------------|----------------|
| 활성화 | `features.goals` 필요할 수 있음 (`codex features enable goals`) | v2.1.139+면 기본 |
| 완료 판정 | Codex가 직접 명령 실행해 확인 | 별도 평가 모델이 **대화 출력만** 보고 판정 (명령 실행 안 함) |
| 진행 확인 | TUI 상태 | `/goal` (인자 없이) → 턴/토큰/마지막 사유 |
| 중단/관리 | `/goal pause` · `/goal resume` · `/goal clear` | `/goal clear` (별칭 stop/off/reset/cancel) |

> **판정 차이가 핵심**: Claude 평가자는 명령을 실행하지 않으므로, 목표문에 "검증 결과를 대화에 출력"이 반드시 있어야 PASS가 인식됩니다(위 [goal 목표문 필수 요소](#goal-목표문-필수-요소-공통) 참조).

### Claude Code 훅 (2순위 폴백)

`hooks/loop-stop.sh` (Linux/Mac) 또는 `hooks/loop-stop.ps1` (Windows)를
settings.json의 Stop 이벤트에 등록:

```json
{
  "hooks": {
    "Stop": [
      { "type": "command", "command": "bash ~/.claude/hooks/loop-stop.sh" }
    ]
  }
}
```

> `/goal`을 쓰는 환경에서도 이 훅은 무해합니다 — 크로노스가 1순위로 goal을 쓰면 상태 파일을 만들지 않으므로 훅이 재투입할 대상이 없습니다.

### Codex CLI (2순위 폴백)

Codex는 `Stop` 이벤트가 없으므로 root `hooks/loop-stop.*`를 직접 쓰지 않습니다.
대신 `codex-mnemo`의 notify 훅이 `save-turn` 뒤에서 Chronos를 체인합니다. (`/goal` 지원 빌드라면 1순위로 목표문 연동)

1. `node scripts/sync-codex-assets.js`
2. `node skills/codex-mnemo/install.js`
3. `~/.codex/hooks/save-turn.ps1|sh`가 `~/.codex/skills/auto-continue-loop/scripts/continue-loop.ps1|sh`를 호출

Codex는 `.codex/loop-state.md`에 저장한 `CODEX_THREAD_ID`와 notify `thread-id`가 같은 UUID일 때에만 `codex exec resume <thread-id> -`를 실행합니다. 누락·불일치 시 재개하거나 예산을 차감하지 않습니다. 로그는 `docs/chronos/codex-resume.log`에 남습니다.

### Antigravity CLI (goal 미사용 시 2순위 폴백)

`sync-antigravity-assets.js`가 `antigravity-hook.js`를 `~/.gemini/config/hooks/`에 복사하고, `install-hooks-config.js --target antigravity`가 `~/.gemini/config/hooks.json`의 **Stop** 이벤트에 Chronos 핸들러를 등록합니다.
`setup-loop.sh --runtime antigravity` 또는 PowerShell 대응 명령이 `.chronos/loop-state.md`를 만들면 Stop 훅이 Antigravity의 camelCase `conversationId`와 `transcriptPath`를 사용해 완료 여부를 검사하고 `decision: continue`로 다음 턴을 재투입합니다.

- 설치기 계약 테스트와 합성 transcript 검증 전에는 `VERIFIED`로 보고하지 않습니다. 실제 Antigravity 세션에서 Stop 재투입을 확인할 수 없는 환경에서는 3순위 직접 루프를 사용합니다.

---

## Related Files

| 파일 | 역할 |
|------|------|
| `hooks/loop-stop.sh` | Stop 훅 — 세션 종료 가로채기, 2순위 폴백 (Linux/Mac) |
| `hooks/loop-stop.ps1` | Stop 훅 — 세션 종료 가로채기, 2순위 폴백 (Windows) |
| `skills/auto-continue-loop/scripts/setup-loop.sh` | 폴백 루프 시작 스크립트 (Linux/Mac) |
| `skills/auto-continue-loop/scripts/setup-loop.ps1` | 폴백 루프 시작 스크립트 (Windows) |
| `skills/auto-continue-loop/scripts/continue-loop.sh` | Codex notify → background resume (Linux/Mac) |
| `skills/auto-continue-loop/scripts/continue-loop.ps1` | Codex notify → background resume (Windows) |
| `skills/codex-mnemo/hooks/save-turn.sh` | Codex notify 오케스트레이터 + Chronos 체인 |
| `skills/codex-mnemo/hooks/save-turn.ps1` | Codex notify 오케스트레이터 + Chronos 체인 |
| 전역 카탈로그 `flow-verifier` 행의 `읽을 경로` | 선택 시 `${flow_verifier_root}/SKILL.md`의 Chronos 통합 계약 |
| 전역 카탈로그 `code-reviewer` 행의 `읽을 경로` | 리뷰/보안 gate 선택 시 `${code_reviewer_root}/SKILL.md` |
| `skills/systematic-debugging/SKILL.md` | 디버깅 방법론 참조 |
| `${code_reviewer_root}/references/security-audit.md` | code-reviewer 모듈을 로드한 보안 분기에서만 참조 |
| 전역 카탈로그 `ui-ux-auditor` 행의 `읽을 경로` | 점수형 완료 조건 선택 시 `${ui_ux_auditor_root}/SKILL.md` |
