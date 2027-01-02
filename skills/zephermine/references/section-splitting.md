# Section File Writing

Write individual section files from the plan using bounded **general-write jobs** when parallelism is useful.

This step assumes `sections/index.md` already exists.

## Input Files

- `<planning_dir>/plan.md` - implementation details
- `<planning_dir>/sections/index.md` - section definitions and dependencies
- `<planning_dir>/flow-diagrams/*.mmd` - process flow diagrams (있는 경우)

## Output

```
<planning_dir>/sections/
├── index.md (already exists)
├── section-01-<name>.md
├── section-02-<name>.md
└── ...
```

## Batched Execution Strategy

Write sections in dependency-aware batches. Do not launch every missing section at once.

```
┌─────────────────────────────────────────────────────┐
│  BATCHED GENERAL-WRITE APPROACH                     │
│                                                     │
│  1. Parse index.md to get SECTION_MANIFEST list     │
│  2. Check which sections already exist              │
│  3. Group missing sections by dependency layer      │
│  4. Launch at most 3 section jobs per batch:        │
│                                                     │
│     job: Write section-01-...                       │
│     job: Write section-02-...                       │
│     job: Write section-03-...                       │
│                                                     │
│  5. Wait for the batch, then launch next batch      │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Parse SECTION_MANIFEST

Extract section list from index.md:

```markdown
<!-- SECTION_MANIFEST
section-01-foundation
section-02-config
section-03-api
END_MANIFEST -->
```

### Launch Batched Section Jobs

For each dependency layer, include at most 3 section jobs in one batch. Map general-write to Claude `general-purpose`, Codex `worker`, Antigravity main or a custom subagent with explicit write tools, or Grok `general-purpose`. Assign exactly one section file to each job. Main/Lead alone owns `sections/index.md`, the batch ledger, and completion judgment. If native delegation is unavailable or parallelism has no benefit, Main writes the sections sequentially.

```text
Job prompt:
Write section file: section-01-foundation

Inputs:
- <planning_dir>/plan.md
- <planning_dir>/spec.md (담당 요구사항과 Test Scenarios)
- <planning_dir>/sections/index.md
- <planning_dir>/flow-diagrams/index.md (있으면 참조 — 이 섹션의 담당 노드 확인)

Output: <planning_dir>/sections/section-01-foundation.md

Requirements: [see Section File Template below]

Job prompt:
Write section file: section-02-config ...

# ... next batch after this batch completes
```

**Why batched?** Sections can be independent, but all tasks read the same large source files. Launching every section at once can trigger API overload or context pressure. A batch size of 3 keeps throughput while preserving reliability.

If a batch hits `Overloaded`, timeout, or context-limit symptoms:
1. Retry failed sections one at a time.
2. Reduce each prompt to only the specific section manifest entry plus relevant files.
3. Preserve any completed section files and continue from missing sections.

### Resume Handling

If some sections already exist:
1. Only run jobs for MISSING sections
2. Skip sections that have corresponding `section-*.md` files

## Section File Requirements

**CRITICAL: Each section file must be completely self-contained.**

The implementer reading a section file should NOT need to reference `plan.md` or any other document. They should be able to:
1. Read the single section file
2. Create a TODO list
3. Start implementing immediately

Include all necessary background, requirements, and implementation details within each section.

**Acceptance Criteria**: 섹션 번호를 `NN`으로 쓰는 `AC-NN-k` ID, 관찰 가능한 동작, 근거(P·화면·엔드포인트·역할), 검증(테스트 이름·QA ID·명령)을 갖춥니다. 이 섹션 목록이 정본이며 형식은 [acceptance-checklist-guide.md](acceptance-checklist-guide.md)를 따릅니다. 빌드·회귀 같은 공통 조건은 AC로 세지 않고 Quality Gate에 둡니다.

[기능별 검증](test-scenario-guide.md#기능별-검증)에 따라 아래 전략 표를 담당 AC와 시나리오 이름으로 연결합니다.
같은 방법으로 확인하는 사례는 묶고, 작성·수정할 테스트는 구현 파일과 함께 Files to Create/Modify에 넣습니다.
구현자가 새 조건을 발견할 때 적용할 [구현 중 테스트 계획 갱신](test-scenario-guide.md#구현-중-테스트-계획-갱신)도 아래 전략에 포함합니다.

**레시피**: 사용자의 레시피 라이브러리(`/recipe` — `CODE_RECIPES_DIR` 또는 `~/code-recipes`의 `index.md`)에 이 섹션 기능과 맞는 레시피가 있으면 섹션에 `recipe: <id>@<version>`과 `recipe.md` 경로를 적습니다. 내용을 복사하지 않습니다 — 구현자가 원본을 읽고 프로젝트 규약으로 다시 구현합니다. 라이브러리가 없으면 생략합니다.

상태 기능은 [flow-diagrams-guide.md](flow-diagrams-guide.md)의 상태·전이 계약 중 담당 부분과
보존 조건을 `Module Contract`에 반영하고, 관련 도면·실패/취소/재시도 검증을 `Test Scenarios`와
AC에 연결합니다. 채택한 오픈소스 접근의 출처·적용 부분·선택 근거는 `Reference Libraries` 또는
`Implementation Strategy`에 필요한 만큼 담습니다. 원본 조사 링크도 남겨 추가 조사가 필요한
불확실성과 이미 결정한 내용을 구분합니다. 해당 기능·조사가 없으면 이 입력은 생략합니다.

**공개 사이트 인계가 있는 섹션**: 아프로디테의 Experience Contract·Layout Blueprint·루트
DESIGN.md 경로와 `Public Site Delivery`의 담당 부분을 연결합니다. 자립형 섹션의 Module Contract에는
페이지 임무·카피/사실 보존·CTA 목적지와 완료 조건·기능 연결 책임을 필요한 만큼 담고, 전문 감사나
출시 점검이 필수이면 요구 출처·대상 환경·검증 담당을 기존 AC/QA에 연결합니다. 디자인 산출물이
있다는 사실이나 미노스 QA PASS만으로 실제 접수·운영 공개·법률 검토가 완료됐다고 쓰지 않습니다.

**API가 있는 프로젝트**: `api-spec.md`의 해당 엔드포인트를 섹션에 포함.
구현 중 새 API를 추가하면 반드시 `api-spec.md`에도 등록 (규칙을 섹션 파일에 명시).
섹션은 자립형이므로 `api-spec.md` Conventions 중 이 섹션에 해당하는 규약(목록 페이지네이션 방식·크기 상한·정렬 허용 컬럼, 공통 에러 형식)과 목록 엔드포인트의 Index 줄도 함께 옮깁니다. 구현자가 이 규약을 모르면 페이지네이션 없는 목록과 N+1 쿼리가 나옵니다.

**업무 수치·목록·기간 조회가 있는 섹션**은 [표시 수치와 조회 범위](test-scenario-guide.md#표시-수치와-조회-범위)를 적용합니다.
담당 수치의 출처·산식과 조회 한도를 `Module Contract`에, 페이지·필터를 바꿨을 때의 기대값과 실제 조회를
관찰할 방법을 `Test Scenarios`와 검증 표에 적습니다. 화면과 서버가 다른 섹션이면 두 AC를 연결하고 연동 검사를 맡을 섹션을 정합니다.

**MCP가 있는 프로젝트**: 섹션의 기능을 감싸는 `mcp-spec.md` `## Tools` 도구 블록(구성 대상·허용 역할·annotations·호출 한도·에이전트 설명·모델용 에러 문구)과 `## Conventions` 중 해당 규약, `## Server`의 기록 방식을 함께 옮깁니다. MCP 서버를 만드는 섹션에는 `서버 안내문`도 옮깁니다. 빠지면 클라이언트가 도구를 언제 찾아야 하는지 모릅니다. REST가 없는 로컬 프로그램은 그 도구들이 쓰는 `## Internal Commands` 행도 옮깁니다. UI와 도구가 같은 명령을 부르지 않으면 도구 쪽 검증이 빠집니다.

**트립와이어 계측**: plan.md `### 트립와이어`의 `#### 계측 작업` W 항목은 그 계측이 붙는 기능의 섹션에 작업과 AC로 옮깁니다(W 번호와 지표 ID를 함께 적음). 계측이 섹션 어디에도 없으면 트립와이어는 판정할 지표가 없어 발동하지 않습니다. `위험 가정:` 줄의 가정은 그것만 확인하는 섹션(스파이크)으로 떼고 Dependencies를 비워 Wave 1에 들어가게 합니다. 그 섹션의 AC는 확인 결과를 트립와이어 지표 값으로 남기는 것입니다(예: 평가셋 50문항 통과율 출력).

### Section File Template

AI 기능이 있는 섹션은 plan.md의 처리 경계·모델 출력 검증·실패 시 행동을 `Module Contract`에,
평가셋·채점 기준·실행 명령·품질 지표 ID를 해당 AC에 옮깁니다. 형식은
[tripwire-guide.md](tripwire-guide.md)의 `처리 경계와 평가 재현성`을 따릅니다.
포세이돈 작업자가 이 섹션만으로 같은 평가를 실행할 수 있어야 합니다.

```markdown
# Section NN: {Section Name}

## Background

{Why this section exists, what problem it solves}

## Requirements

{What must be true when this section is complete}

## Dependencies

- Requires: {list of prior sections that must be complete}
- Blocks: {list of sections that depend on this one}

> 위는 **빌드 순서**입니다. 런타임 조립은 아래 Module Contract가 소유합니다.

## Module Contract

이 섹션이 독립 모듈로서 무엇을 약속하는지. 옆 모듈은 여기 적힌 것만 믿고 붙습니다.
내부 구현 세부는 적지 않습니다 — 바뀌어도 계약이 유지되면 옆 모듈은 영향받지 않아야 합니다.

- **Provides**: {이 모듈이 외부에 공개하는 것 — 인터페이스·타입·이벤트·라우트}
  - `{이름}` — {시그니처 또는 페이로드}
- **Consumes**: {이 모듈이 다른 모듈에서 가져다 쓰는 것. 출처 섹션을 함께 표기}
  - `{이름}` — from section-NN
- **Owns**: {이 모듈만 쓰는 파일·테이블·상태. 다른 섹션이 여기 쓰기 금지}
- **Composition Point**: {index.md Harness의 조립 지점 + 이 모듈의 등록 코드 한 줄}
  - 예: `src/app/routes.ts` — `registerModule(CouponIssueModule)`

규칙:

- Provides가 비어 있으면 이 섹션은 모듈이 아니라 다른 모듈의 내부 작업입니다. 해당 모듈로 합칩니다.
- Consumes에 적히지 않은 것을 구현 중에 가져다 쓰면 **경계 위반**입니다. 계약을 먼저 고칩니다.
- Owns가 다른 섹션의 Owns와 겹치면 병렬 구현에서 충돌합니다. 겹치면 공유 기반 섹션으로 올립니다.
- 조립 지점이 없는 프로젝트는 `NOT APPLICABLE: single composition point`로 기록합니다.

## Flow Diagram Nodes

> 이 섹션이 구현하는 프로세스 다이어그램 노드. 포세이돈이 검증 시 이 매핑을 기준으로 검증합니다.
> flow-diagrams/가 없는 프로젝트는 이 섹션 생략.

- **Diagram**: `flow-diagrams/{process-name}.mmd`
- **Nodes**: {이 섹션이 담당하는 노드 ID 목록}
  - `{NodeId}` — {노드 설명}
  - `{NodeId}` — {노드 설명}
- **Branches**: {이 섹션이 구현하는 분기}
  - `{DecisionNodeId}` — Yes: {경로}, No: {경로}

## Reference Libraries

구현에 사용하는 주요 라이브러리. **프로젝트에 고정된 버전과 기존 코드를 먼저 확인하고 해당 버전의 공식 문서를 참고**하여 구현한다. Context7 MCP는 설치된 경우 선택적으로 사용한다.

| 라이브러리 | 버전 | 용도 |
|-----------|------|------|
| {library} | {version} | {purpose} |

## Implementation Details

{Detailed implementation guidance}

### {Subsection 1}

{Details}

### {Subsection 2}

{Details}

## Test Scenarios

요구사항에서 정한 전제·입력과 관찰할 결과를 적는다. 아래 예시 중 담당 기능에 해당하는 사례만 사용한다.

### {기능/API 1}

| 케이스 | 입력 | 기대 결과 |
|--------|------|-----------|
| 정상 | {valid input} | {expected output} |
| 에러 - 필수값 누락 | {missing required} | 400, `VALIDATION_ERROR` |
| 에러 - 중복 | {duplicate data} | 409, `{CONFLICT_CODE}` |
| 엣지 - 빈 값 | {} | 400, `VALIDATION_ERROR` |
| 엣지 - 최대값 초과 | {max+1 length} | 400, `VALIDATION_ERROR` |
| 목록 - size 상한 초과 (기본 offset) | 일치 행 101건, `?size=1000` | 200, 첫 100건과 `total=101`, 저장소의 페이지 조회에도 상한 적용 |
| 목록 - 허용 안 된 정렬 (목록 API) | `?sort={unknown},asc` | 400, `INVALID_SORT` |

### {기능/API 2}

| 케이스 | 입력 | 기대 결과 |
|--------|------|-----------|
| ... | ... | ... |

## Implementation Strategy

{구현 순서와 기존 코드를 활용할 위치. 핵심 규칙의 테스트를 구현과 함께 보완하고 아래 표에 따라 기능 단위로 확인한다.}
새 분기·예외를 발견하면 해당 구현을 계속하기 전에 AC별 테스트 계획을 재점검한다. 빠진 조건·기대 결과·검사와 영향 범위를 작업 계획에 추가한다.

| AC | 시나리오 | 검증 방법 | 영향 회귀 |
|----|----------|-----------|-----------|
| AC-NN-1 | {위 케이스 이름} | {기존 검사·추가할 단언 또는 관찰 절차} | {영향받는 호출부와 검사 또는 해당 없음 근거} |

## Quality Gate

이 섹션을 "완료"로 표시하기 전 반드시 확인할 체크리스트:

- [ ] 핵심 규칙의 정상 사례와 잘못된 동작을 잡을 반례를 테스트로 확인함 (해당 시)
- [ ] 구현 중 발견한 조건을 갱신한 계획과 대조하고 기존 검사로 충분한 근거나 추가 검사 결과를 확인함
- [ ] 기능 완료 시 관련 검사와 영향 회귀를 실행하고 AC별 실제 결과와 미실행 사유를 반환함
- [ ] 이 섹션에 필요한 빌드와 회귀 검사 통과
- [ ] Dependencies의 선행 섹션이 모두 완료됨
- [ ] 새로 추가한 API가 `api-spec.md`에 등록됨 (해당 시)
- [ ] 목록 API는 페이지네이션·크기 상한·정렬 허용 컬럼을 지킴 — 전체 행을 한 번에 반환하는 목록 없음 (해당 시)
- [ ] 동일 조건의 기대값과 응답·표시 수치를 대조하고 저장소의 조회 범위를 별도로 확인함 (담당 범위에 해당 시)
- [ ] 반복문 안에서 쿼리·API 호출 없음 (N+1) — 연관 데이터는 조인·일괄 조회 (해당 시)
- [ ] 목록의 필터·정렬·검색 컬럼에 인덱스가 있음 — 마이그레이션에 포함 (해당 시)
- [ ] 에러 응답이 공통 에러 형식(`error` 코드 + `message` + `details`)을 따름 (해당 시)
- [ ] MCP 도구가 `mcp-spec.md`와 일치함 — 구성 대상(엔드포인트·내부 명령)을 거쳐 권한 검사를 받고 DB·파일을 직접 다루지 않으며, `annotations`·호출 한도·감사 기록·에이전트 설명·서버 안내문·모델용 에러 문구가 명세대로임 (해당 시)
- [ ] Flow Diagram Nodes의 모든 노드에 대응하는 코드가 존재함 (해당 시)

## Risk & Rollback

| 위험 요소 | 영향도 | 완화 전략 | 롤백 방법 |
|-----------|--------|-----------|-----------|
| {risk 1} | High/Medium/Low | {mitigation} | {rollback steps} |

> 구현 중 예상치 못한 위험 발견 시 이 테이블에 추가하고, 다음 섹션 진행 전 대응.

## Acceptance Criteria

> 이 목록이 완료 기준의 정본입니다. Step 22A가 `checklist.md`로 모으고, 구현 하네스가 `checklist-status.md`에 이행을 기록합니다.
> 형식은 젭마인 `references/acceptance-checklist-guide.md` — ID `AC-NN-k`, 관찰 가능한 동작, 근거 1개 이상, 검증 1개 이상.

- [ ] AC-NN-1 {관찰 가능한 동작: ~하면 ~된다} — 근거: {P#, 엔드포인트·화면·역할} — 검증: {Test Scenarios의 테스트 이름 또는 QA ID}
- [ ] AC-NN-2 {관찰 가능한 동작} — 근거: {…} — 검증: {…}
- [ ] AC-NN-3 {관찰 가능한 동작} — 근거: {…} — 검증: {…}

섹션 완료 조건 (AC 아님, ID 없음):
- [ ] 이 섹션의 필수 시나리오를 계획한 검사나 직접 관찰로 확인하고 모두 통과
- [ ] Quality Gate 전 항목 통과

## Files to Create/Modify

- `path/to/file1.ts` - {description}
- `path/to/file2.ts` - {description}
```

## Completion

All sections are complete when every section in the SECTION_MANIFEST has a corresponding `section-NN-name.md` file.

After all parallel Tasks complete, update the main TODO list to mark section writing as done.
