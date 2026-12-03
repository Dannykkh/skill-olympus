---
name: zephermine
description: >
  Creates a persisted, sectionized implementation artifact suite through research, stakeholder interviews,
  domain analysis, database and API design, and multi-LLM review. Use for feature or product plans consumed by
  downstream implementation and QA. Prefer lightweight native plan/interview workflows for small tasks; on
  Antigravity those are /plan and /grill-me. /zephermine로 실행. Also known as 젭마인, 제퍼마인, 제퍼미네.
---

# Zephermine

> **Zephyr**(제퍼: 산들바람/서풍, 부드럽고 빠른 흐름) + **Minerva**(미네르바: 지혜·전략·판단)의 합성어.
> 바람처럼 가볍고 빠르게 상황을 읽고, 미네르바처럼 논리적으로 설계해 실행 가능한 계획으로 만드는 능력을 뜻합니다.
> [softaworks/gepetto](https://github.com/softaworks/gepetto) 스킬을 벤치마킹하여 커스터마이징한 버전입니다.

Orchestrates a multi-step planning process: Research → Interview → Spec Synthesis → Team Analysis → Plan → External Review → Sections → Verify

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

**Check if user provided @file at invocation AND it's a spec file (ends with `.md`).**

**경로가 제공된 경우:** 그대로 사용

**경로가 없는 경우:** 사용자 대화에서 주제를 추론하여 자동 경로 생성 후 바로 진행:
1. 대화 컨텍스트에서 기능/프로젝트명 추출 (예: "UI 재설계" → `ui-redesign`)
2. 기본 경로 패턴: `docs/plan/{feature-name}/spec.md`
3. 사용자에게 경로만 간단히 확인:
   ```
   계획 경로: docs/plan/ui-redesign/spec.md
   이 경로로 진행합니다. (변경하려면 알려주세요)
   ```
4. **확인을 기다리지 않고 바로 다음 단계 진행** (사용자가 변경 요청하면 그때 수정)

**주제를 추론할 수 없는 경우에만** 간단히 질문:
```
어떤 기능을 계획할까요? (예: "로그인 리팩토링", "결제 시스템")
```

**요구사항 원문이 지정된 경우:** 사용자가 PPT·PDF·DOCX·이미지·기존 기획서를 요구사항의 기준으로 지정하면 확장자와
관계없이(`.md` 기획서도) 그 파일을 spec 경로로 쓰지 않고 **원문**으로 받습니다. spec 경로는 위의 경로가 없는 경우
규칙으로 따로 정합니다 — 원문을 spec으로 쓰면 Step 8 합성이 원문을 고쳐 쓰고 `SRC` 행이 생기지 않습니다. 경로를 Step 4 입력 목록에 두고, 이후 대화에서 추가된 요구도 같은 원문
대조 표에 넣습니다([acceptance-checklist-guide.md](references/acceptance-checklist-guide.md) `원문 대조`).

### 3. Setup Planning Session

Determine session state by checking existing files:

1. Set `planning_dir` = parent directory of the spec file
2. **If `planning_dir` doesn't exist, create it automatically**
3. **Archive 기존 산출물** — `planning_dir`이 이미 존재하고 **spec.md가 있는 완료된 계획**이면:
   ```
   a. {planning_dir}/archive/ 디렉토리 생성 (없으면)
   b. 기존 파일 전체 → {planning_dir}/archive/{YYYY-MM-DD-HHMM}/ 로 이동 (Bash mv)
      - archive/ 폴더 자체는 이동하지 않음
   c. planning_dir을 클린 상태로 시작
   ```
   **resume 모드일 때는 archive 하지 않음** — 이어서 작업할 때는 기존 파일을 유지.
   사용자가 "새로 시작"이라고 명시하거나, 모든 단계가 완료된 상태에서 재실행할 때만 archive.
4. Set `initial_file` = the spec file path
5. If spec file doesn't exist, create an empty template:
   ```markdown
   # Feature Spec

   ## Overview
   [Describe what you want to build]

   ## Requirements
   - [Requirement 1]
   - [Requirement 2]
   ```
6. Scan for existing planning files (research-decision.md, research.md, research/, unknowns.md, interview.md, spec.md, team-review.md, domain-dictionary-delta.md, plan.md, api-spec.md, mcp-spec.md, db-schema.md, integration-notes.md, design-system.md, operation-scenarios.md, qa-scenarios.md, checklist.md, team-reviews/, reviews/, flow-diagrams/, sections/)

   > 마스터 사전(`docs/domain-dictionary.md`)은 프로젝트 단일이므로 planning_dir 스캔에서 제외. planning_dir에는 변경 이력 델타만 보관.

7. **Import upstream artifacts** — 사전 파이프라인 산출물이 있으면 컨텍스트로 로드:
   - `docs/athena/*.md` (excluding archive/) → Athena Go/No-Go 판정, 스코프 조정, MVP 범위
   - `docs/hermes/*.md` (excluding archive/) → Hermes 사업 분석 (BMC, TAM/SAM, GTM)
   - 있으면: interview-protocol.md Phase C의 기정 사실(given context)로 활용, 사업 관련 질문 생략
   - 없으면: 무시하고 정상 진행

8. Determine mode and resume point:

| Files Found | Mode | Resume From |
|-------------|------|-------------|
| None | new | Step 4 |
| research-decision.md only | resume | Step 5 or Step 5A (depending on selected research) |
| research/ partial files only | resume | Step 5 (finish/merge research) |
| research.md only | resume | Step 5A (blindspot pass) |
| research + unknowns | resume | Step 6 (interview or inferred interview) |
| research + unknowns + interview | resume | Step 8 (spec synthesis) |
| + spec | resume | Step 9 (persona) |
| + personas-and-journeys.md | resume | Step 10 (team analysis) |
| + team-review.md | resume | Step 12 (plan) |
| + plan | resume | Step 13 (external review) |
| + reviews | resume | Step 14 (integrate) |
| + integration-notes | resume | Step 15 (integrated plan checkpoint) |
| + db-schema.md | resume | Step 17 (API spec) |
| + api-spec.md | resume | Step 17A (MCP spec) |
| + mcp-spec.md | resume | Step 18 (flow diagrams) |
| + flow-diagrams/ | resume | Step 19 (section index) |
| + sections/index.md | resume | Step 20 (write sections) |
| all sections complete | resume | Step 22 (operation scenarios) |
| + qa-scenarios.md | resume | Step 22A (acceptance checklist) |
| + checklist.md | resume | Step 23 (final status) |

**도메인사전 Resume 보정 규칙** (위 테이블과 별도, Resume 시 항상 점검):

| 조건 | 처리 |
|------|------|
| spec.md 있고 `docs/domain-dictionary.md` 없음 | Step 8 끝부산물(사전 v1 생성)을 먼저 실행한 후 정해진 Resume Step으로 진행 |
| team-review.md 있고 사전이 v1에 머무름 (Dictionary Updates 미반영) | Step 10 끝부산물(사전 v2 자동 병합)을 먼저 실행 |
| plan.md 있고 사전이 v3 미확정 (`<planning_dir>/domain-dictionary-delta.md`에 v2→v3 항목 없음) | Step 11 끝부산물(사전 v3 최종화)을 먼저 실행 — 충돌만 확인 |

**판정 방법**: `<planning_dir>/domain-dictionary-delta.md`의 `## v1 → v2`, `## v2 → v3` 섹션 존재 여부로 진행 단계 추정. 델타가 없으면 마스터 사전이 어떤 버전인지 모르므로 안전하게 v1부터 다시 실행.

이 보정은 사용자가 Resume할 때 사전이 누락된 채로 다음 Phase가 진행되는 것을 막습니다.
Resume에서 Step 8/10/11의 사전 부산물을 보정하기 전에도 전역 카탈로그에서
`domain-dictionary` 모듈을 다시 해석합니다. 이전 세션이 기록한 경로나 런타임 등록 상태를
그대로 신뢰하지 않으며, 모듈을 읽지 못하면 보정 Step을 `BLOCKED`로 둡니다.

9. Create or update the current runtime's task ledger from the detected state. Use a native task-list tool only
   when the runtime exposes one; otherwise record the remaining steps in the planning index and continue without
   inventing a vendor-specific tool call.

Print status:
```
Planning directory: {planning_dir}
Mode: {mode}
```

If resuming:
```
Resuming from step {N}
To start fresh, delete the planning directory files.
```

---

## Logging Format

```
═══════════════════════════════════════════════════════════════
STEP {N}/26: {STEP_NAME}
═══════════════════════════════════════════════════════════════
{details}
Step {N} complete: {summary}
───────────────────────────────────────────────────────────────
```

---

## Question Tool Compatibility

Question tools differ by CLI. To avoid `Invalid tool parameters`, use plain text numbered questions by default.

- Use structured question tools only for short bounded choices.
- Structured calls must use max 3 questions per call, and each question should have 2-3 short options.
- Do not send open-ended interview prompts through a structured question tool.
- Do not use structured multi-selection fields unless the current CLI explicitly supports them. Otherwise, show a numbered checklist and ask the user to answer with multiple numbers.
- If a structured question tool fails once, immediately fall back to plain text and do not retry the same payload.

Default no-stop policy:

- Investigate the spec, codebase, research, and existing decisions before asking. General domain knowledge and technical choices belong to bounded AI research and expert synthesis; cite evidence and keep assumptions distinct from facts.
- Present the research conclusion, recommended direction, reason, and material trade-off first. Ask only for an unresolved private fact or consequential choice that the user must supply, rather than asking them to design the solution.
- If the question is non-blocking, choose the conservative default, mark it as `[inferred]` in the relevant artifact, and continue.
- Put non-blocking uncertainty in `unknowns.md`, `interview.md`, `integration-notes.md`, or the final Open Questions section instead of stopping the workflow.
- Reuse answers and authorization across steps and resume. The question budget and handling of unanswered blockers live in [interview-protocol.md](references/interview-protocol.md#technique); Step 11 and Soft Gates do not start a new interview or approval round.
- A missing reply is not approval. If required authorization or a critical private fact is unavailable, defer only the dependent decision/work and continue independent planning; never invent the fact to complete the plan.

This applies most strongly to Step 6 critical unknowns, Step 11 unresolved domain/dictionary conflicts, and Step 15 only when the user explicitly requested a review gate.

---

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
   `~/.gemini/antigravity-cli/SKILLS-CATALOG.md`. 모듈명과 정확히 일치하는 행이 **하나일 때만** 그 행의
   `읽을 경로`에 적힌 절대 `SKILL.md`를 그대로 읽습니다. 행이 없거나 중복이면 fail-closed입니다.
   기본 경로가 보통 `.olympus/source-skills` 아래여도 경로를 조합하거나 추측하지 않습니다.
4. `module_root`는 읽은 `SKILL.md`의 부모 디렉터리입니다. 모듈이 지시하는
   `references/`, `scripts/`, `commands/`는 모두 이 루트에서만 해석합니다.
5. 모듈은 소비 단계에 도달했을 때만 지연 로드합니다. Step 8/10/11은
   `domain_dictionary_root`, Step 18은 `flow_verifier_root`와 `mermaid_diagrams_root`를
   사용합니다. UI design-system 분기에서만 `frontend_design_root`를 사용합니다.
   아래 신뢰성 설계 조건에 해당할 때만 `code_reviewer_root`의
   `references/reliability-contract.md`를 읽습니다. 이 참조를 읽는 것으로 코드 리뷰 전체를 시작하지 않습니다.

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

26단계는 **6 Phase**로 그룹화됩니다. `5A. Blindspot Pass`는 Step 5와 6 사이의 보조 단계이며, 기존 Step 번호는 변경하지 않습니다. Phase는 단순 라벨이며 다른 스킬이 "Phase X 후 호출"로 참조할 때 사용합니다.

| Phase | Step | 핵심 산출물 |
|-------|------|-------------|
| **Phase 1: Discovery** | 4-7 | research-decision.md, research.md, unknowns.md, interview.md |
| **Phase 2: Spec** | 8-9 | spec.md, personas-and-journeys.md, **docs/domain-dictionary.md v1** |
| **Phase 3: Domain** | 10-11 | team-review.md, **docs/domain-dictionary.md v3**, domain-dictionary-delta.md |
| **Phase 4: Plan** | 12-15 | plan.md, integration-notes.md |
| **Phase 5: Design** | 16-19 | db-schema.md, api-spec.md, mcp-spec.md, flow-diagrams/, sections/ |
| **Phase 6: Validation** | 20-26 | section-*.md, operation-scenarios.md, qa-scenarios.md, checklist.md |

**도메인사전은 Step이 아니라 Step의 부산물입니다.** Step 8 끝에서 v1 초안, Step 10 끝에서 전문가 입력으로 v2 자동 병합, Step 11 끝에서 충돌만 확인하고 v3 확정. 별도 단계가 추가되지 않으며, 각 Step 본문 끝의 평범한 단락으로 처리됩니다.

---

## Phase 1: Discovery

리서치와 인터뷰로 도메인을 파악하는 단계.

### 4. Research Decision

See [research-protocol.md](references/research-protocol.md).

1. Read the spec file
   - 요구사항 원문이 지정됐으면 원문을 슬라이드·페이지·절 순서대로 읽고, 누가·언제·무슨 행동·어떤 결과를 한 행으로
     spec 파일의 `## 원문 대조` 표에 옮깁니다. 읽지 못한 부분은 위치와 이유를 적은 `미결` 행으로 남깁니다
     ([acceptance-checklist-guide.md](references/acceptance-checklist-guide.md) `원문 대조`). 판정 칸은 Step 15에서 채웁니다.
2. Extract potential research topics (technologies, patterns, integrations)
3. Auto-select research scope from the spec, local repo, and risk level. 원문이나 대화가 신규 제품의 메뉴·업무 흐름을
   정하면 사내 앱이어도 동종 제품 흐름 조사 조건에 해당합니다([research-protocol.md](references/research-protocol.md) 4.6)
4. Ask only if the research choice changes scope/cost/compliance and no conservative default exists
5. Record selected and skipped research types in `<planning_dir>/research-decision.md`, and list the designated requirement sources under its `## Requirement Sources` (`없음` when none)

### 5. Execute Research

See [research-protocol.md](references/research-protocol.md).

Based on decisions from step 4, launch bounded `artifact-writer` work items:
- **Codebase:** one writer → `<planning_dir>/research/codebase.md` — **요청 기능이 이미 구현됐는지 먼저 확인**(`codemap/index.md` → 핵심어 grep → README/docs). 이미 있으면 신규 설계가 아니라 *개선*으로 분류해 spec/plan 머리에 "기존: {위치}/{경계}" 명시(재구현 방지).
- **GitHub/Web/Academic/Competitor:** one writer and one unique file per research type under `<planning_dir>/research/`; use web search only where available
- **Concurrency cap:** max 2 research work items at a time; if `API Error: Overloaded`/rate limit occurs, retry the failed item once with concurrency 1 and half budget

Writers return only 1-2 line summaries. Main/Lead combines `<planning_dir>/research/*.md` → `<planning_dir>/research.md`.

Skip Step 5 only when Step 4 auto-selection finds no useful research target. Record that decision in `research-decision.md`.

### 5A. Blindspot Pass

Before the interview, convert research findings into an unknowns map. Write `<planning_dir>/unknowns.md` with:

- Known knowns: explicit requirements already stated by the user or discovered in existing code/docs
- Known unknowns: decisions the user has not made yet
- Unknown knowns: likely implicit preferences, conventions, taste, or "obvious once seen" expectations
- Unknown unknowns: risks, hidden dependencies, edge cases, domain assumptions, or validation gaps the user may not know to ask about
- Architecture-changing questions: 3-7 questions where the answer could change data models, APIs, security boundaries, UX flow, or rollout strategy

These are investigation candidates, not a questionnaire. Resolve what code, documents, and bounded research can answer; retain only user-owned decisions for Step 6. Note a prerequisite decision when one answer would make later questions irrelevant. If there are no critical blockers, record the recommended direction with its evidence and inferred assumptions, then continue without a live interview.

### 6. Detailed Interview

See [interview-protocol.md](references/interview-protocol.md)

Run in main context. Informed by: initial spec + research findings + `unknowns.md`. Use the Question Tool Compatibility and Default no-stop policy above.

### 7. Save Interview Transcript

Write Q&A or inferred assumptions to `<planning_dir>/interview.md`. Include Soft Gate summaries even when no live questions were asked.

---

## Phase 2: Spec

Spec과 Persona를 합성하고, 도메인사전 v1 초안을 자동 생성하는 단계.

### 8. Write Initial Spec (Spec Synthesis)

Combine into `<planning_dir>/spec.md`:
- Initial input + research findings + interview answers + Test Scenarios

**조건부 포함: 원문 대조** — Step 4에서 만든 `## 원문 대조` 표를 지우거나 요약하지 않고 유지하며, 인터뷰·대화에서
추가된 요구를 출처 `대화 <날짜 시각>`의 새 `SRC` 행으로 더합니다. 원문이 지정되지 않았으면 이 절을 두지 않습니다.
동종 제품 흐름 조사를 했으면 확인한 흐름이 어떤 요구·설계 결정을 채택·변경·제외했는지 `research.md`
`### 설계 영향`에 적습니다(research-protocol 5.7).

공개 사업·서비스 사이트는 대상 방문자·제공 가치·주요 전환·필요 페이지와 범위를 기존 요구사항에
연결합니다. 실제 가격/조건·실적·후기·브랜드 사실은 출처·미확인 상태를 보존하고, 페이지별 행동의
목적지·완료/실패 조건을 정의합니다. 검색·개인정보·운영 도메인·출시 검증은 요청되거나 확인된
요구만 AC·QA로 연결합니다. 아프로디테가 경험·카피·화면을, 구현 파이프라인이 기능 연결을
담당하도록 경계를 섹션에 남깁니다. 소개·후기·블로그·단일 HTML·고정 CTA를 공통 필수로 만들지 않습니다.

쓰기의 재시도·경합, 외부 처리와 저장의 부분 성공, 메시지 재전달 또는 데이터 불일치가 관련되면
위 resolver로 `code-reviewer`의 `references/reliability-contract.md`를 읽습니다. `spec.md`의 기존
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
See [design-system-guide.md](references/design-system-guide.md)
UI 분기에 진입하면 위 resolver로 `frontend-design`을 지연 해석해 `frontend_design_root`를 만들고,
가이드가 지정한 blacklist reference를 그 루트에서 읽습니다. `<planning_dir>/design-system.md` 생성.
UI/프론트엔드가 없는 프로젝트는 `NOT APPLICABLE`로 기록합니다.

**필수 포함: Test Scenarios 섹션** — 각 주요 기능마다 정상/에러/엣지 케이스.
See [test-scenario-guide.md](references/test-scenario-guide.md)

**Step 8 끝부산물 — 도메인사전 v1 초안 생성** (사용자 개입 없음):
spec.md 작성 직후 위 resolver로 `domain-dictionary` 행의 정확한 `SKILL.md`를 읽고,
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

See [persona-journey-guide.md](references/persona-journey-guide.md)

인터뷰와 리서치 결과를 기반으로 페르소나(2~4개)와 여정맵 생성.
UI/프론트엔드가 없는 프로젝트는 자동 건너뜀.

**출력:** `<planning_dir>/personas-and-journeys.md`

---

## Phase 3: Domain

전문가 분석으로 도메인을 깊이 이해하고, 사전을 v3까지 확정하는 단계.

### 10. Multi-Expert Team Analysis

See [team-review-protocol.md](references/team-review-protocol.md)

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

**도메인사전 컨텍스트 주입:** 6명 전문가 모두에게 Step 8에서 생성된 사전 v1을 컨텍스트로 전달합니다. 전문가들은 같은 어휘로 분석하며, 분석 중 발견한 신규 용어/정의 다듬음/모호성을 결과물 끝 `## Dictionary Updates` 섹션에 기록합니다. 자세한 프롬프트는 [team-review-protocol.md](references/team-review-protocol.md) 참조.

Results → `<planning_dir>/team-reviews/` (개별 6개) + `<planning_dir>/team-review.md` (통합).

**Step 10 끝부산물 — 도메인사전 v2 자동 병합** (사용자 개입 없음):
Step 8에서 읽은 `domain-dictionary` 계약을 유지한 상태에서 6개 전문가의
`## Dictionary Updates` 섹션을 추출하여 v1 → v2로 자동 병합. ADD(신규 추가)/REFINE(정의 다듬음)/MERGE(동의어 통합)는 자동 적용, CONFLICT(전문가 간 의견 갈림)는 자동 병합하지 않고 Step 11로 미룸. 갱신 대상: `docs/domain-dictionary.md` + `<planning_dir>/domain-dictionary-delta.md`.

### 11. Domain Conflict Resolution and Dictionary Finalization

See [domain-confirmation-guide.md](references/domain-confirmation-guide.md)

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

사용자가 제안한 구조와 현장 가설을 후보의 입력으로 보존합니다. AI 기능은 [tripwire-guide.md](references/tripwire-guide.md)의 `처리 경계와 평가 재현성`에 따라 코드로 확정할 처리와 모델 추론을 나누고 검증 방법을 정합니다. 후보 점수는 선택을 돕는 판단이며 실측 성능으로 보고하지 않습니다.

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
See [tripwire-guide.md](references/tripwire-guide.md)

### 13. External Review

See [external-review.md](references/external-review.md)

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
   [acceptance-checklist-guide.md](references/acceptance-checklist-guide.md) `원문 대조`.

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

See [schema-design-guide.md](references/schema-design-guide.md)

**Inputs:** `domain-process-analysis.md` + `domain-technical-analysis.md` + `plan.md`
**Output:** `<planning_dir>/db-schema.md` (ERD + DDL + Design Rationale + Index Strategy)
**Process:** DB 감지 → 엔티티 추출 → 관계 분석 → DB 특성 반영 → 정규화 → ERD/DDL/인덱스

DB가 없는 프로젝트(CLI, 라이브러리, 정적사이트)는 자동 건너뜀.

신뢰성 계약이 적용된 기능은 `spec.md`의 업무 규칙을 `db-schema.md`의 제약·원자성 경계와
다음 단계 `api-spec.md`의 요청 식별·재시도/결과 조회 계약에 연결합니다. 여러 시스템이 관여하면
부분 성공의 복구 책임과 관측 가능한 완료 조건을 기존 설계에 적고, 해당 섹션의 `Module Contract`가
그 정본을 참조하게 합니다. 처리 방식과 저장소 선택은 실제 요구와 기존 구조에 근거합니다.

### 17. Generate API Specification

See [api-spec-guide.md](references/api-spec-guide.md)

**Inputs:** `plan.md` + `db-schema.md` + 화면 재료(`spec.md` 시스템 역할 표의 `화면` 열, `personas-and-journeys.md` 터치포인트, `design-system.md`, `research.md` 메뉴 구조 중 있는 것)
**Output:** `<planning_dir>/api-spec.md` (Conventions + Screen Data Requirements + Endpoints + Summary)
**Process:** 화면 데이터 요구 표 → 엔드포인트 도출(DB CRUD + 화면이 쓰는 조인·집계 조회) → Conventions 적용(목록 페이지네이션·정렬 허용 컬럼, 공통 에러 형식) → 목록 필터·정렬 컬럼(서버 고정 조건 포함)을 `db-schema.md` 인덱스 표·DDL에 backfill → 화면↔API 대응 검사

DB 테이블에서만 엔드포인트를 뽑으면 화면이 쓰는 데이터가 빠져 구현 중 백엔드를 다시 만들게 되므로, 화면 요구 표를 먼저 씁니다. 재료에 없는 화면은 지어내지 않습니다.
각 엔드포인트: Method + Path, Request/Response 스키마, Auth(방식 + **허용 역할 목록**), Frontend Caller, 목록이면 Pagination·Sort·Filter·Index 포함.
UI가 없는 API 서버는 화면 표를 `NOT APPLICABLE: no UI`로 두고 소비자별 호출 시나리오로 대체합니다.
역할이 둘 이상이면 Authentication에 Roles 표를 두고 Summary 표에도 허용 역할 열을 포함합니다. 역할명은 `spec.md`의 시스템 역할 표(Role Inventory) 역할 ID를 그대로 씁니다.
API 없는 프로젝트(정적사이트, CLI)는 자동 건너뜀. 에이전트 작업에 필요한 엔드포인트는 Step 17A가 이 문서로 역반영합니다(Frontend Caller `mcp`).

### 17A. Generate MCP Specification

See [mcp-spec-guide.md](references/mcp-spec-guide.md)

**Inputs:** `plan.md` + `spec.md` + `interview.md`의 에이전트 사용 사례(없으면 `api-spec.md` 화면 액션·`personas-and-journeys.md` 여정에서 파생) + `api-spec.md`(있으면) + `db-schema.md`
**Output:** `<planning_dir>/mcp-spec.md` (Server + Conventions + Agent Task Requirements + Internal Commands + Tools + Summary)
**Process:** 에이전트 작업 요구 표 → 서버 구성(전송·프로세스·인증·호출 한도·기록) → 감쌀 대상 확인(REST면 엔드포인트, 없으면 UI와 함께 쓰는 내부 명령; 모자란 엔드포인트·인덱스는 `api-spec.md`·`db-schema.md`에 backfill) → 도구 정의(노출 기본 꺼짐) → 대응 검사

웹·서버·로컬 프로그램은 사람이 화면으로 하는 일을 에이전트도 도구로 할 수 있게 MCP를 함께 둡니다. 그래서 HTTP API가 있을 때만 생기는 `api-spec.md`와 분리해 거의 항상 생성하고, 라이브러리·정적 사이트이거나 MCP를 넣지 않기로 했으면 `NOT APPLICABLE: no MCP — <사유>`를 씁니다. REST가 있으면 도구 블록은 엔드포인트를 이름·파라미터 이름으로 참조만 하고 스키마를 복사하지 않습니다. 화면에서 뽑은 엔드포인트만으로 도구를 정하면 에이전트에게 필요한 검색·작업 단위 도구가 빠지므로 에이전트 작업 요구 표가 별도 입력입니다.

### 18. Generate Process Flow Diagrams (공정 도면) — MANDATORY

See [flow-diagrams-guide.md](references/flow-diagrams-guide.md)

> **⚠️ 이 단계는 건너뛸 수 없습니다.** 공정 도면이 없으면 다이달로스(workpm)가 기준선 없이 시공하게 됩니다.

Step 18 진입 시 위 resolver로 `flow-verifier`와 `mermaid-diagrams`의 정확한 `SKILL.md`를
모두 읽습니다. plan 모드와 Mermaid 문법 계약을 직접 적용하며 등록 스킬이나 slash command를
호출하지 않습니다. 어느 모듈도 읽지 못하면 Step 18은 `BLOCKED`이고 Step 19로 진행하지 않습니다.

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

See [section-index.md](references/section-index.md)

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
1. **에코시스템 커버리지 체크** — spec.md의 Context Map → 에코시스템 맵의 모든 시스템이 섹션에서 커버되는지 확인. See [section-index.md](references/section-index.md) Ecosystem Coverage Check.
2. **spec.md backfill** — Context Map의 '관련 섹션' 열과 Problem Statement의 '해결 섹션' 열을 실제 섹션명으로 업데이트.

---

## Phase 6: Validation

섹션 파일 작성, 운영/QA 시나리오, 후속 스킬 발견, 최종 보고 단계.

### 20. Write Section Files — Parallel Artifact Writers

See [section-splitting.md](references/section-splitting.md)

1. Parse `sections/index.md`의 SECTION_MANIFEST
2. 의존성 레이어별로 섹션을 묶고, 한 번에 최대 3개 `artifact-writer` 작업만 병렬 실행. 각 writer는 할당된 섹션 파일 하나만 쓰기
3. `Overloaded`/timeout이 나면 실패한 섹션만 단일 writer 작업으로 재시도
4. 각 섹션 파일은 **완전 자립형** (Background, Requirements, Dependencies, **Module Contract**, Reference Libraries, Implementation, Test Scenarios, Implementation Strategy, Quality Gate, Risk & Rollback, Acceptance Criteria, Files 포함)
5. `Module Contract`는 Provides / Consumes / Owns / Composition Point를 채웁니다. Provides가 비면 모듈이 아니라 다른 섹션의 내부 작업이므로 합치고, Owns가 다른 섹션과 겹치면 공유 기반 섹션으로 올립니다
6. `spec.md`에 `## 원문 대조`가 있으면 섹션이 맡은 `SRC` 행을 Requirements에 원문 위치·문장과 함께 옮기고, 그 행을 확인하는 AC의 근거에 `SRC` ID를 적습니다. `미결` 행은 Requirements 머리에 권장안과 함께 표시해 구현자가 착수 전에 봅니다(`부분 반영` 행의 남은 `미결`·`검증 누락`도 같습니다)

Wait for each batch to complete before launching the next batch.

### 21. Generate Operation Scenarios — Artifact Writer

See [operation-qa-guide.md](references/operation-qa-guide.md)

**출력:** `<planning_dir>/operation-scenarios.md` (역할 정의 + **RBAC 매트릭스**(역할 x 리소스 x CRUD) + **거부 동작 표** + 메뉴별 시나리오 + E2E 시나리오 + 화면 흐름도)
역할이 1개뿐이거나 인증이 없으면 매트릭스와 거부 동작을 `NOT APPLICABLE: single role`로 기록합니다.
이 파일만 쓰는 `artifact-writer`로 실행하고, 위임 불가 시 메인 컨텍스트에서 순차 작성합니다.

### 22. Generate QA Scenarios Document — Artifact Writer

See [operation-qa-guide.md](references/operation-qa-guide.md)

**운영 시나리오를 기반으로** QA 테스트 케이스 생성 → `<planning_dir>/qa-scenarios.md`
(메뉴별 테스트 + E2E + 통합 테스트 + Summary)
이 파일만 쓰는 `artifact-writer`로 실행하고, 위임 불가 시 메인 컨텍스트에서 순차 작성합니다.

### 22A. Consolidate Acceptance Checklist

See [acceptance-checklist-guide.md](references/acceptance-checklist-guide.md)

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
  - 모순되는 AC 쌍(같은 대상·입력에 다른 기대 결과)이 없는지 — 있으면 설계 결정이므로 Step 15의 정지 규칙대로 권장 기본값을 붙인 한 문장 질문으로 정하고(질문할 수 없는 자동 실행이면 권장 기본값을 쓰고 기록), 진 쪽 AC는 `(삭제 — 사유)`로 남긴다
  - `qa-scenarios.md`의 `관련 AC`가 실재하는 ID인지 — 아니면 QA 쪽을 고친다(맞는 AC로 바꾸거나, 그 동작이 약속이어야 하면 섹션에 AC를 추가)
  - `## 추적 요약`의 문제→섹션이 spec.md Problem Statement '해결 섹션'과 어긋나면 spec을 backfill한다
  섹션이나 QA를 고쳤으면 `checklist.md`를 다시 만들고 무엇을 왜 고쳤는지 `integration-notes.md`에 기록한다
- **화면↔API 대응** — `api-spec.md`의 Screen Data Requirements 기준으로 모든 표시 데이터·액션이 엔드포인트에 대응하는지, 모든 엔드포인트에 Frontend Caller(또는 `external`/`webhook`/`batch`/`system`/`mcp`, 화면 재료가 빠지면 `TBD (화면 누락)` + 미결)가 있는지, 모든 목록 엔드포인트가 Pagination을 선언하고 필터·정렬 컬럼이 `db-schema.md` 인덱스 표에 있는지, 에러 응답이 공통 에러 형식인지. 빠진 것은 두 문서에 보완하고 `integration-notes.md`에 기록. 화면 표가 `NOT APPLICABLE: no UI`이면 Pagination·인덱스 검사만 수행
- **에이전트 작업↔도구 대응** — `mcp-spec.md`가 있으면 가이드의 대응 검사를 다시 돌린다: 모든 에이전트 작업이 도구에 대응, 모든 도구의 구성 대상이 `api-spec.md` 엔드포인트나 `## Internal Commands`에 실재, `api-spec.md` Summary `MCP Tool` 열↔`## Tools` 1:1, Frontend Caller `mcp`인 엔드포인트마다 도구 존재, DB·파일 직접 접근 도구 없음, 도구 권한 ⊆ 구성 대상 권한, `annotations`·호출 한도·감사 기록·모델용 에러 문구. 빠진 것은 해당 문서에 보완하고 `integration-notes.md`에 기록. `NOT APPLICABLE: no MCP`면 사유가 적혀 있는지만 확인
- **트립와이어** — `plan.md`의 `## 전략 선택` 아래 `### 트립와이어`가 [tripwire-guide.md](references/tripwire-guide.md)의 최소 구성(지표 2개 이상 중 `구현 중` 1개 이상, 계속 조건·중단 검토 조건 각 1개 이상)을 갖췄는지, `위험 가정:` 줄의 확인 섹션이 `sections/index.md`에서 의존성 없이 있는지, `구현 중` 지표의 계측 위치가 구현 하네스가 남기는 기록인지, 모든 지표에 계측 위치·판정 주기가 있는지, 같은 지표의 칸이 빈틈·겹침 없이 나뉘는지, 모든 수치에 `검증됨`/`가정 → 검증` 표시가 있는지, 조건 칸을 채운 지표마다 그 단계의 행동 행이 있고 수정 임계점 행에 범위 조정안이 있는지, AI 기능이 있으면 품질·비용·안전 지표가 각 1개 이상인지. `#### 계측 작업`의 W 항목이 해당 섹션 작업·AC로 옮겨졌는지. 빠진 것은 plan.md에 보완하고, 섹션에 AC를 더했으면 위 완료 기준 계약대로 `checklist.md`를 다시 만든 뒤 `integration-notes.md`에 기록
- **역산 점검** — `integration-notes.md`에 `## 역산 점검`(덜어내기 결과와 결정자 판정)이 있는지, 덜어낸 항목이 `spec.md` `만들지 않을 것`에 이유·다시 볼 조건과 함께 있는지, 덜어낸 항목이 섹션 작업·AC로 되살아나지 않았는지. 되살아났으면 그 섹션에서 빼거나, 필요해진 근거가 있으면 `만들지 않을 것`에서 지우고 사유를 `integration-notes.md`에 기록. 섹션을 고쳤으면 위 완료 기준 계약대로 `checklist.md`를 다시 만든다
- **원문 대조** — `research-decision.md` `## Requirement Sources`에 원문 경로가 있는데 `spec.md`에 `## 원문 대조` 표가 없으면 누락이므로 Step 4 방식으로 표를 만들고 Step 15 3번 원문 판정 → Step 20 6번 섹션 이관·AC 근거 → Step 22A 4번 원문 추적 순으로 다시 적용한다. 표가 있으면: 모든 행에 판정이 있는지, `반영`·`부분 반영` 행마다 근거에 그 `SRC`를 적은 AC가 1개 이상인지, 그 AC의 관찰 결과가 `받아야 할 결과`와 같은 대상·경로·시점인지(다른 결과로 대신하면 `부분 반영`으로 내리고 남은 부분을 적는다), 구현 계획은 있는데 결과를 관찰하는 AC가 없는 부분(`검증 누락`)이 있으면 지금은 설계 중이므로 그 섹션에 AC와 그 AC를 확인할 Test Scenarios 항목을 함께 더해 메우는지, `제외` 행에 사용자 결정의 시각·출처가 있고 `만들지 않을 것`에 같은 항목이 있는지(AI 덜어내기만 근거면 `미결`로 내린다), 섹션이 맡은 모든 `SRC` 행이 그 섹션 Requirements에 원문 위치·문장과 함께 옮겨졌는지(Step 20 6번), `미결` 행이 맡은 섹션 Requirements 머리에 표시됐거나 맡을 섹션이 없으면 `integration-notes.md`에 `미배정 원문`으로 기록됐는지(AI가 뺀 행은 `미배정 원문`이 아니라 `제외 확인 대기`로만 센다), AC도 제외 결정도 없는 행(누락)이 `제외`로 적히지 않았는지, `checklist.md` `## 원문 추적`이 spec 표와 일치하는지. 고친 것은 `integration-notes.md`에 기록하고, 섹션 AC를 고쳤으면 위 완료 기준 계약대로 `checklist.md`를 다시 만든다. 동종 제품 흐름 조사를 했으면 `research.md` `### 설계 영향`이 비어 있지 않은지(영향이 없으면 `영향 없음 — 이유`)도 본다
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
4. 이미 설치된 관련 스킬 + 새로 설치 가능한 스킬 목록 출력
5. 설치는 묻지 않고 권장 목록만 출력합니다. `npx skills add ...` 같은 전역 설치 명령은 사용자가 명시적으로 설치를 요청한 경우에만 실행합니다.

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
