---
name: zephermine
description: >
  Creates a persisted, sectionized implementation artifact suite through research, stakeholder interviews,
  domain analysis, database and API design, and multi-LLM review. Use for feature or product plans consumed by
  downstream implementation and QA. Prefer lightweight native plan/interview workflows for small tasks; on
  Antigravity those are /plan and /grill-me. /zephermine로 실행. Also known as 젭마인, 제퍼마인, 제퍼미네.
---

# Zephermine

> [softaworks/gepetto](https://github.com/softaworks/gepetto) 스킬을 벤치마킹하여 커스터마이징한 버전입니다.

> **네이티브 plan mode와의 구분:** 현재 CLI가 제공하는 plan mode는 "이 작업을 어떻게 구현할까"를 다루는
> 단일 작업용 계획 승인 게이트이고, 젭마인은 다운스트림(포세이돈·아르고스·미노스·제우스·견적)이 소비하는
> **디스크 아티팩트**(plan.md, sections/, flow-diagrams/, qa-scenarios)를 만드는 설계 파이프라인입니다.
> 단일 버그픽스·소규모 리팩토링은 plan mode, 기능/제품 단위 설계는 젭마인.
> Antigravity에서는 가벼운 구현 계획은 `/plan`, 누락 요구를 집중 인터뷰로 좁히는 일은 `/grill-me`가 먼저입니다.
> 그 결과만 필요하면 젭마인을 시작하지 않습니다. `spec.md`, 도메인 사전, API/DB, flow, sections,
> operation/QA 시나리오까지 디스크에 남겨 downstream이 소비해야 할 때만 젭마인을 사용합니다.
> slash command를 프로그램적으로 호출한다고 가정하지 않으며, 현재 plan mode가 쓰기·승인 전용이면 그 안에서
> 젭마인을 실행하지 않습니다. 사용자가 만든 네이티브 계획·인터뷰 결과는 쓰기 가능한 모드에서 입력으로 이어받습니다.

## CRITICAL: First Actions

**BEFORE anything else**, do these in order:

### 1. Print Intro

간결하게 진행 순서만 출력:
```
젭마인(Zephermine) 시작
순서: Research → Blindspot → Interview → Spec(+Domain Dictionary v1) → Persona/Journey → Team Review(+Dictionary v3) → Plan → External Review → DB Schema → API Spec → Flow Diagrams → Sections → Operation Scenarios → QA Scenarios → Skill Discovery
```

### 2. Resolve Spec File Path

[Step 2 경로 선택](references/session-setup.md)을 읽습니다. 지정한 Markdown 명세 경로를 쓰되,
경로가 없으면 주제에서 `docs/plan/{feature-name}/spec.md`를 정해 알리고 바로 진행합니다.
주제까지 불분명할 때만 질문합니다.

**요구사항 원문이 지정된 경우:** 사용자가 PPT·PDF·DOCX·이미지·기존 기획서를 요구사항의 기준으로 지정하면 확장자와
관계없이(`.md` 기획서도) 그 파일을 spec 경로로 쓰지 않고 **원문**으로 받습니다. spec 경로는 위의 경로가 없는 경우
규칙으로 따로 정합니다 — 원문을 spec으로 쓰면 Step 8 합성이 원문을 고쳐 쓰고 `SRC` 행이 생기지 않습니다. 경로를 Step 4 입력 목록에 두고, 이후 대화에서 추가된 요구도 같은 원문
대조 표에 넣습니다([acceptance-checklist-guide.md](references/acceptance-checklist-guide.md) `원문 대조`).

### 3. Setup Planning Session

[세션 초기화와 재개](references/session-setup.md)의 Step 3을 먼저 읽고, 기존 산출물을 확인한 뒤에만
보관·생성·재개를 수행합니다. 사전 v1~v3 누락과 모듈 가용성을 보정하고 작업 장부와 재개 위치를 기록합니다.
같은 파일의 Logging Format, 질문 도구 호환 규칙, Default no-stop policy를 실행 전체에 적용합니다.

답변·승인·질문 예산은 재개해도 이어받습니다. 근거와 권장안을 먼저 제시하고,
정말 필요한 사실·승인만 묻습니다. 미응답은 승인이 아닙니다. 그 결정에 의존하는 작업만 보류하며
나머지는 안전한 기본값과 `[inferred]` 표시로 이어갑니다.

## Native Delegation Contract

Use semantic roles instead of hardcoded tool calls, agent files, or models:

| Semantic role | Claude | Codex | Antigravity | Grok | Boundary |
|---------------|--------|-------|--------|------|----------|
| `read-only-analysis` | `Explore` | `explorer` | `research` | `explore` | Read-only; return findings only; never write files |
| `artifact-writer` | `general-purpose` | `worker` | 메인 또는 쓰기 도구를 명시한 사용자 정의 서브에이전트 | `general-purpose` | Write only the one unique output file assigned to the work item |

- Every delegated work item must have either one unique output file or a return-only contract.
- Main/Lead owns shared state and integration artifacts, including `research.md`, `team-review.md`, `plan.md`, `integration-notes.md`, domain dictionaries, manifests, and indexes.
- Workers must not edit another worker's output or shared state. Main/Lead reads completed outputs and performs all merges.
- If native delegation is unavailable, execute the same bounded work items sequentially in the main context. Preserve the same output ownership and budgets.
- Use the runtime's configured default model. Do not hardcode model names in delegation instructions.

---

## Source-only internal module resolution (mandatory)

`domain-dictionary`, `flow-verifier`, `mermaid-diagrams`, 조건부 `frontend-design`·`code-reviewer`는 젭마인
내부 단계가 읽는 source-only 모듈입니다. 사용자 호출용 스킬이나 등록된 slash command로
실행하지 않습니다.

각 모듈을 다음 우선순위로 해석하고, 처음 확인된 **정확한 `SKILL.md` 파일** 하나를 사용합니다.

1. 현재 프로젝트에 `skills/{name}/SKILL.md`가 실제로 있으면 그 exact 파일을 읽습니다
   (소스 저장소 개발 경로).
2. 없으면 현재 런타임 active root의 exact 파일을 확인합니다: Claude/Grok은
   `~/.claude/skills/{name}/SKILL.md`, Codex는 `~/.codex/skills/{name}/SKILL.md`, Antigravity는
   `~/.gemini/antigravity-cli/skills/{name}/SKILL.md` (명시 opt-in 설치 지원).
3. 둘 다 없으면 현재 런타임의 전역 카탈로그를 엽니다: Claude/Grok은
   `~/.claude/SKILLS-CATALOG.md`, Codex는 `~/.codex/SKILLS-CATALOG.md`, Antigravity는
   `~/.gemini/antigravity-cli/skills/.olympus/SKILLS-CATALOG.md`. 모듈명과 정확히 일치하는 행이 **하나일 때만** 그 행의
   `읽을 경로`에 적힌 절대 `SKILL.md`를 그대로 읽습니다. 행이 없거나 중복이면 fail-closed입니다.
   기본 경로가 보통 `.olympus/source-skills` 아래여도 경로를 조합하거나 추측하지 않습니다.
4. `module_root`는 읽은 `SKILL.md`의 부모 디렉터리입니다. 모듈이 지시하는
   `references/`, `scripts/`, `commands/`는 모두 이 루트에서만 해석합니다.
5. 모듈은 소비 단계에 도달했을 때만 지연 로드합니다. Step 8/10/11은
   `domain_dictionary_root`, Step 18은 `flow_verifier_root`와 `mermaid_diagrams_root`를
   사용합니다. UI design-system 분기에서만 `frontend_design_root`를 사용합니다.
   Step 8에서 API·인증/권한·DB 접근·파일 업로드/제공이 있으면 `code_reviewer_root`의
   `references/security-audit.md` 중 `API 직접 호출·서버 검증 계약`을 읽고 관련 ID와 허용·거부 조건을
   기존 명세·AC·QA에 연결합니다. 보안 설계나 런타임·의존성·인증 공급자·배포 환경 선택 시에는
   같은 모듈의 `references/security-maintenance.md`로 공식 권고를 확인하고 관련 조치와 검증 방법을
   기존 AC에 넣습니다. 신뢰성 설계 조건에는 `references/reliability-contract.md`도 읽습니다.
   필요한 참조 누락은 `NOT RUN`으로 남깁니다. 이 참조만으로 코드 리뷰 전체를 시작하지 않습니다.

위 exact 파일 읽기는 내부 모듈 로드입니다. 런타임 Skill 목록/레지스트리 가용성을 근거로
호출하거나 모듈 이름을 slash command로 실행하지 않습니다.

사전과 도면의 세 소비 경로는 설계 산출물의 필수 계약입니다. exact 파일, 카탈로그의 유일한 행,
`읽을 경로`, 필수 reference
중 하나라도 없거나 읽을 수 없으면 해당 Step을 `BLOCKED: source module unavailable`로 기록하고
중단합니다. placeholder 사전·도면·인덱스를 만들어 통과시키거나 다음 Step을 PASS 처리하지 않습니다.
핵심 용어 수처럼 **모듈 계약 자체가 허용한** 비적용 조건만 `NOT APPLICABLE`로 기록할 수 있으며,
모듈 미발견을 비적용으로 바꾸면 안 됩니다.

`frontend-design`은 UI design-system 분기의 보조 모듈입니다. 해석 실패 시 이 가이드의 bounded
anti-slop 규칙만 적용하고 `frontend-design: NOT RUN (native fallback)`을 기록합니다. fallback을
모듈 PASS로 표시하지 않습니다.

---

## Workflow

재개할 때도 해당 단계의 상세 절차를 먼저 읽습니다. 단계별 참조가 없으면 해당 작업은
`BLOCKED`로 기록합니다. 아래 링크는 이 SKILL.md가 있는 디렉터리를 기준으로 찾습니다.

6개 Phase와 기존 Step 1~26, 보조 단계 5A·17A·22A를 아래 순서로 수행합니다.

| Phase | Step | 핵심 산출물 |
|-------|------|-------------|
| **Phase 1: Discovery** | 4-7 | research-decision.md, research.md, unknowns.md, interview.md |
| **Phase 2: Spec** | 8-9 | spec.md, personas-and-journeys.md, **docs/domain-dictionary.md v1** |
| **Phase 3: Domain** | 10-11 | team-review.md, **docs/domain-dictionary.md v3**, domain-dictionary-delta.md |
| **Phase 4: Plan** | 12-15 | plan.md, integration-notes.md |
| **Phase 5: Design** | 16-19 | db-schema.md, api-spec.md, mcp-spec.md, flow-diagrams/, sections/ |
| **Phase 6: Validation** | 20-26 | section-*.md, operation-scenarios.md, qa-scenarios.md, checklist.md |

## Phase 1: Discovery

리서치와 인터뷰로 도메인을 파악하는 단계.

[Step 4~7 조사와 인터뷰](references/session-setup.md)의 각 절을 실행 전에 읽습니다.

### 4. Research Decision

지정된 원문은 위치순으로 읽어 `spec.md`의 `## 원문 대조` 표에 옮깁니다.
선택·생략한 조사 유형과 `## Requirement Sources`를 `research-decision.md`에 기록합니다.

### 5. Execute Research

기존 구현 여부부터 확인하고 동시 조사 최대 2건, 고유 파일과 짧은 요약으로 통합합니다.

### 5A. Blindspot Pass

인터뷰 전 `unknowns.md`에 미지 요소와 설계를 바꿀 질문을 기록합니다.

### 6. Detailed Interview

메인에서 조사 결과를 먼저 설명하고 남은 핵심 결정만 묻습니다.

### 7. Save Interview Transcript

실제 질문이 없어도 추정과 Soft Gate 요약을 `interview.md`에 남깁니다.

## Phase 2: Spec

Spec과 Persona를 합성하고, 도메인사전 v1 초안을 자동 생성하는 단계.

### 8. Write Initial Spec (Spec Synthesis)

Combine into `<planning_dir>/spec.md`:
- Initial input + research findings + interview answers + Test Scenarios

**조건부 포함: 원문 대조** — Step 4에서 만든 `## 원문 대조` 표를 지우거나 요약하지 않고 유지하며, 인터뷰·대화에서
추가된 요구를 출처 `대화 <날짜 시각>`의 새 `SRC` 행으로 더합니다. 원문이 지정되지 않았으면 이 절을 두지 않습니다.
동종 제품 흐름 조사를 했으면 확인한 흐름이 어떤 요구·설계 결정을 채택·변경·제외했는지 `research.md`
`### 설계 영향`에 적습니다(research-protocol 5.7).

[명세와 도메인 사전 작성](references/requirements-domain.md)의 Step 8을 읽고 Context Map, 시스템 역할,
Problem Statement, 위험, 테스트 시나리오, 해당하는 사이트·신뢰성·디자인 시스템 요구를 정리합니다.
Soft Gate의 제약을 보존하고 이 단계 끝에 사전 v1 초안을 작성합니다.

- 기한·제약: {Soft Gate 2 `제약` — 기한(날짜·기간 | 없음 | 미확인) · 인력/역량. 미확인을 지어내지 않음}

### 9. User Persona & Journey Map

[Step 9](references/requirements-domain.md) 분기에서 UI가 있으면 역할과 사용자 여정을 연결합니다.

## Phase 3: Domain

전문가 분석으로 도메인을 깊이 이해하고, 사전을 v3까지 확정하는 단계.

### 10. Multi-Expert Team Analysis

[도메인 분석](references/requirements-domain.md)의 Step 10을 읽고 Phase A 4건 → Phase B 2건 순으로 수행합니다.
전문가마다 고유 파일 하나를 맡기고 요약만 받습니다. 메인이 결과를 병합하고 사전 v2를 작성합니다.

### 11. Domain Conflict Resolution and Dictionary Finalization

[Step 11](references/requirements-domain.md)에 따라 충돌·정책·전역 반영의 결정 범위를 지키고 사전 v3를 확정합니다. 이후 모든 산출물이 v3을 따릅니다.

## Phase 4: Plan

전략 후보 비교·선택 → 상세 구현 계획 수립 + 외부 LLM 리뷰 + 사용자 검토 단계.

### 12. Generate Implementation Plan (전략 후보 비교 → 선택 → 작성)

[전략 비교와 설계 산출물](references/plan-design.md)의 Step 12를 읽고 서로 다른 후보 2~3개를 근거와 함께 채점합니다.
확인된 기한이 있으면 그 안에 끝나는지도 평가하고 채택안·기각 사유를 기록합니다.
**`## 전략 선택` 필수 하위 섹션 — `### 트립와이어 (Tripwires)`**에 조건과 판정 절차를 기록합니다.
See [tripwire-guide.md](references/tripwire-guide.md)

### 13. External Review

[Step 13](references/plan-design.md)에 따라 외부 검토를 진행합니다.

### 14. Integrate External Feedback

[Step 14](references/plan-design.md)에 따라 통합 여부와 이유를 `integration-notes.md`에 남기고 계획을 갱신합니다.

### 15. Integrated Plan Checkpoint

[Step 15](references/plan-design.md)의 **역산 점검 (정지 없이 수행)** 전체를 실행합니다.

1. **덜어내기** — 성공 기준과 기한에 따라 `생략`·`대체`·`후순위`를 기록합니다.
   덜어내지 않는 것: team-review Critical Findings 대응, 보안·개인정보·법적 요구, 트립와이어 계측 작업.
   개수를 채우려고 항목을 지어내지 않는다.
2. **결정자 판정** — `채택`·`조건부 채택`·`반려` 근거를 적습니다. 이 추정은 실제 승인을 대신하지 않는다.
3. **원문 판정** — 각 SRC의 반영·부분 반영·제외·미결을 대조합니다. `제외`는 사용자가 정한 행에만 쓴다.
   수량 제한이나 실행 환경별 의무·금지가 있으면 [조건별 반례](references/acceptance-checklist-guide.md)의 기준으로 해당 SRC의 적용 대상·시점과 반례별 기대값을 `plan.md`에 적고 담당 섹션 AC에 옮긴다.
   AI의 제외 권장안은 사용자 확인 대기입니다. 정지 조건 외에는 그 행을 맡을 섹션에 남긴 채 진행한다.

사용자가 지정한 승인 절차, 미해결 중대 충돌 또는 중요한 설계·보안·UX·출시·준수 결정에만 멈춰 권장안과 함께 질문합니다.

## Phase 5: Design

DB 스키마, API, 공정 도면, 섹션을 모두 도메인사전 v3에 따라 작성하는 단계.

[설계 절차](references/plan-design.md)의 Step 16~19 중 해당 단계의 입력·생성 조건·대응 검사와 생략 기준을
실행 전에 읽습니다. 단계를 재개할 때도 해당 절을 적용합니다.

### 16. Generate Database Schema

See [schema-design-guide.md](references/schema-design-guide.md)

엔티티·관계와 업무 불변 조건을 확인해 DB별 스키마와 인덱스를 작성합니다.

### 17. Generate API Specification

See [api-spec-guide.md](references/api-spec-guide.md)

화면이 쓰는 데이터와 행동에서 출발해 API 규약과 엔드포인트를 정하고 필요한 스키마를 보완합니다.

### 17A. Generate MCP Specification

See [mcp-spec-guide.md](references/mcp-spec-guide.md)

에이전트 작업별 도구·서버 설정과 REST 또는 내부 명령의 대응을 별도 문서에 남깁니다.

### 18. Generate Process Flow Diagrams (공정 도면) — MANDATORY

See [flow-diagrams-guide.md](references/flow-diagrams-guide.md)

> **⚠️ 이 단계는 건너뛸 수 없습니다.** 공정 도면이 없으면 포세이돈이 기준선 없이 시공하게 됩니다.

Step 18 진입 시 위 resolver로 `flow-verifier`와 `mermaid-diagrams`의 정확한 `SKILL.md`를
모두 읽습니다. plan 모드와 Mermaid 문법 계약을 직접 적용하며 등록 스킬이나 slash command를
호출하지 않습니다. 둘 중 하나라도 읽지 못하면 Step 18은 `BLOCKED`이고 Step 19로 진행하지 않습니다.
각 공정의 도면은 작업자마다 하나씩 맡기고 메인이 타입·역할 레인·미생성 사유를 포함한 인덱스를 작성합니다.

### 19. Create Section Index

**⚠️ GATE CHECK:** `flow-verifier`와 `mermaid-diagrams` 상태가 모두 `LOADED`이고
`flow-diagrams/index.md`가 존재하는지 확인 → 아니면 Step 18로 돌아가거나 `BLOCKED` 보고.

See [section-index.md](references/section-index.md)

Read `plan.md`. Identify natural section boundaries → create `<planning_dir>/sections/index.md`.
**CRITICAL:** index.md MUST start with a SECTION_MANIFEST block.

기능 단위로 나누고 Harness와 의존성을 명시합니다. 에코시스템과 문제별 담당 섹션을 확인해 spec에 반영합니다.

## Phase 6: Validation

섹션 파일 작성, 운영/QA 시나리오, 후속 스킬 발견, 최종 보고 단계.

[섹션 작성과 최종 검사](references/final-checks.md)의 Step 20~26 중 해당 절을 실행 전에 읽습니다.

### 20. Write Section Files — Parallel Artifact Writers

See [section-splitting.md](references/section-splitting.md)

SECTION_MANIFEST 기준으로 의존성 순서와 고유 파일을 지키고 동시 작업은 최대 3개로 제한합니다.
Step 20의 6번은 아래 원문 규칙을 따릅니다.

`spec.md`에 `## 원문 대조`가 있으면 섹션이 맡은 `SRC` 행을 Requirements에 원문 위치·문장과 함께 옮기고, 그 행을 확인하는 AC의 근거에 `SRC` ID를 적습니다. `미결` 행은 Requirements 머리에 권장안과 함께 표시해 구현자가 착수 전에 봅니다(`부분 반영` 행의 남은 `미결`·`검증 누락`도 같습니다)

### 21. Generate Operation Scenarios — Artifact Writer

시스템 역할명과 RBAC를 확인하고 운영 시나리오를 작성합니다.

### 22. Generate QA Scenarios Document — Artifact Writer

운영 시나리오를 QA 케이스로 연결합니다. 섹션 AC의 반례도 입력·실행 조건·기대값과 함께 `관련 AC`로 연결한다.

### 22A. Consolidate Acceptance Checklist

See [acceptance-checklist-guide.md](references/acceptance-checklist-guide.md)

섹션 파일의 Acceptance Criteria(정본)를 `<planning_dir>/checklist.md` 한 표로 모읍니다. 설계와 구현이 같은 ID로 완료 기준을 주고받는 약속이며, 구현 하네스는 이 파일을 기준으로 `checklist-status.md` 장부를 채웁니다.
각 섹션 AC를 그대로 집계하고 관련 QA와 문제별 추적을 확인합니다.
원문이 있으면 `## 원문 추적`을 만들고 SRC별 판정과 미결을 유지합니다.

### 23. Final Status

[산출물 대조](references/final-checks.md)의 Step 23을 모두 실행하면서 다음 항목을 확인합니다.
필수 모듈이 BLOCKED이면 Planning Complete를 출력하지 않습니다.

- **트립와이어** — `plan.md`의 `## 전략 선택` 아래 측정 기준과 가장 위험한 가정의 첫 Wave 배치를 확인합니다.
- **역산 점검** — `integration-notes.md`에 `## 역산 점검`이 있고 덜어낸 항목이 되살아나지 않았는지 확인합니다.
- **원문 대조** — `research-decision.md` `## Requirement Sources`에 원문 경로가 있는데 `spec.md`에 `## 원문 대조` 표가 없으면 누락이므로 Step 4 방식으로 표를 만들고 Step 15 3번 원문 판정 → Step 20 6번 섹션 이관·AC 근거 → Step 22A 4번 원문 추적 순으로 다시 적용한다. 표가 있으면: 모든 행에 판정이 있는지, `반영`·`부분 반영` 행마다 근거에 그 `SRC`를 적은 AC가 1개 이상인지, 그 AC의 관찰 결과가 `받아야 할 결과`와 같은 대상·경로·시점인지(다른 결과로 대신하면 `부분 반영`으로 내리고 남은 부분을 적는다), 구현 계획은 있는데 결과를 관찰하는 AC가 없는 부분(`검증 누락`)이 있으면 지금은 설계 중이므로 그 섹션에 AC와 그 AC를 확인할 Test Scenarios 항목을 함께 더해 메우는지, `제외` 행에 사용자 결정의 시각·출처가 있고 `만들지 않을 것`에 같은 항목이 있는지(AI 덜어내기만 근거면 `미결`로 내린다), 섹션이 맡은 모든 `SRC` 행이 그 섹션 Requirements에 원문 위치·문장과 함께 옮겨졌는지(Step 20 6번), `미결` 행이 맡은 섹션 Requirements 머리에 표시됐거나 맡을 섹션이 없으면 `integration-notes.md`에 `미배정 원문`으로 기록됐는지(AI가 뺀 행은 `미배정 원문`이 아니라 `제외 확인 대기`로만 센다), AC도 제외 결정도 없는 행(누락)이 `제외`로 적히지 않았는지, `checklist.md` `## 원문 추적`이 spec 표와 일치하는지. 고친 것은 `integration-notes.md`에 기록하고, 섹션 AC를 고쳤으면 [완료 기준 계약](references/final-checks.md)대로 `checklist.md`를 다시 만든다. 동종 제품 흐름 조사를 했으면 `research.md` `### 설계 영향`이 비어 있지 않은지(영향이 없으면 `영향 없음 — 이유`)도 본다

- **조건 범위** — 원문과 `plan.md` → 섹션 AC → `qa-scenarios.md`의 제한 대상·단위·정규화 전후·실행 환경을 대조한다. 반례의 입력과 기대 결과까지 일치해야 한다.
  원문에 없는 전제로 의무·금지를 좁혔거나 반례가 빠졌다면 해당 AC가 있는 행에 `부분 반영`과 `검증 누락`을 기록한다. 설계 중에는 계획을 바로잡고 같은 AC와 시나리오에 반례를 보완한 뒤 원문 판정과 `checklist.md`를 갱신한다.

### 24. Output Summary

[Step 24 전체 형식](references/final-checks.md)에 따라 산출물과 AC 누락 및 다음 선택지를 보고합니다.

```
Acceptance checklist: checklist.md — M개 AC / 미배정 문제 {없음 | P3, …} / 검증 미정 {0 | AC-02-2, …}
Source requirements: {반영 a / 부분 반영 b / 제외 c / 미결 d — 반영 아닌 ID: SRC-01, … / 미배정 원문 {없음 | SRC-04, …} / 제외 확인 대기 {없음 | SRC-05, …} | NOT APPLICABLE: 지정된 원문 없음}
```

### 25. Discover Implementation Skills

[Step 25](references/final-checks.md)에 따라 후보만 추천합니다. 설치는 사용자의 명시 요청이 있을 때만 실행합니다.

### 26. 감리 안내

Step 26에서 구현 후 별도 감리 `/argos`를 포함한 선택지를 안내합니다.

## References

| 파일 | 내용 |
|------|------|
| [research-protocol.md](references/research-protocol.md) | Step 4-5 리서치 결정 기준, 위임 작업 프롬프트 |
| [interview-protocol.md](references/interview-protocol.md) | Step 6 Critical 질문 기준, 추론형 인터뷰 전략 |
| [test-scenario-guide.md](references/test-scenario-guide.md) | Step 8 테스트 시나리오 형식, 케이스 작성 기준 |
| [design-system-guide.md](references/design-system-guide.md) | Step 8 디자인 시스템 문서 구조 |
| [persona-journey-guide.md](references/persona-journey-guide.md) | Step 9 페르소나/여정맵 형식 상세 |
| [team-review-protocol.md](references/team-review-protocol.md) | Step 10 전문가별 분석 프롬프트, Phase A/B 상세 |
| [domain-confirmation-guide.md](references/domain-confirmation-guide.md) | Step 11 도메인 전문가 제안 + 사전 변경 + 글로벌 반영 충돌 해결 |
| [tripwire-guide.md](references/tripwire-guide.md) | Step 12 plan.md 트립와이어 다섯 요소 형식, 판정 구간(구현 중·출시 후)과 구현 하네스 판정 절차, 위험 가정 섹션, 수치 근거 표시, 구현 중·AI 기능 지표 |
| [external-review.md](references/external-review.md) | Step 13 Antigravity/Codex 외부 리뷰 프롬프트 |
| [schema-design-guide.md](references/schema-design-guide.md) | Step 16 DB 스키마 설계 절차, ERD/DDL 형식 |
| [api-spec-guide.md](references/api-spec-guide.md) | Step 17 API 명세 형식, 엔드포인트 작성 규칙 |
| [mcp-spec-guide.md](references/mcp-spec-guide.md) | Step 17A MCP 명세 형식, 에이전트 작업·도구 규약 |
| [flow-diagrams-guide.md](references/flow-diagrams-guide.md) | Step 18 공정 도면 생성 절차, Mermaid 규칙 |
| [section-index.md](references/section-index.md) | Step 19 SECTION_MANIFEST 형식, 의존성 그래프 |
| [section-splitting.md](references/section-splitting.md) | Step 20 섹션 파일 완전 자립형 형식 |
| [operation-qa-guide.md](references/operation-qa-guide.md) | Step 21-22 운영/QA 시나리오 구조 |
| [direct-build-guide.md](references/direct-build-guide.md) | 젭마인 단계가 아님 — 설계 없이 시작하는 포세이돈 자유 모드의 조사·제안·기준선 절차 |
| [execution-adjustment.md](references/execution-adjustment.md) | 젭마인 단계가 아님 — 구현 하네스가 재시도할 때 실행 방식을 비교하는 계약 |
