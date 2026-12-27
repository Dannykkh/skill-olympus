# 계획과 설계

각 단계에서 아래 해당 절을 읽고 단계명·번호는 [SKILL.md](../SKILL.md)의 순서를 따릅니다. 내부 모듈 경로·실패 처리·작업자 분업은 같은 파일의 공통 규칙을 적용합니다.

## Phase 4: Plan

전략 후보 비교·선택 → 상세 구현 계획 수립 + 외부 LLM 리뷰 + 사용자 검토 단계.

### 12. Generate Implementation Plan (전략 후보 비교 → 선택 → 작성)

**Inputs:** `spec.md` + `team-review.md` + `domain-process-analysis.md` + `domain-technical-analysis.md`

단일 계획을 선형으로 바로 쓰지 않는다. 넓은 설계 결정은 **후보를 만들어 채점한 뒤 고른다(Tree of Thoughts).**
plan.md 하나를 바로 쓰면 외부 리뷰(Step 13)는 "그 하나"를 다듬을 뿐, 더 나은 접근 자체를 놓친다.

**12a. 전략 후보 2-3개 생성** — 서로 *다른 접근*이어야 한다(동일 계획의 변주 금지). 예: 점진적 스트랭글러 vs 빅뱅 재작성, 모놀리식 우선 vs 모듈 경계 우선, 자체 구현 vs 외부 의존. 분기의 독립성을 위해 **return-only `read-only-analysis` 작업으로 각 후보를 생성**하는 것을 권장(앵커링 방지). 각 후보는 6-10줄 개요: 핵심 접근, 주요 컴포넌트, 시퀀싱, 가정. Main/Lead만 후보를 채점·통합하고 `plan.md`를 작성합니다.

기존 시스템의 큰 구조 변경은 오늘 같은 목표를 처음 구현한다는 관점에서도 후보를 평가합니다.
현재 코드에서 유지할 요소와 그 근거, 변경할 요소와 기대 효과를 기존 전략 비교에 적습니다.
검증된 업무 규칙·데이터·외부 계약의 보존 조건과 점진적 전환안을 함께 비교하고, 채택된 변경만
섹션과 AC에 반영합니다. 이 관점 자체가 재작성을 승인하지 않으며 국소 버그 수정에는 적용하지 않습니다.

사용자가 제안한 구조와 현장 가설을 후보의 입력으로 보존합니다. AI 기능은 [tripwire-guide.md](tripwire-guide.md)의 `처리 경계와 평가 재현성`에 따라 코드로 확정할 처리와 모델 추론을 나누고 검증 방법을 정합니다. 후보 점수는 선택을 돕는 판단이며 실측 성능으로 보고하지 않습니다.

**12b. 루브릭 채점** — 후보를 아래 기준으로 1-5점 채점(표로 출력). 감이 아니라 **근거 한 줄씩**. 채점 없이 후보만 나열하고 끝내지 않는다.

| 기준 | 무엇을 보나 |
|------|------------|
| 요구사항 충족 | spec.md Problem Statement(P1/P2) + team-review Critical Findings를 얼마나 커버 |
| 도메인 적합성 | domain-process/technical 분석 및 사전 v3와 정합 |
| 리스크/복잡도 | 실패 표면·미지수가 적을수록 고점 |
| 점진성·되돌리기 | 작은 단위로 배포·검증·롤백 가능할수록 고점 |
| 노력/비용 | 구현 규모가 작을수록 고점. Context Map에 확인된 기한이 있으면 그 안에 끝나는지를 함께 본다(기한이 `없음`/`미확인`이면 규모만) |

**12c. 선택 + 작성** — 최고점 후보를 채택하되, 차점 후보의 더 나은 아이디어는 흡수(graft)한다. 동점이거나 트레이드오프가 첨예하면 그 사실을 명시.
선택한 전략으로 상세 계획을 작성 → `<planning_dir>/plan.md`. Address all "Critical Findings", Step 11에서 채택된 항목만 반영. Write for an unfamiliar reader — fully self-contained document.

**plan.md 필수 머리 섹션 — `## 전략 선택 (Strategy Decision)`:** 채택 전략 + 채점표 + 기각한 후보와 사유 + (해당 시) 남은 트레이드오프를 기록한다. 이는 외부 리뷰(Step 13)·감리(argos)가 "왜 이 접근인가"를 검증하는 앵커이며, 후속 세션이 결정을 되짚을 수 있게 한다.

**`## 전략 선택` 필수 하위 섹션 — `### 트립와이어 (Tripwires)`:** 채택 전략이 틀렸다는 신호를 결정하는 지금 정해 두고, 구현 하네스가 Wave 경계마다 판정한다. 객관 지표(`M1`…)를 `구간`(`구현 중`/`출시 후`)과 함께 먼저 정의하고 — `구현 중` 지표 1개 이상, 가장 위험한 가정은 그것만 확인하는 의존성 없는 섹션으로 떼어 Wave 1에서 판정되게 한다 — 지표마다 계속 조건·초기 신호·수정 임계점·중단 검토 조건을 빈틈·겹침 없이 나눈다. 모든 수치에 `검증됨: <출처>` 또는 `가정: <근거> → 검증: <방법·시점>`을 붙이고, 지표마다 계측 위치·판정 주기를 적는다. AI 기능이 있으면 품질·비용·안전 지표를 각 1개 이상 둔다. 수정 임계점의 행동은 위 채점표의 기각 후보를 다시 채점하는 것이다.
See [tripwire-guide.md](tripwire-guide.md)

### 13. External Review

See [external-review.md](external-review.md)

Run the **Antigravity** and **Codex** external CLI review processes in parallel when available. Treat them as independent review processes, not native delegation workers.
Each process writes only its unique file under `<planning_dir>/reviews/`; Main/Lead owns feedback integration and all edits to `plan.md`.

### 14. Integrate External Feedback

Analyze `<planning_dir>/reviews/`. You are the authority on what to integrate.

1. Write `<planning_dir>/integration-notes.md` (통합/미통합 이유 기록)
2. Update `<planning_dir>/plan.md` with integrated changes

### 15. Integrated Plan Checkpoint

Do not stop for plan approval by default. Write `<planning_dir>/integration-notes.md`, update `<planning_dir>/plan.md`, run the backward check below, and continue to Step 16.

**역산 점검 (정지 없이 수행)** — Step 14 통합은 범위를 늘리는 쪽으로 기울고, 이 뒤로는 계획 한 줄이 DB·API·섹션 파일로 불어난다. 그래서 상세 설계 직전에 `spec.md` Context Map의 성공 기준·기한에서 거꾸로 `plan.md`를 한 번 훑는다. 새 질문이나 새 산출물 파일을 만들지 않고 결과는 `integration-notes.md`의 `## 역산 점검`에 적는다.

1. **덜어내기** — 계획 항목마다 성공 기준 또는 Problem Statement의 어느 문제(P)에 기여하는지 댄다. 댈 수 없는 항목은 `생략`(만들지 않음) / `대체`(직접 구현 대신 기존 코드·라이브러리·외부 서비스, 또는 초기에는 수작업 운영) / `후순위`(이번 범위 밖) 중 하나로 분류해 `plan.md`에서 빼고, `spec.md` Context Map `만들지 않을 것`에 이유·다시 볼 조건과 함께 되적는다. 확인된 기한이 있고 남은 계획이 그 안에 들어가지 않으면 우선순위가 낮은 문제(🟡 → 🟠 순)의 항목부터 `후순위`로 옮긴다. 개수를 채우려고 항목을 지어내지 않는다 — 없으면 `덜어낼 항목 없음 — <근거>`.
   - 덜어내지 않는 것: team-review Critical Findings 대응, 보안·개인정보·법적 요구, 트립와이어 `#### 계측 작업`. 문제(P)에 직접 묶이지 않아도 남긴다.
2. **결정자 판정** — Context Map 이해관계자 표에서 채택을 결정하는 사람(돈을 내거나 승인하는 역할, 없으면 요청자 본인)의 자리에서 계획을 읽고 `채택` / `조건부 채택` / `반려`와 근거를 한 단락으로 적는다. 근거는 그 사람이 보는 것으로 한정한다 — 성공 기준이 충족되는가, 기한·비용이 맞는가, 남는 위험을 감수할 만한가. `조건부`·`반려` 사유가 계획 수정으로 풀리면 `plan.md`를 고치고 무엇을 고쳤는지 적는다. 사용자만 정할 수 있는 사유는 아래 정지 조건에 해당할 때만 묻고, 아니면 미결로 기록한 채 진행한다. 이 판정은 AI의 추정이며 실제 승인을 대신하지 않는다.
3. **원문 판정** — `spec.md`에 `## 원문 대조`가 있으면 행마다 계획 기준으로 `반영`/`부분 반영`/`제외`/`미결` 중
   하나를 그 표의 판정 칸에 적는다. `제외`는 사용자가 정한 행에만 쓴다. 1번에서 덜어낸 항목에 대응하는 원문 행은
   `미결`로 두고 권장안 `제외 — <이유>`·정할 사람 사용자를 적으며, `만들지 않을 것`의 그 항목에 `사용자 확인 대기 — SRC-<n>`을
   붙인다(원문은 사용자가 요구사항으로 지정한 것이라 AI가 범위에서 뺄 수 없다). 이것만으로 멈추지 않고 Step 24에 올린다.
   `부분 반영`은 남은 부분을, `미결`은 권장안과 정할 사람을 적는다. 전달 방식·수신 대상·조회 권한처럼 사용 결과가
   갈리는 미결은 아래 정지 조건에 해당할 때만 묻고, 아니면 그 행을 맡을 섹션에 남긴 채 진행한다. 판정 기준은
   [acceptance-checklist-guide.md](acceptance-checklist-guide.md) `원문 대조`.

사업 타당성 자체("만들어야 하나")는 여기서 다루지 않는다 — `/athena`가 맡는다.

Stop here only when:
- the user explicitly asked for a plan review gate before detailed design
- the external reviews expose an unresolved critical contradiction
- the remaining decision would materially change architecture, data model, security boundary, UX flow, rollout strategy, or compliance handling

When stopping is required, ask one plain-text question that names the blocking decision and the recommended default.

---

## Phase 5: Design

DB 스키마, API, 공정 도면, 섹션을 모두 도메인사전 v3에 따라 작성하는 단계.

### 16. Generate Database Schema

See [schema-design-guide.md](schema-design-guide.md)

**Inputs:** `domain-process-analysis.md` + `domain-technical-analysis.md` + `plan.md`
**Output:** `<planning_dir>/db-schema.md` (ERD + DDL + Design Rationale + Index Strategy)
**Process:** DB 감지 → 엔티티 추출 → 관계 분석 → DB 특성 반영 → 정규화 → ERD/DDL/인덱스

DB가 없는 프로젝트(CLI, 라이브러리, 정적사이트)는 자동 건너뜀.

신뢰성 계약이 적용된 기능은 `spec.md`의 업무 규칙을 `db-schema.md`의 제약·원자성 경계와
다음 단계 `api-spec.md`의 요청 식별·재시도/결과 조회 계약에 연결합니다. 여러 시스템이 관여하면
부분 성공의 복구 책임과 관측 가능한 완료 조건을 기존 설계에 적고, 해당 섹션의 `Module Contract`가
그 정본을 참조하게 합니다. 처리 방식과 저장소 선택은 실제 요구와 기존 구조에 근거합니다.

### 17. Generate API Specification

See [api-spec-guide.md](api-spec-guide.md)

**Inputs:** `plan.md` + `db-schema.md` + 화면 재료(`spec.md` 시스템 역할 표의 `화면` 열, `personas-and-journeys.md` 터치포인트, `design-system.md`, `research.md` 메뉴 구조 중 있는 것)
**Output:** `<planning_dir>/api-spec.md` (Conventions + Screen Data Requirements + Endpoints + Summary)
**Process:** 화면 데이터 요구 표 → 엔드포인트 도출(DB CRUD + 화면이 쓰는 조인·집계 조회) → Conventions 적용(목록 페이지네이션·정렬 허용 컬럼, 공통 에러 형식) → 목록 필터·정렬 컬럼(서버 고정 조건 포함)을 `db-schema.md` 인덱스 표·DDL에 backfill → 화면↔API 대응 검사

DB 테이블에서만 엔드포인트를 뽑으면 화면이 쓰는 데이터가 빠져 구현 중 백엔드를 다시 만들게 되므로, 화면 요구 표를 먼저 씁니다. 재료에 없는 화면은 지어내지 않습니다.
각 엔드포인트에 Method + Path, Request/Response 스키마, Auth(방식 + **허용 역할 목록**), Frontend Caller를 적습니다. 목록에는 Pagination·Sort·Filter·Index를, 업무 수치와 기간 조회에는 집계 기준과 조회 한도를 포함합니다.
UI가 없는 API 서버는 화면 표를 `NOT APPLICABLE: no UI`로 두고 소비자별 호출 시나리오로 대체합니다.
역할이 둘 이상이면 Authentication에 Roles 표를 두고 Summary 표에도 허용 역할 열을 포함합니다. 역할명은 `spec.md`의 시스템 역할 표(Role Inventory) 역할 ID를 그대로 씁니다.
API 없는 프로젝트(정적사이트, CLI)는 자동 건너뜀. 에이전트 작업에 필요한 엔드포인트는 Step 17A가 이 문서로 역반영합니다(Frontend Caller `mcp`).

### 17A. Generate MCP Specification

See [mcp-spec-guide.md](mcp-spec-guide.md)

**Inputs:** `plan.md` + `spec.md` + `interview.md`의 에이전트 사용 사례(없으면 `api-spec.md` 화면 액션·`personas-and-journeys.md` 여정에서 파생) + `api-spec.md`(있으면) + `db-schema.md`
**Output:** `<planning_dir>/mcp-spec.md` (Server + Conventions + Agent Task Requirements + Internal Commands + Tools + Summary)
**Process:** 에이전트 작업 요구 표 → 서버 구성(전송·프로세스·인증·호출 한도·기록) → 감쌀 대상 확인(REST면 엔드포인트, 없으면 UI와 함께 쓰는 내부 명령; 모자란 엔드포인트·인덱스는 `api-spec.md`·`db-schema.md`에 backfill) → 도구 정의(노출 기본 꺼짐) → 대응 검사

웹·서버·로컬 프로그램은 사람이 화면으로 하는 일을 에이전트도 도구로 할 수 있게 MCP를 함께 둡니다. 그래서 HTTP API가 있을 때만 생기는 `api-spec.md`와 분리해 거의 항상 생성하고, 라이브러리·정적 사이트이거나 MCP를 넣지 않기로 했으면 `NOT APPLICABLE: no MCP — <사유>`를 씁니다. REST가 있으면 도구 블록은 엔드포인트를 이름·파라미터 이름으로 참조만 하고 스키마를 복사하지 않습니다. 화면에서 뽑은 엔드포인트만으로 도구를 정하면 에이전트에게 필요한 검색·작업 단위 도구가 빠지므로 에이전트 작업 요구 표가 별도 입력입니다.

### 18. Generate Process Flow Diagrams (공정 도면) — MANDATORY

See [flow-diagrams-guide.md](flow-diagrams-guide.md)

> **⚠️ 이 단계는 건너뛸 수 없습니다.** 공정 도면이 없으면 포세이돈이 기준선 없이 시공하게 됩니다.

Step 18 진입 시 SKILL.md의 내부 모듈 해석 규칙으로 `flow-verifier`와 `mermaid-diagrams`의 정확한 `SKILL.md`를
모두 읽습니다. plan 모드와 Mermaid 문법 계약을 직접 적용하며 등록 스킬이나 slash command를
호출하지 않습니다. 둘 중 하나라도 읽지 못하면 Step 18은 `BLOCKED`이고 Step 19로 진행하지 않습니다.

`plan.md` + `api-spec.md` + `domain-process-analysis.md`에서 핵심 프로세스 추출 → Mermaid 다이어그램 작성.
각 프로세스를 별도 `artifact-writer` 작업으로 생성 → `<planning_dir>/flow-diagrams/{process-name}.mmd`에 저장. Main/Lead만 `flow-diagrams/index.md`를 작성합니다.

**타입 3종** (가이드 1-2 참조) — flowchart는 기본, 나머지 둘은 조건 충족 시 추가:

| 타입 | 조건 |
|------|------|
| `flowchart` | 모든 완결 흐름 (기본, 필수) |
| `stateDiagram-v2` | 명시적·암묵적 상태 식별 + 전이 3개 이상 |
| `sequenceDiagram` | 에코시스템 맵에 외부 시스템 + 호출 순서가 설계에 영향 |

**역할 레인** — 관여 역할이 둘 이상인 flowchart는 `subgraph {역할명}`으로 레인을 나누고, 권한 분기와 거부 경로(숨김/비활성/읽기전용/403/404 위장)를 종료 노드까지 그립니다. 역할명은 `spec.md`의 시스템 역할 표(Role Inventory) 역할 ID를 그대로 쓰며 여기서 새로 만들지 않습니다.

**출력:** `{process-name}.mmd` 파일들 + `flow-diagrams/index.md` (타입·역할 레인·미생성 타입 사유 포함)

### 19. Create Section Index

**⚠️ GATE CHECK:** `flow-verifier`와 `mermaid-diagrams` 상태가 모두 `LOADED`이고
`flow-diagrams/index.md`가 존재하는지 확인 → 아니면 Step 18로 돌아가거나 `BLOCKED` 보고.

See [section-index.md](section-index.md)

Read `plan.md`. Identify natural section boundaries → create `<planning_dir>/sections/index.md`.
**CRITICAL:** index.md MUST start with a SECTION_MANIFEST block.

**경계 규칙** — 섹션은 **기능 수직 분할**이 기본입니다. 한 섹션이 그 기능의 데이터·API·화면·테스트를
모두 소유해야 나중에 기능 하나를 열어서 고칠 수 있습니다. 레이어 분할(`api-layer`, `frontend`)은
기능을 흩뿌리므로 금지하고, 기존 코드베이스가 이미 레이어로 강제된 경우에만 사유와 함께 허용합니다.
공유 기반 섹션은 둘 이상의 기능 섹션이 실제로 공유하는 것만 만들고 `Shared Foundation Rationale`에
공유 섹션 목록을 기록합니다. `spec.md` 시스템 역할 표에서 `화면` 열이 '별도 화면'인 역할은 독립 섹션입니다.

**Harness** — index.md에 `## Harness` 절로 런타임 조립 지점을 기록합니다. 의존성 그래프는 빌드
순서이고 하네스는 조립이라 서로 다릅니다. **기존 조립 지점(라우터·DI 컨테이너·플러그인 레지스트리·
이벤트 버스)을 먼저 찾아 사용**하고, 없을 때만 새로 만들되 근거를 남깁니다. 각 기능 섹션은 정확히
하나의 조립 지점에 등록합니다. 조립 지점이 없는 프로젝트는 `NOT APPLICABLE: single composition point`.

**CPS Backfill:** SECTION_MANIFEST 생성 후, 반드시:
1. **에코시스템 커버리지 체크** — spec.md의 Context Map → 에코시스템 맵의 모든 시스템이 섹션에서 커버되는지 확인. See [section-index.md](section-index.md) Ecosystem Coverage Check.
2. **spec.md backfill** — Context Map의 '관련 섹션' 열과 Problem Statement의 '해결 섹션' 열을 실제 섹션명으로 업데이트.

---
