# 세션·조사·인터뷰

각 단계에서 아래 해당 절을 읽고 단계명·번호는 [SKILL.md](../SKILL.md)의 순서를 따릅니다. 내부 모듈 경로·실패 처리·작업자 분업은 같은 파일의 공통 규칙을 적용합니다.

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
   사용자가 "새로 시작"이라고 명시하거나, 모든 단계가 완료된 상태에서 새 계획을 시작할 때만 archive.
   호출자가 같은 실행을 재개하면 설계 단계가 끝났어도 기존 계획·장부·상태 파일을 보존합니다.
4. Set `initial_file` = the spec file path
5. 새 계획에 spec 파일이 없으면 아래 템플릿을 만듭니다. 재개 중에 사라진 원본은 같은 실행의 기록에서 복구하고, 복구할 수 없으면 해당 범위를 `UNVERIFIED`로 남깁니다.
   ```markdown
   # Feature Spec

   ## Overview
   [Describe what you want to build]

   ## Requirements
   - [Requirement 1]
   - [Requirement 2]
   ```
6. Scan for existing planning files (research-decision.md, research.md, research/, unknowns.md, interview.md, spec.md, personas-and-journeys.md, team-review.md, domain-dictionary-delta.md, plan.md, api-spec.md, mcp-spec.md, db-schema.md, integration-notes.md, design-system.md, operation-scenarios.md, qa-scenarios.md, checklist.md, team-reviews/, reviews/, flow-diagrams/, sections/)

   > 마스터 사전(`docs/domain-dictionary.md`)은 프로젝트 단일이므로 planning_dir 스캔에서 제외. planning_dir에는 변경 이력 델타만 보관.

7. **Import upstream artifacts** — 사전 파이프라인 산출물이 있으면 컨텍스트로 로드:
   - `docs/athena/*.md` (excluding archive/) → Athena Go/No-Go 판정, 스코프 조정, MVP 범위
   - `docs/hermes/*.md` (excluding archive/) → Hermes 사업 분석 (BMC, TAM/SAM, GTM)
   - 있으면: interview-protocol.md Phase C의 기정 사실(given context)로 활용, 사업 관련 질문 생략
   - 없으면: 무시하고 정상 진행

8. Determine mode and resume point:

현재 계획의 산출물과 장부를 위에서부터 대조해 **첫 미완료 단계**를 찾습니다. 표의 `+`는 앞 단계의 유효한 결과를 전제합니다.
Step 2의 입력 명세나 빈 템플릿은 Step 8 완료 근거가 아닙니다. 조사·UI·DB·API·MCP 등 조건부 단계는
해당 단계가 허용한 생략 근거를 인정합니다. 유효한 결과와 기존 답변은 유지하고 누락·무효 범위만 보완합니다.
이미 구현에 사용한 원본은 동일 실행의 기록에서 복구합니다. 확인되지 않은 AC·QA를 임의로 새로 만들지 않습니다.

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
| + team-review.md | resume | Step 11 (domain decisions and dictionary finalization) |
| + Step 11 결정 기록과 사전 처리 근거(v3 확정 또는 비적용) | resume | Step 12 (plan) |
| + plan | resume | Step 13 (external review) |
| + reviews | resume | Step 14 (integrate) |
| + integration-notes | resume | Step 15 (integrated plan checkpoint) |
| + integration-notes.md의 역산 점검 | resume | Step 16 (DB schema) |
| + db-schema.md | resume | Step 17 (API spec) |
| + api-spec.md | resume | Step 17A (MCP spec) |
| + mcp-spec.md | resume | Step 18 (flow diagrams) |
| + flow-diagrams/index.md와 대응하는 .mmd 도면 | resume | Step 19 (section index) |
| + sections/index.md의 유효한 SECTION_MANIFEST | resume | Step 20 (write missing sections) |
| + 현재 manifest의 모든 섹션 파일과 AC | resume | Step 21 (operation scenarios) |
| + operation-scenarios.md | resume | Step 22 (QA scenarios) |
| + qa-scenarios.md | resume | Step 22A (acceptance checklist) |
| + checklist.md | resume | Step 23 (final status) |

**도메인사전 Resume 보정 규칙** (위 테이블과 별도, Resume 시 항상 점검):

| 조건 | 처리 |
|------|------|
| spec.md 있고 `docs/domain-dictionary.md` 없음 | Step 8 끝부산물(사전 v1 생성)을 먼저 실행한 후 정해진 Resume Step으로 진행 |
| team-review.md 있고 사전이 v1에 머무름 (Dictionary Updates 미반영) | Step 10 끝부산물(사전 v2 자동 병합)을 먼저 실행 |
| team-review.md가 있고 Step 11 결정 또는 사전 v3 확정 근거 누락 | Step 11의 누락된 결정·최종화만 보완하고 기존 계획에서 영향을 받는 항목을 대조 |

**판정 방법**: `<planning_dir>/domain-dictionary-delta.md`의 `## v1 → v2`, `## v2 → v3`와 실제 마스터 사전·결정 기록을 대조합니다.
Step 8에서 모듈을 읽고 기록한 `NOT APPLICABLE: fewer than 5 core terms`가 유효하면 사전 보정만 생략하고 Step 11 도메인 결정은 확인합니다.
델타가 없으면 기존 마스터를 보존하고 같은 실행에서 근거가 없는 첫 버전부터 누락분만 보정합니다.

이 보정은 사용자가 Resume할 때 사전이 누락된 채로 다음 Phase가 진행되는 것을 막습니다.
Resume에서 Step 8/10/11의 사전 부산물을 보정하기 전에도 [SKILL.md](../SKILL.md)의 순서로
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
새 계획은 명시적으로 요청하면 위 보관 절차를 따릅니다.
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

Zeus 등 무질문 호출에서는 아래 질문 도구와 본문 질문을 모두 생략합니다. 호출자의 자동선택 규칙을 따르고, 필수 승인이나 사용자만 아는 사실이 없으면 관련 결정과 의존 작업만 보류합니다.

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
- Reuse answers and authorization across steps and resume. The question budget and handling of unanswered blockers live in [interview-protocol.md](interview-protocol.md#technique); Step 11 and Soft Gates do not start a new interview or approval round.
- A missing reply is not approval. If required authorization or a critical private fact is unavailable, defer only the dependent decision/work and continue independent planning; never invent the fact to complete the plan.

This applies most strongly to Step 6 critical unknowns, Step 11 unresolved domain/dictionary conflicts, and Step 15 only when the user explicitly requested a review gate.

---

## Phase 1: Discovery

리서치와 인터뷰로 도메인을 파악하는 단계.

### 4. Research Decision

See [research-protocol.md](research-protocol.md).

1. Read the spec file
   - 요구사항 원문이 지정됐으면 원문을 슬라이드·페이지·절 순서대로 읽고, 누가·언제·무슨 행동·어떤 결과를 한 행으로
     spec 파일의 `## 원문 대조` 표에 옮깁니다. 읽지 못한 부분은 위치와 이유를 적은 `미결` 행으로 남깁니다
     ([acceptance-checklist-guide.md](acceptance-checklist-guide.md) `원문 대조`). 판정 칸은 Step 15에서 채웁니다.
2. Extract potential research topics (technologies, patterns, integrations)
3. Auto-select research scope from the spec, local repo, and risk level. 원문이나 대화가 신규 제품의 메뉴·업무 흐름을
   정하면 사내 앱이어도 동종 제품 흐름 조사 조건에 해당합니다([research-protocol.md](research-protocol.md) 4.6)
4. Ask only if the research choice changes scope/cost/compliance and no conservative default exists
5. Record selected and skipped research types in `<planning_dir>/research-decision.md`, and list the designated requirement sources under its `## Requirement Sources` (`없음` when none)

### 5. Execute Research

See [research-protocol.md](research-protocol.md).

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

See [interview-protocol.md](interview-protocol.md)

Run in main context. Informed by: initial spec + research findings + `unknowns.md`. Use the Question Tool Compatibility and Default no-stop policy above.

### 7. Save Interview Transcript

Write Q&A or inferred assumptions to `<planning_dir>/interview.md`. Include Soft Gate summaries even when no live questions were asked.

---
