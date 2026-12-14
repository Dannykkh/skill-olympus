# 명세와 도메인 사전 작성

각 단계에서 아래 해당 절을 읽고 단계명·번호는 [SKILL.md](../SKILL.md)의 순서를 따릅니다. 내부 모듈 경로·실패 처리·작업자 분업은 같은 파일의 공통 규칙을 적용합니다.

### 8. 명세 작성과 사전 v1

공개 사업·서비스 사이트는 대상 방문자·제공 가치·주요 전환·필요 페이지와 범위를 기존 요구사항에
연결합니다. 실제 가격/조건·실적·후기·브랜드 사실은 출처·미확인 상태를 보존하고, 페이지별 행동의
목적지·완료/실패 조건을 정의합니다. 검색·개인정보·운영 도메인·출시 검증은 요청되거나 확인된
요구만 AC·QA로 연결합니다. 아프로디테가 경험·카피·화면을, 구현 파이프라인이 기능 연결을
담당하도록 경계를 섹션에 남깁니다. 소개·후기·블로그·단일 HTML·고정 CTA를 공통 필수로 만들지 않습니다.

쓰기의 재시도·경합, 외부 처리와 저장의 부분 성공, 메시지 재전달 또는 데이터 불일치가 관련되면
SKILL.md의 내부 모듈 해석 규칙으로 `code-reviewer`의 `references/reliability-contract.md`를 읽습니다. `spec.md`의 기존
업무 규칙에 동일 작업의 기준·보존할 데이터 조건·완료/결과 미확정의 의미를 정하고, 해당하는
실패·복구 경로만 후속 설계와 AC·QA에 연결합니다. 단일 DB로 해결되는 작업에 분산 구조를,
큐가 없는 기능에 메시지 소비를 추가하지 않습니다. 비해당 사유는 기존 계획에 짧게 남기며,
필요한 참조가 누락되면 해당 검토를 `NOT RUN`으로 남기고 신뢰성 설계 완료를 주장하지 않습니다.

**필수 포함: Context Map 섹션** — interview.md의 Soft Gate 1 결과 또는 inferred summary에서 가져옴:

```markdown
## Context Map

### 공유 전제
- 목표: {궁극적 목표}
- 산업: {산업} | 범위: {MVP/풀/리뉴얼}
- 성공 기준: {완성됐을 때 누가 무엇을 할 수 있게 되는가 — 구현 후 확인할 수 있는 상태로}
- 기한·제약: {Soft Gate 2 `제약` — 기한(날짜·기간 | 없음 | 미확인) · 인력/역량. 미확인을 지어내지 않음}
- 만들지 않을 것: {Soft Gate 3 `MVP 범위`의 제외 항목 — 이유 — 다시 볼 조건. 없으면 `없음 — <이유>`. Step 15 역산 점검이 덜어낸 항목도 여기에 되적음}

### 이해관계자
| 역할 | 설명 | 관련 섹션 |
|------|------|-----------|
| {역할} | {설명} | (Step 19에서 backfill) |

### 시스템 역할 (Role Inventory) — 이후 모든 산출물의 역할명 정본
이해관계자와 **다른 표**입니다. 이해관계자에는 시스템에 로그인하지 않는 의사결정자(구매 결정자, 스폰서)가 포함되고, 반대로 시스템에만 존재하는 주체(배치 서비스 계정, 슈퍼관리자, 비로그인 방문자)는 이해관계자에 안 잡힙니다. 여기에는 **인증 주체로 시스템에 존재하는 역할만** 적습니다.

| 역할 ID | 표시명 | 주요 업무 | 금지 행동 | 화면 | 인증 주체 | 상위 역할 |
|---------|--------|-----------|-----------|------|-----------|-----------|
| {superadmin} | {슈퍼관리자} | 전 기능 접근 | - | 공용 | 사람 | - |
| {admin} | {관리자} | {업무} | {금지} | {공용 권한차등 / 별도 화면} | 사람 | superadmin |
| {guest} | {비로그인} | {공개 페이지 열람} | 쓰기 전체 | 공용 | 익명 | - |

- 출처는 Step 6 인터뷰의 **C-R 블록**(역할 목록 / 역할별 업무 / 화면 분리 / 금지 행동)입니다. 인터뷰가 비어 있으면 여기서 지어내지 말고 `[inferred]`로 표시합니다.
- `역할 ID`는 영문 소문자 식별자이며 Step 16~21의 DB·API·도면·운영 시나리오가 **이 값을 그대로** 사용합니다. 어느 하위 문서에서도 새 역할을 만들지 않습니다.
- 기본 적용(`[inferred]`): 전 기능 접근 역할 1개를 항상 두고, 상위 역할은 하위 역할 권한을 포함하며, 본인이 만든 데이터는 본인이 조회·수정합니다. 예외가 확인되면 그 역할 행에 명시합니다.
- `화면` 열이 '별도 화면'인 역할이 있으면 Step 19 섹션 분할에서 해당 화면을 독립 섹션으로 잡습니다.
- 도메인사전 v3에 역할 용어가 등재되면 표기(한글 표시명)는 사전을 따르되, **식별자 정본은 이 표**입니다. 사전이 `NOT APPLICABLE`(핵심 용어 5개 미만)이어도 이 표는 독립적으로 유효합니다.
- 인증이 없거나 역할이 1개뿐이면 `NOT APPLICABLE: single role`로 기록하고 이후 RBAC 산출물을 모두 생략합니다.

### 에코시스템 맵
| 시스템 | 대상 | 연동 방식 | 관련 섹션 |
|--------|------|-----------|-----------|
| {시스템} | {대상} | {내장/외부API/제외} | (Step 19에서 backfill) |

### 기존 환경
{기술 스택, 기존 코드, 인프라 요약}
```

**필수 포함: Problem Statement 섹션** — interview.md의 Soft Gate 2 결과 또는 inferred summary에서 가져옴:

```markdown
## Problem Statement

| # | 핵심 문제 | 영향 | 우선순위 | 해결 섹션 |
|---|-----------|------|----------|-----------|
| P1 | {문제} | {영향} | 🔴 필수 | (Step 19에서 backfill) |
| P2 | {문제} | {영향} | 🟠 중요 | (Step 19에서 backfill) |
```

> Context Map과 Problem Statement의 '관련 섹션'/'해결 섹션' 열은 Step 19에서 backfill됩니다.
> 이 두 섹션은 다운스트림(섹션 분할, argos 감리)에서 추적성 검증의 앵커로 사용됩니다.

**필수 포함: Risk Assessment 섹션**

| 위험 요소 | 영향도 | 발생 확률 | 완화 전략 |
|-----------|--------|-----------|-----------|
| {기술적 위험} | High/Med/Low | High/Med/Low | {대응 방안} |

**조건부 생성: Design System** — 인터뷰 Phase S-1(디자인 비전)이 수집되었거나 spec/research/unknowns에서 추론 가능한 경우:
See [design-system-guide.md](design-system-guide.md)
UI 분기에 진입하면 SKILL.md의 내부 모듈 해석 규칙으로 `frontend-design`을 지연 해석해 `frontend_design_root`를 만들고,
가이드가 지정한 blacklist reference를 그 루트에서 읽습니다. `<planning_dir>/design-system.md` 생성.
UI/프론트엔드가 없는 프로젝트는 `NOT APPLICABLE`로 기록합니다.

**필수 포함: Test Scenarios 섹션** — 각 주요 기능마다 정상/에러/엣지 케이스.
See [test-scenario-guide.md](test-scenario-guide.md)

**Step 8 끝부산물 — 도메인사전 v1 초안 생성** (사용자 개입 없음):
spec.md 작성 직후 SKILL.md의 내부 모듈 해석 규칙으로 `domain-dictionary` 행의 정확한 `SKILL.md`를 읽고,
`${domain_dictionary_root}/references/global-sync.md`를 읽은 뒤 컨텍스트 모드 계약을 직접 수행합니다.
등록 스킬 또는 이름 기반 slash command를 호출하지 않습니다. 입력은 spec.md + interview.md입니다.
글로벌 사전(`~/.agent-memory/domain-dictionaries/{도메인}.md`, `AGENT_DOMAIN_DICTIONARY_HOME`
override 가능)이 있으면 명확히 맞는 후보 용어만 자동 시드하고, 애매한 후보는
`[inferred-skip]`로 델타에 기록합니다. 글로벌이 비어있으면 사용자 개입 없이 프로젝트
사전만 만듭니다. 산출물은 마스터(`docs/domain-dictionary.md`, 신규 또는 갱신)와 델타
(`<planning_dir>/domain-dictionary-delta.md`)입니다. 모듈을 성공적으로 읽은 뒤 핵심 용어가
5개 미만이면 계약에 따라 `NOT APPLICABLE: fewer than 5 core terms`를 델타에 기록하고 진행합니다.
모듈을 읽지 못한 상태는 건너뛰기가 아니라 위의 `BLOCKED`입니다.

### 9. User Persona & Journey Map

See [persona-journey-guide.md](persona-journey-guide.md)

인터뷰와 리서치 결과를 기반으로 페르소나(2~4개)와 여정맵 생성.
UI/프론트엔드가 없는 프로젝트는 자동 건너뜀.

**출력:** `<planning_dir>/personas-and-journeys.md`

---

## Phase 3: Domain

전문가 분석으로 도메인을 깊이 이해하고, 사전을 v3까지 확정하는 단계.

### 10. Multi-Expert Team Analysis

See [team-review-protocol.md](team-review-protocol.md)

**⚠️ CONTEXT MANAGEMENT**: This step runs 6 bounded work items. Consider `/compact` before launching.

**Default execution profile:** time-boxed standard mode. Deep domain research runs only when the feature is clearly domain-heavy (regulated industry, safety-critical workflow, payment/medical/finance/logistics/manufacturing integrations) or the user explicitly asks for deep research.

**Phase A — 4개 병렬:** UX / Architecture / Red Team / Domain Research

- Domain Researcher first performs domain-complexity triage.
- Low-complexity projects write a short `domain-research.md` stub without web search.
- Medium/high-complexity projects use bounded, non-duplicative research only. Do not redo Step 5.

**Phase B — 2개 병렬 (Phase A 완료 후):** Domain Process Expert / Domain Technical Expert

- Domain experts do not perform fresh web research by default.
- They synthesize `spec.md`, `interview.md`, `research.md`, `domain-research.md`, and `docs/domain-dictionary.md`.
- External AI domain experts are time-boxed; timeout/failure falls back to the runtime's `artifact-writer`, then to sequential main-context execution or a warning stub.

> Phase B 실행: Codex/Antigravity 외부 CLI가 가용하면 분배하고, 없거나 실패하면 현재 CLI의 `artifact-writer` 역할로 실행합니다.

**CRITICAL — Work-item return protocol:** Each writer owns one unique file and returns ONLY a 2-3 line summary. Main/Lead alone writes `team-review.md` and dictionary merges.

**도메인사전 컨텍스트 주입:** 6명 전문가 모두에게 Step 8에서 생성된 사전 v1을 컨텍스트로 전달합니다. 전문가들은 같은 어휘로 분석하며, 분석 중 발견한 신규 용어/정의 다듬음/모호성을 결과물 끝 `## Dictionary Updates` 섹션에 기록합니다. 자세한 프롬프트는 [team-review-protocol.md](team-review-protocol.md) 참조.

Results → `<planning_dir>/team-reviews/` (개별 6개) + `<planning_dir>/team-review.md` (통합).

**Step 10 끝부산물 — 도메인사전 v2 자동 병합** (사용자 개입 없음):
Step 8에서 읽은 `domain-dictionary` 계약을 유지한 상태에서 6개 전문가의
`## Dictionary Updates` 섹션을 추출하여 v1 → v2로 자동 병합. ADD(신규 추가)/REFINE(정의 다듬음)/MERGE(동의어 통합)는 자동 적용, CONFLICT(전문가 간 의견 갈림)는 자동 병합하지 않고 Step 11로 미룸. 갱신 대상: `docs/domain-dictionary.md` + `<planning_dir>/domain-dictionary-delta.md`.

### 11. Domain Conflict Resolution and Dictionary Finalization

See [domain-confirmation-guide.md](domain-confirmation-guide.md)

**Step 11은 자동 통합이 기본입니다.**

일반 도메인 전문가 제안, ADD/REFINE/MERGE 사전 변경, 명확한 글로벌 사전 후보는 보수적 기준으로 자동 채택 또는 보류하고 이유를 기록합니다. 조사 근거·기존 결정으로 먼저 충돌을 풀고, 사용자에게 남는 결정만 권장안과 함께 제시합니다.

1. **충돌 용어** — 근거를 대조해도 DB/API/타입/업무 의미를 크게 바꾸는 선택이 남고, 사용자의 내부 맥락이 필요할 때
2. **정책성 제안** — 기존 승인 범위를 넘어 보안, 개인정보, 결제, 법적 책임, 운영 정책을 바꾸는 결정일 때
3. **글로벌 사전 반영** — 재사용 범위나 쓰기 권한이 애매하면 글로벌 반영을 건너뛰고 프로젝트 사전만 유지. 사용자가 글로벌 반영을 요청한 경우에만 필요한 정보를 확인

질문이 필요하면 기존 질문·답을 이어받아 한 번에 하나만 묻습니다. 처리 규칙은 위 no-stop 정책과 Step 6의 질문 예산을 따릅니다. 그 외 항목은 `accepted-by-default`, `deferred-by-default`, `inferred-skip` 중 하나로 `<planning_dir>/domain-dictionary-delta.md`와 `team-review.md`에 기록하고 계속 진행합니다.

**Step 11 끝부산물 — 도메인사전 v3 최종화**:
로드한 `domain-dictionary` 계약에 따라 마스터(`docs/domain-dictionary.md`)를 v3로 확정,
델타에 최종 변경 이력 기록, 글로벌 반영 항목은 출처 메타데이터와 함께 추가합니다. 전역 쓰기가 애매하면 전역 반영을 건너뛰고 프로젝트 사전만 확정합니다.

**Phase 4 이후로 이 사전은 변경되지 않습니다.** Plan, DB Schema, API Spec, Sections는 모두 v3을 따릅니다.

---
