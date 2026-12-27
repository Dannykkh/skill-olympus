---
name: agent-team-codex
description: Codex CLI의 내장 default, explorer, worker를 조합해 병렬 구현을 수행한다. zephermine 섹션 모드와 자유 모드를 지원하며 /agent-team, /poseidon, /agent-team-codex로 실행한다. 다이달로스·workpm으로 부른 요청도 여기서 처리한다.
---

# Agent Team Codex

Codex CLI의 stable multi-agent 기능을 사용해 작업을 병렬 분배하는 운영 스킬입니다.
Codex의 `default/explorer/worker` 역할을 기준으로 실행하며 특정 모델을 강제하지 않습니다.

정상 위임 경로에서 메인은 업무 분장·의존성 조율·사용자 소통·검증과 통합을 맡고, 구현과
관련 테스트는 worker가 수행합니다. 작업이 하나면 한 worker에게 배정하고, 관련 후속 작업은
같은 worker가 이어받습니다. 메인 직접 구현은 명시된 순차 폴백에서만 수행합니다.

**Zeus가 호출한 경우에만** 인계받은 계획과 실행 ID로 Pre-Step부터 진행하고 하위 절차의 사용자
질문·수동 확인 요청에는 Zeus의 자동 결정 규칙을 적용합니다. 승인을 추정하거나 필수 검사를
임의로 건너뛰지 않습니다. 미해결 작업은 `BLOCKED`, 미실행 검사는 `NOT RUN`으로 activity log에
근거·재개 조건과 함께 기록하고 독립 작업을 계속합니다. 단독 호출은 기존 확인 절차를 따릅니다.

## Prerequisites

1. 현재 Codex에서 subagent 도구가 노출되는지 확인합니다. 현행 Codex는 `[agents].enabled` 기본값이 `true`입니다.
2. 사용자가 명시적으로 비활성화한 경우 그 선택을 존중하고 메인 컨텍스트에서 Wave를 순차 실행합니다.
3. 동시성 상한을 사용자가 조정하려는 경우에만 현재 설정명을 사용합니다:

```toml
[agents]
max_concurrent_threads_per_session = 6
```

사용자 정의 `.toml` agent는 필요하지 않습니다. 고유한 sandbox·MCP·모델 계약이 입증된 경우에만 별도 opt-in으로 추가합니다.

## Source-only internal module resolution (mandatory)

`code-reviewer`와 자유 모드의 조건부 `flow-verifier`·`domain-dictionary`는 이 하네스가 내부 정책으로 읽는
source-only 모듈입니다. 등록된 스킬이나 slash command로 호출하지 않습니다.

각 선택된 모듈을 다음 순서로 해석하고 처음 확인된 exact `SKILL.md` 파일 하나를 읽습니다.

1. 현재 프로젝트의 `skills/{name}/SKILL.md`가 실제로 있으면 그 exact 파일.
2. 없으면 Codex active root의 `~/.codex/skills/{name}/SKILL.md` exact 파일
   (명시 opt-in 설치 지원).
3. 둘 다 없으면 Codex 전역 `~/.codex/SKILLS-CATALOG.md`에서 정확한 모듈명 행을 찾습니다.
   행이 하나일 때만 `읽을 경로`에 적힌 절대 `SKILL.md`를 그대로 읽고, 누락·중복 행은
   fail-closed입니다. 기본 경로가 보통 `.olympus/source-skills` 아래여도 직접 조합하거나
   추측하지 않습니다.
4. `module_root`는 읽은 `SKILL.md`의 부모입니다. 모듈의 `references/`와
   `scripts/`는 모두 이 루트에서 해석합니다.
5. `code_reviewer_root`는 기본적으로 Step 6 코드 리뷰 분기에서 해석합니다. 다음 작업은 자유 모드도
   배정 전에 해석하고 해당 참조의 경로와 적용할 완료 기준·검증 방법을 작업자에게 전달합니다.
   - API·인증/권한·DB 접근·파일 업로드/제공 변경은 `references/security-audit.md`의
     `API 직접 호출·서버 검증 계약`에서 관련 ID를 골라 구현과 회귀 테스트 증거를 받습니다.
   - 보안 개발이나 런타임·의존성·인증 공급자·배포 환경 변경은 `references/security-maintenance.md`를
     읽고 Lead가 공식 권고를 확인합니다. 관련 조치와 검증 방법을 담당 작업자의 AC에 연결합니다.
   - 신뢰성 계약이 필요한 작업은 `references/reliability-contract.md`를 선행 로드합니다.

   선행 참조 누락은 `NOT RUN`으로 기록하며, 전체 코드 리뷰와 그 폴백은 기존 Step 6에서 수행합니다.
6. `flow-verifier`와 `domain-dictionary`는 자유 모드에서 젭마인 `references/direct-build-guide.md`가 요구할 때만
   해석합니다. 읽지 못하면 그 문서의 대체 절차를 수행하고 `NOT RUN`을 기록합니다.

이 exact 파일 읽기는 내부 모듈 로드입니다. 런타임 Skill 목록/레지스트리를 근거로 호출하거나
모듈 이름을 slash command로 실행하지 않습니다.

code-reviewer를 읽지 못해도 원래 worktree·index 기준점과 기존 untracked 제외를 유지합니다.
`codex review`가 같은 범위를 표현하면 1회 실행하고 explorer의 bounded 품질·보안·타입 검토를
보강합니다. 표현할 수 없거나 엔진이 없으면 `native review: NOT RUN`으로 남기고 같은 patch·파일
범위만 explorer가 검토합니다(위임 불가면 메인 순차 검토). 모든 모듈 누락 경로는
`policy module: NOT RUN (bounded fallback)`, gate `DEGRADED`이며 모듈 PASS를 주장하지 않습니다.
어느 누락도 PASS로 처리하지 않습니다.

실행 방식 변경 가설이 있으면 젭마인 `references/execution-adjustment.md`를 읽습니다. 읽지 못하면
`adjustment: not-run (reference unavailable)`을 남기고 기존 구현 수정·검증을 수행합니다.

## Modes

### 1) 섹션 모드

- 입력에 `docs/plan/*/sections/index.md` 또는 zephermine 산출물이 있는 경우 (archive/ 경로 제외)
- 섹션 의존성을 Wave로 분리해 병렬 실행

### 2) 자유 모드

- 일반 작업 요청(예: "auth 리팩토링 + 테스트")
- 다이달로스·workpm으로 부른 요청도 산출물이 없으면 이 모드로 시작
- 젭마인 `references/direct-build-guide.md`로 조사·제안·공정 기준선을 정한 뒤 태스크를 분해해 병렬 실행

기본 경로는 Codex native agent이며, agent가 없으면 메인 컨텍스트 순차 실행입니다. 같은 파일을 여러 작업이
고쳐야 하면 한 worker에게 묶거나 순차 배정합니다.

## Workflow

### Pre-Step: 실행 식별과 네이티브 재개

기존 `conversations/{YYYY-MM-DD}-team-poseidon.md`의 실행별 절에 실행 ID, 프로젝트 루트,
계획·sections/index.md·activity log의 절대경로(자유 모드는 목표·입력 경로), 원래 소유권
기준점·기존 untracked 목록, task/worker·담당 파일·Wave 상태·다음 행동을 연결합니다.
AC 증거는 기존 `checklist-status.md`에 두고, 실패별 소진한 재시도·남은 상한과 직전 수정·재검토 상태는 activity log에 남깁니다.

재개 시 계획·실행 ID를 먼저 대조합니다. 다른 계획이나 단순 최신 로그를 재사용하지 않으며,
같은 실행은 날짜가 바뀌어도 원래 로그·기준점·재시도 예산을 유지합니다. 현재 agent/task 상태와
실제 파일·검증 증거와 장부의 추가 검사를 대조해 완료 작업은 재배정하지 않고 진행 중 작업을 이어갑니다.
재검증이 필요한 `proved`만 `weak`로 내려 남은 검사를 작업 지시에 포함합니다. 네이티브 상태 조회가 안 되면
부분 변경·로그부터 확인해 같은 파일에 중복 작업을 배정하지 않습니다. 원래 기준점을 복구하지
못하면 소유권 검증은 `NOT RUN`이며, 재기준점으로 이전 변경을 숨기지 않습니다.

### Step 0: 산출물 검토 (PM 게이트)

> Claude 버전 agent-team의 Step 0과 동일한 역할. 설계 없이 구현을 시작하지 않는다.

**섹션 모드에서 필수 확인:**
1. `plan.md` — 전체 구현 방향 파악
2. `sections/index.md` — 의존성 그래프 → Wave 분리 기준
3. `flow-diagrams/` — 공정 도면 존재 여부 (있으면 각 worker에게 담당 노드 배분)
4. 보조 문서 매핑:
   - `api-spec.md` → API 관련 worker에게 전달
   - `mcp-spec.md` → MCP 서버·도구 관련 worker에게 전달
   - `db-schema.md` → DB 관련 worker에게 전달
   - `design-system.md` → 프론트엔드 worker에게 전달
   - 루트 `PRODUCT.md`·`DESIGN.md`, 최신 Experience Contract·Layout Blueprint → UI/프론트엔드
     worker에게 전체 원본 경로와 담당 페이지 전달. `Public Site Delivery`가 있으면 관련 AC/QA와
     카피·CTA 결과·검색/개인정보·출시 인계도 포함하며 별도 화면 사본이나 중첩 PM을 만들지 않음
5. 완료 기준 계약 — 젭마인 `references/acceptance-checklist-guide.md`의 `시작·재개·완료 전 대조`에 따라 섹션 AC·`checklist.md`·`checklist-status.md` 확인
6. 트립와이어 — `plan.md` `### 트립와이어`의 `구간`이 `구현 중`인 지표와 `위험 가정:` 확인 섹션을 Step 4 Wave 경계 판정 대상으로 등록. 없으면 `Tripwire: NOT APPLICABLE — plan.md에 없음`을 activity log에 남김

**자유 모드에서는 위 확인 대신** 젭마인 `references/direct-build-guide.md`를 읽고 조사·제안·공정 기준선을 정합니다.
국소 수정이면 그 문서의 `규모와 진행 판단`에 따라 줄입니다. planning_dir에 `api-spec.md`·`mcp-spec.md`만 있어도 그
명세를 규약으로 씁니다. 문서를 읽지 못하면 `direct-build-guide: NOT RUN`을 남기고 관련 코드를 탐색한 뒤 Step 1을 수행합니다.

### Step 1: 작업 분해

섹션·자유 모드와 순차 실행 모두 젭마인 `references/test-scenario-guide.md`의 **기능별 검증**과 **구현 중 테스트 계획 갱신**을 적용합니다.
업무 수치·목록·기간 조회가 있으면 같은 가이드의 **표시 수치와 조회 범위**에서 해당하는 기대값과 조회 검사를 `feature_checks`에 넣습니다.
AC별 검증 방법과 영향 회귀를 작업 지시에 포함하고, 구현과 함께 수정할 테스트 파일도 소유권에 넣습니다.
공유 테스트 파일은 한 worker에게 맡기고 선행 변경과 연결합니다.

1. 목표를 함께 판단·검증할 책임 단위로 묶고, 독립적으로 완료할 수 있는 경계에서만 분할. 최소 태스크 수나 파일 수에 맞추지 않음
2. 태스크별 담당 파일 범위를 고정
3. 의존성 있는 태스크는 후행 Wave로 배치. 관련 태스크는 같은 worker가 이어받되 태스크별 AC·소유권·Wave 검증은 유지하고, 동시성은 병렬 이득·가용 슬롯·기존 예산으로 결정
   - 의존성 대상이 없거나 계약이 미확정이면 해당 소비자와 후속 작업을 `BLOCKED: unresolved dependency`로 남깁니다. 의존성을 무시하지 않고, 영향 없는 독립 작업은 계속합니다.
4. 자유 모드는 젭마인 `references/acceptance-checklist-guide.md`에 따라 실행 계획의 태스크 AC와 activity log의 `## Acceptance`를 대조한다. `구현 중` 트립와이어 1~2개(틀리면 작업 전체가 헛수고가 되는 가정이 있으면 그 확인을 Wave 1 태스크로 두고 결과를 지표로)를 정하고, 장부는 activity log의 `## Tripwires` 표로 둔다 (형식: 젭마인 `references/tripwire-guide.md`)

상세 규칙: `references/role-mapping.md`

### Step 2: 역할 매칭

- `explorer`: 분석, 리스크 점검, 편집 금지
- `worker`: 구현/수정/테스트
- `default`: 조율, 병합 판단, 최종 보고

### Step 3: 에이전트 스폰

Codex 프롬프트에서 자연어로 spawn 지시를 보냅니다.
템플릿은 `references/prompt-templates.md`를 사용합니다.

새 실행의 첫 스폰 전 한 번: 소유권 기준점을 기록합니다. 재개에서는 원래 값을 유지합니다. `git stash create` 출력 SHA(빈 출력이면 `git rev-parse HEAD`)와
`git ls-files --others --exclude-standard -z`의 기존 untracked 목록을 Lead가 activity log의 `## Ownership baseline`에 적습니다. index 기준점도 별도로 기록합니다(stash 객체의 두 번째 부모, 깨끗한 시작이면 시작 HEAD). 수정할 기존 untracked의 시작 내용/해시도 보존합니다.
작업 중에는 커밋하지 않으므로 Step 7의 충돌 확인은 커밋 이력이 아니라 이 기준점과 비교합니다.
`git stash create`는 작업 트리를 바꾸지 않고, 작업 전부터 있던 미커밋 수정을 기준점에 포함합니다.

핵심 규칙:

- 각 worker는 파일 소유권 범위를 벗어나지 않음
- 공유 파일을 읽을 수 있으면 섹션·참조의 정확한 절대경로와 목표·AC ID·필수 제약·소유권·선행 계약·검증 반환 형식을 전달. 접근 불가 때만 필요한 원문을 포함하며 누락 입력은 Lead에게 반환
- explorer는 코드 수정 금지
- 충돌 가능성이 있으면 즉시 `default`가 재분배
- 각 worker는 담당 AC ID 목록을 받고, 변경 파일·테스트·계획 이탈·남은 위험과 AC별 `ID | 증거 | 상태 제안`을 반환하고, Lead만 `conversations/{YYYY-MM-DD}-team-poseidon.md`와 공유 `implementation-notes.md`를 기록

### Step 4: 모니터링

1. 진행 중 실패 태스크를 우선 확인합니다. 기능 완료 보고마다 실제 변경의 새 분기·예외를 갱신한 테스트 계획과 대조합니다. 젭마인 완료 기준 계약의 **구현 중 추가된 검사**에 따라 관련 검사·영향 회귀 증거를 확인하고, 누락·반증은 아래 원인 확인과 수정 절차로 돌립니다.
2. 실패 명령·출력·부분 변경으로 원인을 확인. 구현 결함은 바로 수정하고, 실행 방식 변경이 필요하면 `references/role-mapping.md`의 실패 처리에 따라 비교
3. 동일 실패의 재시도 상한에 닿으면 미완료와 차단 근거를 보고. 실패 횟수만으로 아키텍처 문제라 단정하거나 작업자 교체로 횟수를 초기화하지 않음
4. **후속 Wave 소비 경계 확인** — 다음 작업이 소비할 선행 파일·export·스키마·설정과 관련 AC를 고르고, Step 7의 소유권·AC 증거·경계면 대조를 그 범위에 적용합니다. 실제 producer와 consumer의 기대 계약을 함께 읽고(consumer 미구현이면 섹션/API 계약), 담당 worker의 관련 검증 명령·결과가 현재 산출물을 다루는지 확인합니다. 유효한 증거는 재사용하고 변경·실패·미해결 의심 때만 해당 검사를 실행합니다. 누락·불일치·증거 부족은 소비자와 후속 작업만 보류하고 선행 담당자가 남은 예산에서 수정하며 독립 작업은 계속합니다. 결과는 기존 activity log·AC 장부에 기록하고 미실행을 PASS로 올리지 않습니다. 소비 경계가 없으면 `NOT APPLICABLE`; 전체 리뷰·전체 스위트는 Step 6~7에서 수행합니다.
5. **Wave 경계 트립와이어 판정** — Wave의 worker가 모두 반환하면 다음 Wave를 spawn하기 전에 Step 0(자유 모드: Step 1)에서 등록한 `구현 중` 지표를 판정한다. 계속 → 의존성이 해소된 다음 작업, 초기 신호 → 진행하며 원인 조사·worker 반환마다 확인, 수정 임계점·중단 검토 조건 → 다음 Wave를 spawn하지 않고 사용자 보고(제우스 호출이면 `[ZEUS-AUTO:taste]` 기록 후 계속). 단계를 낮추거나 판정자 대신 진행을 결정하지 않는다. `출시 후`만인 지표는 판정하지 않고, 데이터가 모자라면 `데이터 없음`으로 남긴다. 초기 신호 이상·데이터 없음은 plan.md `#### 발동 기록`(자유 모드: activity log `## Tripwires`)에 Lead만 한 줄 — 그 절 밖은 판정자가 확정한 재보정 값 반영만 예외. 절차 정본: 젭마인 `references/tripwire-guide.md`의 `## 구현 중 판정`
6. Wave 전환·재시도·압축 전 activity log의 상태·증거 위치·소진 예산·다음 행동을 갱신. 압축 후에는 Pre-Step으로 네이티브 작업을 이어가며 완료 작업과 예산을 초기화하지 않음

### Step 5: Activity Log Summary

통합 전 활동 로그 요약:

1. Lead가 기록한 `conversations/{YYYY-MM-DD}-team-poseidon.md` 읽기
2. 에이전트별 활동 통계: 완료 보고 수, 에러 수, 파일 수
3. 요약을 최종 보고에 포함

### Step 6: 코드 리뷰 게이트

구현 완료 후, 통합 전 품질 검증:

1. Step 6 진입 후 전역 카탈로그의 `code-reviewer` 행을 해석하고
   `${code_reviewer_root}/SKILL.md`의 Codex native 경로와 포세이돈 정책 레이어를 읽습니다.
   등록 스킬로 호출하지 않습니다. 보안 감사 reference가 필요한 범위만
   `${code_reviewer_root}/references/security-audit.md`를 추가로 읽습니다.
2. 원래 worktree·index 기준점과 기존 untracked 제외를 `review_scope: task`로 전달합니다.
   네이티브 옵션이 같은 범위를 표현하면 실행하고, 그렇지 않으면 모듈의 같은 범위 풀 경로를 사용합니다. 필요한
   보강 검토를 **explorer 에이전트**에게 위임합니다:
   - 각 worker가 생성한 파일의 품질, 보안, 타입 안전성 확인
   - Acceptance Criteria 대조 (Step 0의 마스터 체크리스트, 자유 모드는 Step 1의 태스크 AC)
   - flow-diagrams 노드 매핑 (있는 경우) — 담당 노드가 구현되었는지
3. source module 미가용 시 위 resolver의 동일 범위 bounded fallback으로 위 세 항목을 검토하고
   `policy module: NOT RUN`, `review gate: DEGRADED`를 보고합니다.
4. 미통과 항목 → Step 4의 원인 판별을 거쳐 수정·재검증 (최대 2회; 실행 방식 비교도 같은 상한에 포함)
5. 2회 후에도 미통과 → 사용자 보고

### Step 7: 통합 게이트 (완료 권한 — 필수)

> **I-1**: 병렬 구현 후 "함수가 존재하는가"를 Grep/Read로 확인하는 코드-존재 검증은 자기 판단이며,
> 컴파일/통합되지 않는 코드도 통과시킬 수 있다. 빌드/타입체크는 선택이 아니다.

1. 파일 충돌 여부 확인 — 변경 파일 = `git diff --name-only -z {worktree 기준점 SHA}` ∪ `git diff --cached --name-only -z {index 기준점 SHA}` ∪ (`git ls-files --others --exclude-standard -z` − 기준점의 기존 untracked). NUL 구분으로 경로를 해석하고 두 patch의 버전을 구분합니다. 원래 index 기준점은 stash 객체의 두 번째 부모로 복구할 수 있지만 근거가 없으면 `UNVERIFIED`; 기존 untracked 수정도 보존한 이전 내용과 비교할 수 없으면 `UNVERIFIED`입니다. 각 파일을 담당 worker 소유와 worker가 반환한 변경 파일에 대조해, 같은 Wave의 둘 이상이 소유하면 `CONFLICT`(다른 Wave가 순차로 고친 공유 파일은 `SHARED` — 각자 맡은 부분만 바꿨는지 diff 확인), Lead 기록(activity log·`checklist-status.md`·`implementation-notes.md`)은 제외하고, 소유자가 없으면 `UNOWNED`(두 patch 모두 조립 지점의 등록 줄 추가뿐인 경우 제외), 아무도 보고하지 않았으면 `UNREPORTED`로 표시합니다. 근거 없는 이번 작업 변경만 복구하고, 필요한 변경은 소유에 추가해 activity log에 기록합니다
2. **사전 점검(PRE-CHECK, 완료 권한 아님):** 코드-존재 / Acceptance Criteria grep 대조 — 빠뜨린 작업 식별용일 뿐, 이것만으로 완료 선언 금지. AC는 proved/weak/missing/contradicted로 채점(028 완료 계약)해 Lead가 `checklist-status.md`(자유 모드는 activity log의 `## Acceptance`)에 증거와 함께 기록 — 코드는 있으나 동작 증거가 약하면 `weak`로 분리(존재=완료 둔갑 방지). 또한 **경계면 정합성 교차 비교**(웹앱: API 응답 shape↔훅 타입·경로↔href·엔드포인트↔훅 1:1 / 비웹: 해당 경계 / 없으면 skip) — 빌드 통과가 숨기는 런타임 mismatch를 게이트 전에 정적으로 거른다(양쪽 동시 읽기)
3. **통합 게이트 확인** — 젭마인 `references/acceptance-checklist-guide.md`의 `시작·재개·완료 전 대조`에서 정한 재사용 조건을 만족하지 않으면 병합 결과에 대해 다음을 실행한다.
   1. 빌드 / 타입체크
   2. 전체 테스트 스위트 1회 실행 (병합된 결과 대상)
   3. (가능하면) 통합/E2E 1회 실행
4. 게이트 결과에 따라:
   - 게이트 뒤 정본·장부와 증거를 재대조한다. 통합 게이트 통과 및 유효 AC 전부 `proved`일 때만 완료 선언 가능. 아니면 "M/N proved, 남은 ID"로 보고. `checklist.md`에 `## 원문 추적`이 있으면 어느 경우든 반영 아닌 원문 행(부분 반영·제외·미결 ID)을 같은 보고에 적음. 없는데 `research-decision.md`에 원문이 지정돼 있으면 `원문 추적 없음 — 원문 지정됨`
   - 실패 → Step 4의 원인 판별과 기존 재시도 상한 안에서 수정 후 게이트 재실행
   - **빌드/테스트 도구가 없으면** 그 사실을 명시하고 사용자에게 수동 확인을 요청 (자동 PASS 금지)
5. 남은 리스크/미해결 항목 정리

> **Guard:** 게이트 미통과 상태로 완료 선언 금지; 빌드/테스트 도구가 없으면 명시하고 수동 확인 요청(자동 PASS 금지).

## Output Format

최종 보고는 아래 포맷을 따릅니다:

```text
Codex Agent Team 실행 결과
- 보안 판단 — {해당 시 필수 조건별 미해결 ID·상태·조치 또는 검증 근거}
- 완료 태스크: N개
- 실패 태스크: N개
- 마스터 체크리스트: M/N 통과 (XX%)
- 주요 변경 파일: ...
- 테스트 결과: 통과 N / 실패 N
- 내부 모듈: code-reviewer {LOADED|NOT RUN}
- 잔여 리스크: ...

👉 다음 단계 (선택):
  /argos               → 감리 (설계 대비 구현 검증, Phase 0~6)
  /aphrodite           → 디자인 정교화 (design-system.md가 있는 UI 프로젝트)
  /minos          → Playwright 자동 테스트 + Healer 루프
  /review              → 코드 리뷰
  /commit              → 변경사항 커밋
```

## Troubleshooting

### subagent 도구가 보이지 않음

- `codex features list`와 현재 `[agents].enabled` 설정을 확인합니다.
- 현행 버전인데 도구가 없으면 Codex를 갱신하고 세션을 다시 시작합니다.
- 사용자가 agents를 껐거나 갱신할 수 없으면 메인 컨텍스트 순차 실행으로 계속합니다.

### 에이전트 충돌(같은 파일 동시 수정)

- 파일 소유권을 다시 나눠 재스폰
- 공통 모듈은 별도 single-owner 태스크로 분리

### 스레드 과다로 품질 저하

- `max_concurrent_threads_per_session`을 줄여 재실행 (예: 6 → 4)
- explorer를 1개로 고정하고 worker 수만 조절

## References

- 역할/소유권 규칙: `references/role-mapping.md`
- 스폰 프롬프트 템플릿: `references/prompt-templates.md`
