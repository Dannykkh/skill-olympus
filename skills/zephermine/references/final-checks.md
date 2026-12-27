# 섹션 작성·검증과 최종 인계

각 단계에서 아래 해당 절을 읽고 단계명·번호는 [SKILL.md](../SKILL.md)의 순서를 따릅니다. 내부 모듈 경로·실패 처리·작업자 분업은 같은 파일의 공통 규칙을 적용합니다.

## Phase 6: Validation

섹션 파일 작성, 운영/QA 시나리오, 후속 스킬 발견, 최종 보고 단계.

### 20. Write Section Files — Parallel Artifact Writers

See [section-splitting.md](section-splitting.md)

1. Parse `sections/index.md`의 SECTION_MANIFEST
2. 의존성 레이어별로 섹션을 묶고, 한 번에 최대 3개 `artifact-writer` 작업만 병렬 실행. 각 writer는 할당된 섹션 파일 하나만 쓰기
3. `Overloaded`/timeout이 나면 실패한 섹션만 단일 writer 작업으로 재시도
4. 각 섹션 파일은 **완전 자립형** (Background, Requirements, Dependencies, **Module Contract**, Reference Libraries, Implementation, Test Scenarios, Implementation Strategy, Quality Gate, Risk & Rollback, Acceptance Criteria, Files 포함)
5. `Module Contract`는 Provides / Consumes / Owns / Composition Point를 채웁니다. Provides가 비면 모듈이 아니라 다른 섹션의 내부 작업이므로 합치고, Owns가 다른 섹션과 겹치면 공유 기반 섹션으로 올립니다
6. `spec.md`에 `## 원문 대조`가 있으면 섹션이 맡은 `SRC` 행을 Requirements에 원문 위치·문장과 함께 옮기고, 그 행을 확인하는 AC의 근거에 `SRC` ID를 적습니다. `미결` 행은 Requirements 머리에 권장안과 함께 표시해 구현자가 착수 전에 봅니다(`부분 반영` 행의 남은 `미결`·`검증 누락`도 같습니다)

Wait for each batch to complete before launching the next batch.

### 21. Generate Operation Scenarios — Artifact Writer

See [operation-qa-guide.md](operation-qa-guide.md)

**출력:** `<planning_dir>/operation-scenarios.md` (역할 정의 + **RBAC 매트릭스**(역할 x 리소스 x CRUD) + **거부 동작 표** + 메뉴별 시나리오 + E2E 시나리오 + 화면 흐름도)
역할이 1개뿐이거나 인증이 없으면 매트릭스와 거부 동작을 `NOT APPLICABLE: single role`로 기록합니다.
이 파일만 쓰는 `artifact-writer`로 실행하고, 위임 불가 시 메인 컨텍스트에서 순차 작성합니다.

### 22. Generate QA Scenarios Document — Artifact Writer

See [operation-qa-guide.md](operation-qa-guide.md)

**운영 시나리오를 기반으로** QA 테스트 케이스 생성 → `<planning_dir>/qa-scenarios.md`
(메뉴별 테스트 + E2E + 통합 테스트 + Summary)
이 파일만 쓰는 `artifact-writer`로 실행하고, 위임 불가 시 메인 컨텍스트에서 순차 작성합니다.

### 22A. Consolidate Acceptance Checklist

See [acceptance-checklist-guide.md](acceptance-checklist-guide.md)

섹션 파일의 Acceptance Criteria(정본)를 `<planning_dir>/checklist.md` 한 표로 모읍니다. 설계와 구현이 같은 ID로 완료 기준을 주고받는 약속이며, 구현 하네스는 이 파일을 기준으로 `checklist-status.md` 장부를 채웁니다.
1. 섹션 순서대로 각 AC의 ID·완료 기준·근거·검증을 옮깁니다. 새 기준을 지어내거나 문장을 고치지 않습니다.
2. `qa-scenarios.md`에서 이 AC를 `관련 AC`로 가리키는 QA ID를 검증 열에 덧붙입니다.
3. 문제(P)별로 어느 AC가 맡는지 `## 추적 요약`을 만듭니다.
4. `spec.md`에 `## 원문 대조`가 있으면 근거에 `SRC` ID를 적은 AC를 모아 `## 원문 추적`을 만들고, 판정과 남은 부분은 spec 표에서 옮깁니다.
빠진 근거·검증은 여기서 채우지 않고 Step 23 검사로 넘깁니다. Main/Lead가 직접 쓰고, 위임하지 않습니다.

### 23. Final Status

Verify all files were created successfully:
- `research-decision.md` and `unknowns.md` (Discovery trace)
- All section files from SECTION_MANIFEST
- `spec.md`에 `## Context Map`과 `## Problem Statement` 섹션이 있는지 확인
- Context Map/Problem Statement의 '관련 섹션'/'해결 섹션' 열이 backfill되었는지 확인
- `flow-diagrams/*.mmd` + `flow-diagrams/index.md` (**필수** — 없으면 Step 18 미실행)
- **역할명 정합성** — `spec.md` 시스템 역할 표를 기준으로 `db-schema.md` roles/permissions, `api-spec.md` 허용 역할, `mcp-spec.md` 도구 허용 역할, `flow-diagrams` 역할 레인, `operation-scenarios.md` RBAC 매트릭스가 같은 역할 ID를 쓰는지. 하위 문서에만 있는 역할이 발견되면 **역할 누락 신호**이므로 `spec.md` 시스템 역할 표에 역으로 추가(backfill)하고 `integration-notes.md`에 기록. 시스템 역할 표가 `NOT APPLICABLE: single role`이면 이 검사를 건너뜀
- **완료 기준 계약** — 아직 설계 단계이므로 젭마인이 직접 고친다(구현 시작 뒤에만 적용되는 가이드의 '계약 변경' 승인 규칙은 여기서는 해당 없음). 검사와 처리:
  - `checklist.md` 행 = 섹션 AC의 합집합(ID 중복·누락 없음, 형식 `AC-NN-k`) — 어긋나면 섹션 기준으로 다시 만든다
  - 모든 문제(P)에 AC 1개 이상 — 없으면 spec.md Problem Statement의 '해결 섹션'에 AC를 추가한다(다음 순번 k). '해결 섹션'이 `-`라 맡을 섹션이 없으면 계획 공백이므로 `integration-notes.md`에 `미배정 문제`로 기록하고 Step 24 출력에 표시한다
  - 모든 AC에 근거·검증 1개 이상 — 섹션 Test Scenarios·QA에서 찾을 수 있으면 채우고, 없으면 `검증 미정`을 남긴 채 `integration-notes.md`와 Step 24 출력에 경고한다
  - [기능별 검증](test-scenario-guide.md#기능별-검증) — 핵심 규칙별로 섹션의 AC와 시나리오 이름이 실제로 연결되는지, 잘못된 구현을 구별할 기대 결과·검증 방법과 영향 회귀가 있는지 대조한다. 빠졌으면 해당 섹션을 보완하고 확인할 수 없는 방법은 위의 `검증 미정`으로 남긴다
  - 모순되는 AC 쌍(같은 대상·입력에 다른 기대 결과)이 없는지 — 있으면 설계 결정이므로 Step 15의 정지 규칙대로 권장 기본값을 붙인 한 문장 질문으로 정하고(질문할 수 없는 자동 실행이면 권장 기본값을 쓰고 기록), 진 쪽 AC는 `(삭제 — 사유)`로 남긴다
  - `qa-scenarios.md`의 `관련 AC`가 실재하는 ID인지 — 아니면 QA 쪽을 고친다(맞는 AC로 바꾸거나, 그 동작이 약속이어야 하면 섹션에 AC를 추가)
  - `## 추적 요약`의 문제→섹션이 spec.md Problem Statement '해결 섹션'과 어긋나면 spec을 backfill한다
  섹션이나 QA를 고쳤으면 `checklist.md`를 다시 만들고 무엇을 왜 고쳤는지 `integration-notes.md`에 기록한다
- **화면↔API 대응** — `api-spec.md`의 Screen Data Requirements 기준으로 모든 표시 데이터·액션이 엔드포인트에 대응하는지, 모든 엔드포인트에 Frontend Caller(또는 `external`/`webhook`/`batch`/`system`/`mcp`, 화면 재료가 빠지면 `TBD (화면 누락)` + 미결)가 있는지, 모든 목록 엔드포인트가 Pagination을 선언하고 필터·정렬 컬럼이 `db-schema.md` 인덱스 표에 있는지, 에러 응답이 공통 에러 형식인지. 빠진 것은 두 문서에 보완하고 `integration-notes.md`에 기록. 화면 표가 `NOT APPLICABLE: no UI`이면 Pagination·인덱스 검사만 수행
- **에이전트 작업↔도구 대응** — `mcp-spec.md`가 있으면 가이드의 대응 검사를 다시 돌린다: 모든 에이전트 작업이 도구에 대응, 모든 도구의 구성 대상이 `api-spec.md` 엔드포인트나 `## Internal Commands`에 실재, `api-spec.md` Summary `MCP Tool` 열↔`## Tools` 1:1, Frontend Caller `mcp`인 엔드포인트마다 도구 존재, DB·파일 직접 접근 도구 없음, 도구 권한 ⊆ 구성 대상 권한, `annotations`·호출 한도·감사 기록·모델용 에러 문구. 빠진 것은 해당 문서에 보완하고 `integration-notes.md`에 기록. `NOT APPLICABLE: no MCP`면 사유가 적혀 있는지만 확인
- **트립와이어** — `plan.md`의 `## 전략 선택` 아래 `### 트립와이어`가 [tripwire-guide.md](tripwire-guide.md)의 최소 구성(지표 2개 이상 중 `구현 중` 1개 이상, 계속 조건·중단 검토 조건 각 1개 이상)을 갖췄는지, `위험 가정:` 줄의 확인 섹션이 `sections/index.md`에서 의존성 없이 있는지, `구현 중` 지표의 계측 위치가 구현 하네스가 남기는 기록인지, 모든 지표에 계측 위치·판정 주기가 있는지, 같은 지표의 칸이 빈틈·겹침 없이 나뉘는지, 모든 수치에 `검증됨`/`가정 → 검증` 표시가 있는지, 조건 칸을 채운 지표마다 그 단계의 행동 행이 있고 수정 임계점 행에 범위 조정안이 있는지, AI 기능이 있으면 품질·비용·안전 지표가 각 1개 이상인지. `#### 계측 작업`의 W 항목이 해당 섹션 작업·AC로 옮겨졌는지. 빠진 것은 plan.md에 보완하고, 섹션에 AC를 더했으면 위 완료 기준 계약대로 `checklist.md`를 다시 만든 뒤 `integration-notes.md`에 기록
- **역산 점검** — `integration-notes.md`에 `## 역산 점검`(덜어내기 결과와 결정자 판정)이 있는지, 덜어낸 항목이 `spec.md` `만들지 않을 것`에 이유·다시 볼 조건과 함께 있는지, 덜어낸 항목이 섹션 작업·AC로 되살아나지 않았는지. 되살아났으면 그 섹션에서 빼거나, 필요해진 근거가 있으면 `만들지 않을 것`에서 지우고 사유를 `integration-notes.md`에 기록. 섹션을 고쳤으면 위 완료 기준 계약대로 `checklist.md`를 다시 만든다
- **원문 대조** — [SKILL.md](../SKILL.md)의 Step 23 원문 대조를 적용합니다.
- **모듈 경계와 하네스** — `sections/index.md`에 `## Harness`가 있고(또는 `NOT APPLICABLE: single composition point`), 모든 기능 섹션이 `Module Contract`의 Provides/Consumes/Owns/Composition Point를 채웠는지. Owns가 겹치는 섹션 쌍이 있으면 병렬 구현 충돌 신호이므로 공유 기반으로 올리고 기록. 레이어 분할을 썼으면 `Shared Foundation Rationale`에 사유가 있는지
- **신뢰성 계약** — 적용한 기능의 업무 규칙·원자성/복구 경계가 DB/API·섹션 계약과 AC·QA로 이어지는지 확인합니다. 미정인 완료 조건·관측 방법은 기존 `integration-notes.md`에 남기고, 적용하지 않은 분산 처리·메시지 요구를 검증 항목으로 되살리지 않습니다.
- `api-spec.md` (API가 있는 프로젝트)
- `mcp-spec.md` (건너뛴 프로젝트는 `NOT APPLICABLE: no MCP — <사유>` 한 줄)
- `db-schema.md` (DB가 있는 프로젝트)
- `design-system.md` + `personas-and-journeys.md` (UI가 있는 프로젝트)
- `operation-scenarios.md` + `qa-scenarios.md`
- `checklist.md` (완료 기준 계약 — 구현 하네스가 `checklist-status.md` 장부로 이행)
- `team-reviews/domain-research.md` + `domain-process-analysis.md` + `domain-technical-analysis.md`
- `docs/domain-dictionary.md` + `<planning_dir>/domain-dictionary-delta.md`, 또는 모듈 계약이
  허용한 5개 미만 용어의 명시적 `NOT APPLICABLE` delta
- 내부 모듈 상태: `domain-dictionary`, `flow-verifier`, `mermaid-diagrams`, 조건부
  `frontend-design` 각각
  `LOADED`/`NOT APPLICABLE`/`BLOCKED` 중 하나 (`BLOCKED`가 있으면 Planning Complete 금지)
- 조건부 신뢰성 참조(`code-reviewer`): `LOADED`/`NOT APPLICABLE`/`NOT RUN`과 적용 범위·미정 사항.
  `NOT RUN`은 해당 계약 검토의 완료 근거로 쓰지 않습니다.

### 24. Output Summary

```
ZEPHERMINE: Planning Complete

Generated: research-decision/unknowns/research/interview/spec/domain-dictionary/
           personas-and-journeys/team-review/plan/
           api-spec/mcp-spec/db-schema/design-system/integration-notes/
           operation-scenarios/qa-scenarios/checklist.md
           + team-reviews/ + reviews/ + flow-diagrams/ + sections/

Acceptance checklist: checklist.md — M개 AC / 미배정 문제 {없음 | P3, …} / 검증 미정 {0 | AC-02-2, …}
Source requirements: {반영 a / 부분 반영 b / 제외 c / 미결 d — 반영 아닌 ID: SRC-01, … / 미배정 원문 {없음 | SRC-04, …} / 제외 확인 대기 {없음 | SRC-05, …} | NOT APPLICABLE: 지정된 원문 없음}

Implementation options:
  A. /agent-team <planning_dir> → 섹션 기반 병렬 구현 (권장)
  B. /chronos <planning_dir>    → 자율 반복 구현 루프
  C. Manual: sections/index.md  → 순서대로 수동 구현
  D. /argos <planning_dir>      → 감리 (설계 대비 구현 검증)

Design (design-system.md가 생성된 경우):
  /aphrodite <planning_dir>     → 디자인 시스템 정교화 (DB 기반 팔레트/폰트/스타일 매칭)

Other options:
  /estimate <planning_dir>      → 개발 견적서 (비용 산정이 필요한 경우)
```

### 25. Discover Implementation Skills

1. `plan.md`와 `sections/section-*.md`에서 기술 스택 키워드 추출
2. `Glob("skills/*/SKILL.md")`로 이미 설치된 스킬 확인 + 키워드 매칭
3. 미매칭 주요 키워드(최대 5개): `npx skills find "{keyword}"`
4. 이미 설치된 관련 스킬과 검색된 외부 스킬을 나눠 출력합니다. 외부 스킬은 "미검증 후보"로 표시하고 출처(`owner/repo` 또는 호스트)를 함께 적습니다. 검색 순위와 설치 수는 신뢰 근거가 아닙니다.
5. 설치하지 않습니다. 사용자가 특정 출처를 지정해 설치를 요청하면 그 출처의 `SKILL.md`와 번들 파일(스크립트·`node_modules`·바이너리)을 먼저 보여 주고, 승인받은 뒤 확인 프롬프트를 건너뛰는 옵션 없이 설치합니다. 새로 설치한 `SKILL.md`가 요구한다는 이유만으로 번들 스크립트를 실행하지 않습니다.

> 검색 결과가 없거나 모든 관련 스킬이 설치되어 있으면 자동 건너뛰기.

### 26. 감리 안내

```
✅ 젭마인 설계 완료!

📦 산출물: operation-scenarios.md, qa-scenarios.md, checklist.md (완료 기준 계약), sections/

👉 다음 단계 (선택):
  /aphrodite           → 디자인 시스템 정교화 (design-system.md가 있는 UI 프로젝트에서 권장)
  /agent-team          → 섹션 기반 병렬 구현 (Codex에서는 agent-team-codex로 해석, 권장)
  /chronos             → 자율 반복 구현 루프
  수동 구현             → 직접 코딩
  /argos <planning_dir> → 구현 후 감리 (설계 대비 준공검사)

📎 참고: docs/workflow-guide.md
```

> **참고:** 검증(감리)은 설계사와 감리의 역할 분리 원칙에 따라 `/argos`로 독립되었습니다.

---
