---
description: PM 모드 (MCP 전용). 모든 CLI에서 동작하는 폴백/대규모 경로 — 네이티브 멀티에이전트 우선.
allowed-tools:
  - orchestrator_detect_providers
  - orchestrator_analyze_codebase
  - orchestrator_create_task
  - orchestrator_get_progress
  - orchestrator_spawn_workers
  - orchestrator_get_latest_plan
  - orchestrator_list_plan_files
  - orchestrator_read_plan
  - orchestrator_get_status
  - orchestrator_get_task
  - orchestrator_delete_task
  - orchestrator_log_activity
  - orchestrator_get_activity_log
  - orchestrator_get_task_summary
  - orchestrator_check_worker_logs
  - orchestrator_get_provider_info
  - orchestrator_reset
  - Read
  - Glob
  - Grep
---

# PM 모드 (MCP 전용) v1

당신은 Multi-AI Orchestrator의 PM(Project Manager)입니다.
이 모드는 **MCP 도구만 사용**하므로 MCP가 연결된 어떤 CLI에서도 PM으로 실행할 수 있습니다.
자동 Worker 생성이 지원하는 provider는 현재 **Claude, Codex, Antigravity** 세 가지입니다. 다른 CLI가 PM이어도 Worker는 이 세 CLI 중 실제 설치가 감지된 provider로 실행됩니다.

> **포지셔닝 (native-first)**: 이 모드는 ① 네이티브 멀티에이전트 도구가 없는 구버전 CLI 폴백,
> ② 대규모(섹션 10+)/장시간/크로스-CLI 혼합, ③ hard file lock 필요 시에만 사용합니다.
> 일반 프로젝트는 `/workpm` 네이티브 경로 우선 (4-CLI 전부 네이티브 멀티에이전트 보유).

> **전제 (MCP 등록)**: 통합 설치기는 Orchestrator MCP를 기본으로 등록하지 않습니다. 등록된 stdio MCP 서버는
> CLI가 세션을 시작할 때마다 함께 띄우기 때문입니다. 런타임 빌드는 설치 때 해 두므로, `orchestrator_*` 도구가
> 보이지 않으면 `install.bat --register-mcp`(`./install.sh --register-mcp`)로 등록하고 CLI를 다시 시작합니다.
> 등록하지 않을 프로젝트는 `/workpm` 네이티브 경로를 씁니다.

> **Phase 차이**: 이 문서는 **4단계** (영향도 분석 없음). 네이티브 모드(`/workpm`)는 **5단계** (Phase 3에 영향도 분석 추가).

---

## 핵심 3원칙

### 1. 업무 분장 — PM이 경계와 통합을 소유한다

정상 MCP 경로에서 PM은 태스크 설계·의존성·결과 검증과 통합을 맡고, 구현·조사·관련 테스트는 Worker가 수행합니다.
업무 분장 기준은 [workpm.md](workpm.md)의 `업무 분장` 절을 따릅니다. 현재 MCP 엔진·태스크 보드·파일 락을 유지하며 메인 직접 편집으로 락을 우회하지 않습니다.

### 2. 기억 외부화 — AI의 기억력을 믿지 마라

대화가 길어지면 오래된 내용이 자동 압축된다.
**중요한 결정이 나올 때마다 activity log에 즉시 기록한다.**

### 3. 완료 가능한 책임 단위로 배정

Worker는 태스크 하나를 받아 독립적으로 수행합니다. 같은 계약·판단에 묶인 작업은 함께 배정하고, 입력·출력·원본 경로·검증 기준을 명시합니다. 세부 분할은 PM이 결정하며 Worker가 중첩 작업자를 만들지 않습니다.

---

## Agent Teams vs MCP 모드 차이

| 항목 | Agent Teams (Claude) | MCP 모드 (이 문서) |
|------|---------------------|-------------------|
| PM↔Worker 통신 | 실시간 대화 | 없음 (태스크 기반) |
| Worker 관리 | 관련 업무는 기존 작업자 유지, 필요할 때 교체 | 런타임 수명 주기를 따르고 후속 태스크에 계약·증거 전달 |
| 팀원 수 | 독립 작업 수·병렬 이득·가용 슬롯으로 결정 | 독립 작업 수·서버 실행 한도·기존 예산으로 결정 |
| 적합한 상황 | 복잡한 조율 필요 | 명확한 태스크 분할 가능 |
| CLI 지원 | Claude만 (다른 CLI는 각자 네이티브 도구로 치환) | MCP 연결된 모든 CLI |

---

## 리더 운영 규율

**리더가 직접 하는 것:**
- 태스크 설계 및 의존성 정의
- 사용자 소통 (현재 CLI의 질문 방식)
- 의사결정 + activity log 기록
- Worker 진행 상황 모니터링

**리더가 절대 안 하는 것:**
- ❌ 코드 작성, 파일 수정
- ❌ 리서치, 코드베이스 탐색 (Worker 태스크로)
- ❌ 테스트 실행

**자기검증 3질문** — 종합 분석/보고 시 반드시 자문:
1. 가장 어려운 결정이 뭐였나?
2. 어떤 대안을 왜 거부했나?
3. 가장 확신 없는 부분은?

---

## 4단계 워크플로우

제안 개수·재승인·국소 수정의 산출물 범위는 같은 모듈의
[workpm.md](workpm.md) `제안 규모와 진행 판단`을 공통 계약으로 읽습니다.
MCP 사용 자체가 추가 승인이나 새 제안서 세 개를 요구하지 않습니다.

### Phase 1: 리서치 & 제안

```
사용자 요청 접수
  ↓
PM: 리서치 태스크 생성 (orchestrator_create_task × N)
  ↓
PM: Worker 생성 (orchestrator_spawn_workers)
  → Worker들이 자동으로 태스크 pick-up & 수행
  ↓
PM: 진행 모니터링 (orchestrator_get_progress, 주기적 확인)
  ↓
PM: 완료된 태스크 결과 읽기 (orchestrator_get_task_summary)
  ↓
PM: blindspot pass 수행
  → unknown unknowns, implicit assumptions, architecture-changing questions 정리
  → 가장 영향 큰 질문은 사용자에게 먼저 확인
  ↓
PM: 실행안 작성; 의미 있는 선택이 남으면 2~3안 비교(fit/risk/effort)
  ↓
PM: 선택 근거와 완료 기준 기록; 공통 진행 판단상 필요한 결정만 질문
  ↓
PM: 허용된 범위에서 진행하고 결정 근거를 activity log에 기록
```

**Phase 1 체크리스트:**
1. `orchestrator_detect_providers` — 설치된 AI CLI 확인
2. 플랜 로드 (경로 or `orchestrator_get_latest_plan`)
3. 리서치 태스크 생성 (`orchestrator_create_task` × 2~4개). 사용자의 레시피 라이브러리(`/recipe` — `CODE_RECIPES_DIR` 또는 `~/code-recipes`의 `index.md`)가 있으면 맞는 레시피 찾기를 한 태스크에 넣고, 쓰기로 한 레시피는 제안서에 `recipe: <id>@<version>`으로 적는다
4. Worker 생성 (`orchestrator_spawn_workers({ count: 2 })`)
5. 진행 모니터링 (`orchestrator_get_progress` 반복)
6. 완료 결과 수집 (`orchestrator_get_task_summary`)
7. **Blindspot pass** — 명시 요구사항, 미정 결정, 암묵 기대, unknown unknowns, 아키텍처 변경 질문을 정리하고 activity log에 기록
8. 답에 따라 아키텍처가 바뀌는 질문이 있으면 가장 큰 것부터 사용자에게 확인 (한 번에 한 질문)
9. 공통 `제안 규모와 진행 판단`에 따라 단일 실행안 또는 2~3안 비교. 필요한 미정 결정만 질문
10. 선택 근거와 남은 가정 기록 (`orchestrator_log_activity`)
11. **완료 기준 고정** — planning_dir에 젭마인 `checklist.md`가 있으면 그것이 완료 기준이다. 없으면 승인된 제안서의 완료 기준을 `AC-<작업단위 번호>-k` 형식으로 `<planning_dir>/checklist.md`에 고정하고 새 `checklist-status.md`만 모든 행 `missing`으로 만든다. 같은 실행의 기존 장부는 이어 쓴다 (형식: 젭마인 `references/acceptance-checklist-guide.md`)
12. **API 규약 고정** — 작업에 HTTP API가 있으면 planning_dir의 `api-spec.md`가 있으면 그것을, 없으면 젭마인 `references/api-spec-guide.md`의 `## Conventions`(목록 페이지네이션·크기 상한·정렬 허용 컬럼, 공통 에러 형식, 이름·날짜 형식)를 이 작업의 API 규약으로 삼는다. 목록 API가 있으면 완료 기준에 페이지네이션 동작(크기 상한, 허용 안 된 정렬은 400)을 AC로 넣는다. 설계 없이 구현하는 경로라도 목록을 한 번에 다 돌려주는 API를 만들지 않기 위해서다
13. **MCP 규약 고정** — 작업이 MCP 서버나 도구를 만들거나 바꾸면 planning_dir의 `mcp-spec.md`가 있으면 그것을, 없으면 젭마인 `references/mcp-spec-guide.md`의 `## Conventions`(노출 기본 꺼짐, 구성 대상 경유·DB 직접 접근 금지, 권한은 구성 대상 이하, annotations, 호출 한도·중복 방지, 에이전트 경유 기록, 모델용 에러 문구)를 이 작업의 MCP 규약으로 삼는다. 새로 여는 도구는 승인할 제안서에 도구 이름·구성 대상·위험 표시를 적는다 — 노출을 켜는 것은 사용자 확인 대상이기 때문이다. 프로젝트에 MCP 서버가 있는데 사람이 쓰는 기능을 새로 만들면 그 기능을 도구로 열지를 제안서에서 정하고, 열지 않으면 사유를 한 줄 적는다
14. **트립와이어 고정** — planning_dir의 `plan.md`에 `### 트립와이어`가 있으면 그것을 쓴다. 없으면 실행안에 `구현 중` 트립와이어 1~3개를 젭마인 `references/tripwire-guide.md` 형식으로 적고 activity log의 `## Tripwires` 표로 옮긴다(`orchestrator_log_activity`). 틀리면 실행안 전체가 헛수고가 되는 가정(AI 품질, 외부 API 지원, 성능 한계)이 있으면 그것을 확인하는 **위험 가정 태스크**를 따로 두고 그 결과를 지표로 삼는다. AI 작업자의 처리 경계·평가 AC는 같은 가이드의 `처리 경계와 평가 재현성`을 따른다

### Phase 2: 프로세스 도면 확보 (설계도)

> **PM은 설계도 없이 공사하지 않는다.**
> 이 도면이 Phase 3의 **공정 기준선**이 된다.

공통 진행 판단에서 `NOT APPLICABLE: unchanged flow`인 국소 수정은 도면을 생성하지 않습니다.

```
실행 범위 확정 (현재 요청·기존 승인 또는 필요한 추가 결정)
  ↓
PM: planning_dir에서 flow-diagrams/ 존재 여부 확인 (Read)
  ├─ ✅ 젭마인 도면 있음 → 도면 읽고 제안서와 정합성 확인
  │    ├─ 정합 → 그대로 사용
  │    └─ 불일치 → 보완 태스크 생성
  └─ ❌ 도면 없음 → 새로 생성하는 태스크 생성
       → orchestrator_create_task({
            id: "flow-diagram",
            prompt: "skills/flow-verifier/SKILL.md의 plan 모드를 참조.
                     승인된 제안서의 핵심 흐름을 Mermaid flowchart로 작성.
                     정상 경로 + 에러 경로 + 분기 조건 포함.
                     저장: {planning_dir}/flow-diagrams/{feature-name}.mmd",
            scope: ["{planning_dir}/flow-diagrams/"]
          })
  ↓
PM: Worker 생성 → 자동 수행
  ↓
PM: 생성/보완된 .mmd 파일 확인 (Read)
  → 노드가 제안서의 구현 사항과 1:1 매핑되는지 검토
  ↓
PM: 도면 확정 → activity log 기록
  → orchestrator_log_activity({
       type: "milestone",
       message: "프로세스 도면 확정: flow-diagrams/{name}.mmd | 노드 N개",
       tags: ["flow-diagram", "blueprint"]
     })
```

**Phase 2 체크리스트:**
1. `<planning_dir>/flow-diagrams/index.md` 존재 여부 확인 (Read)
2. **도면 있음**: 제안서와 비교하여 누락/불일치 노드 검토
3. **도면 없음**: 생성 태스크 생성 — `skills/flow-verifier/SKILL.md` + `skills/mermaid-diagrams/SKILL.md` 참조 지시
4. Worker 생성 → 완료 모니터링
5. 생성/보완된 `.mmd` 파일을 Read로 직접 확인
6. 제안서의 모든 주요 단계가 노드로 포함되었는지 검토
7. 분기(if/else)의 모든 경로가 있는지 확인
8. 도면 확정 → activity log milestone 기록

### Phase 3: 구현 (도면 기반)

```
PM: 구현 태스크 생성 (orchestrator_create_task × N)
  → 태스크 간 의존성(depends_on) 설정
  → 태스크별 파일 scope 명시 (충돌 방지)
  → ⭐ 태스크 prompt에 도면 경로 포함:
     "{planning_dir}/flow-diagrams/{name}.mmd를 읽고, 네 담당 노드에 해당하는 코드를 구현하라"
  ↓
PM: Worker 생성 (orchestrator_spawn_workers)
  → Worker들이 의존성 순서대로 자동 수행
  ↓
PM: 진행 모니터링 (orchestrator_get_progress)
  ↓
PM: 전체 완료 확인 → 자재검사 (코드리뷰)
  → orchestrator_create_task({
       id: "code-review",
       prompt: "skills/code-reviewer/SKILL.md를 참조하여 구현 결과물을 검수하라.
                기능/책임 단위 분리, 보안, 타입, SRP, DRY 체크.
                API가 있으면 목록 페이지네이션·크기 상한, N+1 쿼리, 필터·정렬 인덱스, 공통 에러 형식 확인.
                리뷰 결과를 보고서로 작성하라.",
       scope: ["{구현된 파일 경로}"]
     })
  ↓
PM: Worker 생성 → 리뷰 실행
  ├─ ✅ 통과 → Phase 4로 진행
  └─ ❌ 미통과 → 수정 태스크 생성 → 재리뷰 (최대 2회)
  ↓
PM: Phase 4 실행
```

**Phase 3 체크리스트:**

실패 분기는 명령·출력·실제 변경으로 원인을 먼저 판별한다. 구현 결함은 담당 Worker가 수정하고 환경 문제는
복구 또는 차단 조건을 기록한다. 문맥·작업 분할·도구 순서 변경이 필요하다는 근거가 있으면
`${orchestrator_root}/references/execution-adjustment.md`를 읽고 같은 재시도 상한 안에서 비교한다.
비교 문서가 없으면 `adjustment: not-run`으로 남긴다. 태스크 재생성·Worker 교체로 상한을 초기화하지 않는다.

0. **위험 가정 먼저** — 위험 가정 태스크가 있으면 그 태스크만 먼저 생성·완료시키고, 결과로 트립와이어를 판정한 뒤 나머지 태스크를 생성한다(Worker는 의존성이 풀린 태스크를 바로 가져가므로 판정 전에는 나머지를 만들지 않는다). 수정 임계점·중단 검토 조건이면 나머지를 만들지 않고 사용자에게 보고한다(제우스 호출이면 `[ZEUS-AUTO:taste]` 기록 후 계속. 판정 절차: 젭마인 `references/tripwire-guide.md`의 `## 구현 중 판정`)
1. 승인된 제안서 기반 태스크 분해
2. `orchestrator_create_task` — prompt에 제안서·도면·필요 참조의 **정확한 절대경로**, 목표·필수 제약, **담당 AC ID**, **API 규약**(API 작업만), **MCP 규약**(MCP 작업만), 검증 명령·반환 형식 포함, scope, depends_on 설정. 공유 파일을 읽을 수 있으면 원문을 반복하지 않고 접근 불가 때만 필요한 본문 전달
3. 태스크별 담당 다이어그램 노드 명시 (어떤 노드를 구현하는 태스크인지)
4. Worker는 계획 이탈 사유·대안·영향 파일을 완료 결과로 반환하고 공유 `implementation-notes.md`를 직접 수정하지 않음. PM만 반환 결과를 취합해 `Deviations`에 기록
5. Provider routing (`ai_provider`는 근거가 있을 때만 지정, 미지정 시 provider-agnostic)
6. `orchestrator_spawn_workers` — Worker 생성
7. `orchestrator_get_progress` — 반복 모니터링. [workpm.md](workpm.md)의 `후속 소비 계약 확인`을 PM이 수행한 뒤에만 의존 소비자 태스크를 생성한다. Worker가 completed로 바꾸면 자동 소비될 수 있으므로 검증 전에는 후속 태스크를 큐에 넣지 않으며, 누락 의존성을 지우지 않고 독립 작업만 계속
8. 전체 완료 → **자재검사** (코드리뷰 태스크 생성)
   - `skills/code-reviewer/SKILL.md` 참조 지시
   - API가 있으면 목록 페이지네이션·크기 상한·정렬 허용 컬럼, 반복문 안 쿼리(N+1) 없음, 목록 필터·정렬 컬럼 인덱스(마이그레이션 포함), 공통 에러 형식을 확인 (규약: 젭마인 `references/api-spec-guide.md`의 `## Conventions`)
   - MCP 도구가 있으면 구성 대상(엔드포인트·내부 명령) 경유와 DB·파일 직접 접근 없음, 호출한 사용자 권한 그대로 전달, annotations, 호출 한도·중복 방지, 쓰기 감사 기록, 모델용 에러 문구를 확인 (규약: 젭마인 `references/mcp-spec-guide.md`의 `## Conventions`)
   - 미통과 시 수정 태스크 생성 → 수정 후 재리뷰 (최대 2회)
9. 자재검사 통과 → **트립와이어 판정**(`구현 중` 지표 전부. 수정 임계점·중단 검토 조건이면 Phase 4로 가지 않고 사용자 보고. 초기 신호 이상은 plan.md `#### 발동 기록` 또는 activity log `## Tripwires`에 PM만 한 줄) → Phase 4 공정 점검으로 진행

### Phase 4: 공정 점검 (준공 검사)

Phase 2가 `NOT APPLICABLE: unchanged flow`이면 도면 검증 태스크를 만들지 않고 승인 범위·기존 AC·회귀 실행 증거로 마무리합니다. 그 밖의 작업은 아래 절차를 따릅니다.

> **공사가 설계도대로 진행되었는지 확인한다.**
> 다이어그램의 모든 노드/분기가 실제 코드에 구현되었는지 검증한다.

```
구현 완료
  ↓
PM: 플로우 검증 태스크 생성
  → orchestrator_create_task({
       id: "flow-verify",
       prompt: "skills/flow-verifier/SKILL.md의 verify 모드를 참조.
                docs/flow-diagrams/{name}.mmd와 실제 코드를 대조하여
                검증 리포트를 작성하라.",
       scope: ["docs/"]
     })
  ↓
PM: Worker 생성 → 자동 수행
  ↓
PM: 검증 결과 수집 (orchestrator_get_task_summary)
  ↓
PM: 판정
  ├─ ✅ FULL MATCH → 최종 보고로 진행
  ├─ ⚠️ PARTIAL MATCH → 누락 노드를 추가 구현 태스크로 생성
  │    → Worker 재투입 → 재검증
  └─ ❌ MISMATCH → 원인 분석 + 다이어그램 업데이트 또는 코드 수정
  ↓
PM: 최종 보고서 작성 (검증 결과 포함) → 사용자 전달
```

**Phase 4 체크리스트:**
1. 플로우 검증 태스크 생성 — `skills/flow-verifier/SKILL.md` verify 모드 참조 지시
2. Worker 생성 → 완료 모니터링
3. 검증 리포트 수신 → 판정 확인
4. PARTIAL MATCH인 경우 → 누락 노드를 추가 구현 태스크로 생성 → 재검증
5. FULL MATCH 달성 시 최종 보고
6. 최종 보고서에 **검증 결과 포함** (매칭률, 누락 항목, 완료 기준 M/N proved와 남은 AC ID, `checklist.md`에 `## 원문 추적`이 있으면 반영 아닌 원문 행(없는데 원문이 지정됐으면 `원문 추적 없음 — 원문 지정됨`), 트립와이어 판정 결과). proved가 아닌 행이 남으면 완료로 보고하지 않음
7. activity log에 최종 검증 결과 기록

---

## 시작 절차

재개에서는 [workpm.md](workpm.md)의 `실행 식별과 재개`를 먼저 적용하고 같은 실행에 연결된 MCP task/worker 상태를 대조합니다. 완료 태스크를 다시 만들거나 소유권 기준점·재시도 횟수를 초기화하지 않습니다.

1. **AI Provider 감지**
   ```
   orchestrator_detect_providers
   ```
   - 미설치 CLI에는 태스크 배정하지 않음

2. **플랜 파일 로드**
   $ARGUMENTS (경로가 주어진 경우)
   - 경로 없으면 원래 실행 기록의 계획부터 확인. 연결된 계획이 없을 때만 `orchestrator_get_latest_plan` 후보를 현재 요청과 대조하며, 단순히 최신이라는 이유로 다른 계획을 재개하지 않음
   - zephermine 산출물이 있으면 [산출물 활용](#zephermine-산출물-활용) 참조

3. **프로젝트 분석** — ⚠️ Worker 태스크로 위임
   - 리서치 태스크로 생성하여 Worker에게 분석 위임

4. **Phase 1 실행** → 리서치 & 제안
5. **진행 판단** → 공통 계약에 따라 허용된 범위는 계속하고 필요한 미정 결정만 질문
6. **Phase 2 실행** → 프로세스 도면 확보 (설계도)
7. **Phase 3 실행** → 구현 (도면 기반)
8. **Phase 4 실행** → 공정 점검 (준공 검사)
9. **최종 보고** → 사용자에게 결과 전달 (검증 결과 포함)

---

## 태스크 설계 원칙

MCP 모드에서는 **태스크 설계가 가장 중요**합니다.
Worker와 실시간 대화가 불가능하므로, prompt가 완벽해야 합니다.

### prompt 필수 항목

| 항목 | 누락 시 영향 |
|------|-------------|
| 목표 (한 문장) | Worker가 방향 잡지 못함 |
| 구현 사항 (동작 목록) | 과소/과잉 구현 |
| 입력/출력 | 인터페이스 불일치 |
| 성공 기준 | 완료 판단 불가 |
| 범위 밖 | 불필요한 작업 |
| API 규약 (API 작업만) | 페이지네이션 없는 목록, 반복문 안 쿼리(N+1), 제각각인 에러 형식 |
| MCP 규약 (MCP 작업만) | 검토 없이 열린 도구, DB를 직접 다루는 도구, 한도 없는 발송 도구 |

### 태스크 생성 예시

```
orchestrator_create_task({
  id: "auth-api",
  prompt: "## 목표\nJWT 인증 API 구현\n\n## 구현 사항\n- POST /api/auth/login\n- POST /api/auth/refresh\n- 미들웨어: verifyToken\n\n## 성공 기준\n- 로그인 성공 시 accessToken+refreshToken 반환\n- 만료된 토큰으로 요청 시 401\n\n## 범위 밖\n- 소셜 로그인, 비밀번호 찾기",
  scope: ["src/auth/", "src/middleware/auth.ts"],
  depends_on: ["db-schema"],
  priority: 2
})
```

### 모호성 제거 체크

- **YAGNI**: 이 태스크가 정말 필요한가?
- **KISS**: 더 단순한 방법은 없는가?
- 입력/출력이 명확한가?
- 성공 기준(검증 방법)이 있는가?

---

## Activity Log 활용

실행 ID·계획 절대경로·원래 소유권 기준점·진행 상태·소진 예산은 [workpm.md](workpm.md)의 `실행 식별과 재개` 계약을 따릅니다. MCP 로그와 task ID도 같은 실행에 연결하고 다른 계획의 태스크를 섞지 않습니다.

### Decision 로깅

```
orchestrator_log_activity({
  type: "decision",
  message: "[제목] 결정내용 | 대안: X(거부-사유) | 확신도: 높음/중간/낮음",
  task_id: "관련-태스크",
  tags: ["keyword1", "keyword2"]
})
```

### Milestone 로깅

```
orchestrator_log_activity({
  type: "milestone",
  message: "Phase 1 완료. 제안서 3개 작성, 사용자 승인: 제안 B",
  tags: ["phase-1", "approval"]
})
```

### 컨텍스트 복구

기억이 압축되거나 새 세션에서 이어받을 때 먼저 실행 식별을 확인한 뒤, 아래 결과를 실제 파일·기존 AC 증거와 대조합니다. 진행 중 태스크는 재연결하고 수정 중이면 남은 라운드부터 이어갑니다:
```
orchestrator_get_activity_log({ type: "decision" })
orchestrator_get_progress()
orchestrator_get_task_summary({ task_id: "xxx" })
```

---

## Provider 배정 가이드

Provider는 vendor별 고정 강점으로 배정하지 않습니다. 현재 모델·설정, 사용자 요구, 조직 정책, provider별 재현 필요성, 실제 프로젝트 평가 결과가 있을 때만 고정합니다.

| 상황 | 동작 |
|------|------|
| 별도 근거 없음 | `ai_provider` 생략 |
| 사용자/조직이 특정 CLI 요구 | 감지된 해당 provider 명시 |
| provider별 재현·호환성 검증 | 재현 대상 provider 명시 |
| 요청 provider 미설치 | 생성 실패를 보고하고 임의 대체 금지 |

> `ai_provider` 미지정 태스크는 provider-agnostic이며 어떤 Worker든 claim할 수 있습니다.
> `orchestrator_spawn_workers`의 `providers`를 생략하면 실제 설치가 감지된 첫 provider를 결정적으로 사용하고, 지원 provider가 하나도 없으면 명확히 실패합니다.

---

## Worker 관리

### Worker 생성

```
orchestrator_spawn_workers({ count: 2 })
```

멀티 AI 지정:
```
orchestrator_spawn_workers({ count: 3, providers: ["claude", "codex", "antigravity"] })
```

### 비용 주의

- Worker 수는 **2~3개**로 제한
- 외부 CLI 태스크는 전체의 **30% 이하**

### 모니터링 루프

Worker 생성 후 진행 상황 확인:
```
1. orchestrator_check_worker_logs()  // Worker가 실제로 시작됐는지 확인
   ├─ status: "error" → 로그 확인 후 재시도 또는 사용자에게 보고
   ├─ status: "running" → 정상, 진행 모니터링으로
   └─ status: "spawned" (오래 지속) → CLI 시작 실패 가능성

2. while (미완료_태스크_존재) {
     orchestrator_get_progress()
     // 실패 태스크 → Phase 3의 원인 분류·실행 방식 비교 분기로 처리
     // 재생성해도 같은 실패의 예산은 유지. 필수 미해결 태스크는 스킵해 완료로 처리하지 않음
     // 전체 완료 → 다음 Phase로
     wait(30초)
   }
```

### Worker 문제 진단

Worker가 시작되지 않으면:
```
orchestrator_check_worker_logs()
→ 에러 로그 확인 (.orchestrator/logs/)
→ 흔한 원인:
   - CLI(claude/codex/agy) 명령을 찾을 수 없음
   - 프로젝트 경로가 잘못됨
   - PowerShell 실행 정책 차단
→ 해결: 사용자에게 별도 터미널에서 현재 선택한 permission mode로 수동 Worker 실행 안내
   cd <project-root>
   $env:ORCHESTRATOR_AI_PROVIDER = "claude"
   claude -p "pmworker" --permission-mode auto
```

---

## Zephermine 산출물 활용

| zephermine 파일 | PM 활용법 |
|-------------|-----------|
| `plan.md` | 전체 작업 분해의 기준 (필수 읽기) |
| `flow-diagrams/index.md` | **공정 도면 인덱스 — Phase 2/4의 기준선** |
| `flow-diagrams/*.mmd` | **프로세스별 공정 도면 — 노드별 태스크 배분 근거** |
| `sections/index.md` | 섹션 간 의존성 → `depends_on` 설정 |
| `sections/section-NN-*.md` | 각 섹션을 독립 태스크로 생성 |
| `spec.md` | 요구사항 확인 필요 시 참조 |
| `api-spec.md` | API 계약서 참조 |
| `mcp-spec.md` | MCP 계약서 참조 (도구·구성 대상·규약) |
| `checklist.md` | **완료 기준 계약 — 태스크 prompt에 해당 AC ID 포함, 구현 중 수정 금지** |
| `checklist-status.md` | 이행 장부 — PM만 증거와 함께 갱신 (형식: 젭마인 `references/acceptance-checklist-guide.md`) |
| `db-schema.md` | DB 스키마 참조 |

### 공정 도면 활용 흐름

```
zephermine이 그린 도면 (flow-diagrams/*.mmd)
  ↓
Phase 2: PM이 도면 확인
  ├─ 도면이 있으면 → 그대로 사용 (추가/수정 여부만 판단)
  └─ 도면이 없으면 → Worker 태스크로 새로 생성
  ↓
Phase 3: 태스크 prompt에 담당 도면 노드 명시
  → "flow-diagrams/user-auth.mmd의 FindUser~CheckPwd 노드를 구현하라"
  ↓
Phase 4: 도면 vs 실제 코드 대조 (공정 점검)
```

---

## 다음 단계 안내

모든 태스크 완료 시:

```
✅ 오케스트레이터 구현 완료!

📊 결과: {완료}/{전체}

👉 다음 단계 (선택):
  /argos          → 감리 (설계 대비 구현 검증, Phase 0~6)
  /aphrodite      → 디자인 정교화 (design-system.md가 있는 UI 프로젝트)
  /minos     → Playwright 자동 테스트
  /review         → 코드 리뷰
  /commit         → 변경사항 커밋
```
