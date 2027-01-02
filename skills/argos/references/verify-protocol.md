# Verify Protocol

구현 완료 후 SPEC 대비 검증. 정적 분석(코드 탐색) + 런타임 검증(빌드/테스트/E2E).

## 트리거

zephermine resume 시 모든 계획 파일이 존재하고 사용자가 "구현 완료" 또는 "--verify" 전달 시.

## 검증 프로세스

### Phase 0: CPS 추적성 검증

spec.md에 `## Context Map`과 `## Problem Statement` 섹션이 **모두 존재**하는 경우만 실행.
하나라도 없으면 "ℹ️ CPS 섹션 미감지 — 레거시 계획, Phase 0 건너뜀" 출력 후 Phase 1로 진행.

**코드 실행 없이 문서 간 대조만 수행합니다.**

#### 0-1. Problem → Solution 추적

1. spec.md `## Problem Statement` 테이블에서 P1, P2, P3... 추출
2. 각 문제에 대해 spec.md `## Requirements`에서 대응하는 솔루션 기술 여부 확인
3. 판정:
   - 요구사항에 해당 문제를 해결하는 항목이 있음 → ✅ 추적됨
   - 해당 문제를 해결하는 요구사항이 없음 → ❌ 솔루션 없음

```markdown
## 0-1. Problem → Solution
| # | 문제 | 대응 요구사항 | 상태 |
|---|------|-------------|------|
| P1 | {문제} | Req 2, 5 | ✅ |
| P2 | {문제} | - | ❌ |
```

#### 0-2. 에코시스템 → 섹션 커버리지

1. spec.md `## Context Map` → `### 에코시스템 맵` 테이블에서 시스템 목록 추출
2. `sections/index.md`의 SECTION_MANIFEST 및 Ecosystem Coverage 테이블과 대조
3. 판정:
   - 대응 섹션이 MANIFEST에 있음 → ✅ 커버됨
   - ⏭️ 제외로 문서화됨 (사유 있음) → ⏭️ 명시적 제외
   - 어디에도 없음 → ❌ 누락

```markdown
## 0-2. Ecosystem → Section
| 시스템 | 커버 섹션 | 상태 |
|--------|-----------|------|
| 고객 앱 | section-03 | ✅ |
| 결제 | - | ⏭️ 외부 PG |
| 관리자 웹 | - | ❌ 누락 |
```

#### 0-3. Problem → 섹션 매핑

1. spec.md `## Problem Statement`의 '해결 섹션' 열에서 섹션명 추출
2. 해당 섹션 파일(`sections/section-NN-name.md`)이 실제로 존재하는지 확인
3. 판정:
   - 파일 존재 → ✅ 존재
   - '해결 섹션' 열이 비어있음 (backfill 안 됨) → ⚠️ 미매핑
   - 파일 미존재 → ❌ 파일 없음

```markdown
## 0-3. Problem → Section Files
| # | 해결 섹션 | 파일 존재 | 상태 |
|---|-----------|-----------|------|
| P1 | section-03-customer | ✅ | ✅ |
| P2 | (비어있음) | - | ⚠️ 미매핑 |
```

#### Phase 0 등급 판정

| 결과 | 등급 영향 |
|------|-----------|
| 0-1, 0-2, 0-3 모두 통과 | ✅ PASS — Phase 1로 진행 |
| 일부 ⚠️ 미매핑 | ⚠️ CONDITIONAL — 설계 문서 보완 권고 |
| ❌ 존재 | ⚠️ CONDITIONAL — 설계 문서 수정 필요 |

Phase 0 실패는 **FAIL이 아닌 CONDITIONAL**입니다. 코드 문제가 아닌 설계 문서 문제이므로,
Healer는 "manual fix required"로 분류합니다.

---

### 읽기 전용 검증 작업 실행

**Phase 1: 정적 검증** — 다음 두 작업은 모두 읽기 전용 의미 계약입니다. 현재 CLI가 제공하는
내장 탐색·검토 기능으로 병렬 실행할 수 있지만, 특정 에이전트 이름이나 호출 구문에 의존하지 않습니다.
위임 기능이 없거나 실패하면 메인 컨텍스트에서 1번과 2번을 순차 실행합니다.

1. **기능 검증 작업**: spec.md의 기능적 요구사항 vs 실제 코드
   - 각 요구사항별 구현 여부 (✅/❌)
   - 누락된 기능 구체적 명시
   - 엣지 케이스 처리 확인

2. **품질 검증 작업**: 비기능 요구사항 + 코드 품질
   - 성능/보안/접근성 요구사항 충족 여부
   - 섹션의 `Test Scenarios`와 영향 회귀를 실제 단언·관찰에 대조한다. 정상 사례만 보거나 특정 예시값만 맞춰도 통과할 수 있는 핵심 규칙은 관련 AC와 누락 조건을 기록하고 최종 재점검에서 확인한다. 실행 여부는 Phase 2의 증거로 판단한다.
   - 업무 수치·목록·기간 조회는 젭마인 `references/test-scenario-guide.md`의 **표시 수치와 조회 범위**에 따라 현재 페이지로 계산한 총계나 전량 조회 후 잘라낸 응답도 통과하는지 확인한다. 이를 구별하지 못하면 관련 AC의 검증 누락으로 기록한다.
   - 타입 안전성
   - 문서화 상태

> **native-first**: 이 중 spec과 무관한 일반 코드 품질(버그·타입·중복)은 네이티브 리뷰 엔진
> (Claude `code-review` / Codex `codex review`) 가용 시 그 결과를 병합하고 자체 스캔을 생략한다
> — 분기 조건과 폴백은 SKILL.md Phase 1 "네이티브 리뷰 엔진 위임" 참조. 아래 프롬프트 템플릿은
> 폴백(네이티브 부재/전체 코드베이스 감리) 경로에서 사용.

**기능 검증 작업 계약:**

```text
Role: read-only verification
Scope: <planning_dir>/spec.md and implementation source
Writes: none

1. Extract functional requirements from spec.md.
2. Find implementation evidence for each requirement.
3. Return a table: requirement | status | file:line evidence or missing reason.
4. Include edge-case handling and concrete omissions.
```

**품질 검증 작업 계약:**

```text
Role: read-only verification
Scope: non-functional requirements, implementation source, and tests
Writes: none

1. Extract non-functional requirements from spec.md.
2. Check performance, security, accessibility, type safety, and documentation. Map key scenarios and affected callers to assertions or observations. Identify plausible wrong behavior those checks would miss.
3. Return a table: item | status | file:line evidence or unverified reason.
```

메인 컨텍스트만 두 작업의 결과를 합치고 중복을 제거하여 `verify-report.md`를 작성합니다.
위임된 작업은 보고서, planning 산출물, 소스 파일을 직접 수정하지 않습니다.

공개 사이트 감리는 디자인·콘텐츠 계약의 정본 위치도 requirement 표에 연결합니다. 후기·실적·
가격·소개 같은 주장의 출처와 표시 상태, CTA가 약속한 기능의 구현/실행 근거를 구분합니다.
테미스 초안이나 SEO 점수만으로 운영 조건·법률 검토를 확정하지 않으며, 확인된 명세 위반은
결함으로, 근거 부족·외부 검증 미실행은 검증 한계로 기록합니다.

결함을 보고할 때 기존 항목 ID에 재현 근거·영향 범위·심각도·관측 빈도(관측 수/대상 수 또는
미확인)·우회 가능성을 함께 남깁니다. 기존 등급 판정과 수리 상한을 유지하고 심각도가 높은
수리 가능 항목부터 처리합니다. 빈도 점수만으로 필수 AC·보안·데이터 무결성 실패를 제외하지
않으며, 수리하지 않은 항목도 사유와 다음 행동을 기존 미해결 목록에 유지합니다.

---

**Phase 2: 런타임 검증** — 빌드, 테스트, E2E 실행

정적 검증 완료 후, 실제로 코드를 실행하여 검증합니다.

#### 실행 증거 대조

1차 감리에서는 같은 작업의 대상 코드·테스트 버전, 환경·전제조건, 입력·기대 결과와 assertion이
일치하는 실제 통과 로그만 재사용합니다. 명령·관찰, 버전과 로그 경로를 각 QA·AC에 연결합니다.
한 실행이 여러 항목을 검증하면 각 assertion을 확인하고 실행은 한 번만 셉니다.
이전 보고서의 PASS·체크 표시·CI 감사 요약만으로는 통과시키지 않습니다.

증거가 없거나 조건이 달라진 검사, 실패·의심 사례와 영향받는 회귀를 허용된 범위에서 실행합니다.
사용자가 요청한 재실행, 필수 통합 게이트와 **최종 재점검**의 실제 재실행은 생략하지 않습니다.
`--phase`·`--skip-build`·`--skip-e2e`로 제외한 검사는 다른 Phase에서 우회 실행하지 않습니다.

#### 2-1. 프로젝트 감지

코드베이스를 탐색하여 기술 스택과 실행 명령어를 자동 감지:

```
감지 대상:
- package.json → npm/yarn/pnpm (scripts 섹션에서 build, test, e2e 추출)
- pom.xml / build.gradle → Maven/Gradle
- pyproject.toml / requirements.txt → Python (pytest)
- Makefile → make 명령어
- docker-compose.yml → Docker 기반 테스트
```

#### 2-2. 빌드 검증

```
Bash: {detected_build_command}

예시:
- npm run build
- mvn compile
- ./gradlew build
- python -m py_compile src/**/*.py
```

빌드 실패 시: 에러 로그를 `verify-report.md`에 기록하고 사용자에게 보고.

#### 2-3. 단위 테스트 실행

```
Bash: {detected_test_command}

예시:
- npm test
- mvn test
- pytest
- ./gradlew test
```

결과 파싱:
- 총 테스트 수, 통과, 실패, 스킵
- 실패한 테스트명 + 에러 메시지 추출

#### 2-4. E2E 테스트 실행 (있는 경우)

E2E 테스트 존재 여부를 먼저 확인:

```
감지 기준:
- playwright.config.* → Playwright
- cypress.config.* → Cypress
- package.json scripts에 "e2e", "test:e2e" 키 존재
- tests/e2e/**, e2e/**, cypress/** 디렉토리 존재
```

E2E 프레임워크가 감지되면 실행:

```
Bash: {detected_e2e_command}

예시:
- npx playwright test
- npx cypress run
- npm run test:e2e
```

**E2E 미감지 시**: 건너뜀 (경고 없음, 모든 프로젝트에 E2E가 있진 않으므로)

#### 2-5. 런타임 검증 결과 요약

```markdown
## 런타임 검증 결과

| 단계 | 상태 | 상세 |
|------|------|------|
| 빌드 | ✅/❌ | {build_command} — 성공/실패 사유 |
| 단위 테스트 | ✅/❌ | {passed}/{total} 통과 (실패: {failed_list}) |
| E2E 테스트 | ✅/❌/⏭️ | {passed}/{total} 통과 또는 "미감지 — 건너뜀" |
```

---

---

**Phase 3: API 일치 검증** — api-spec.md 기반 (API 프로젝트만)

`<planning_dir>/api-spec.md`가 존재하면 실행.

#### 3-1. 실제 API 라우트 추출

코드베이스에서 실제 등록된 API 엔드포인트를 추출:

```
감지 패턴:
- Express: app.get/post/put/delete, router.get/post/...
- Next.js: app/api/**/route.ts, pages/api/**
- Spring: @GetMapping, @PostMapping, @RequestMapping
- FastAPI: @app.get, @router.post
```

#### 3-2. API Spec vs 실제 코드 대조

| 검사 항목 | 판정 |
|-----------|------|
| spec에 있고 코드에 있음 | ✅ 일치 |
| spec에 있지만 코드에 없음 | ❌ 미구현 |
| 코드에 있지만 spec에 없음 | ⚠️ 미등록 (api-spec에 추가 필요) |
| 같은 기능인데 다른 경로/이름 | ⚠️ 중복 의심 |

#### 3-3. 중복 API 탐지

유사한 경로나 핸들러 이름을 비교:
- `/api/users` vs `/api/user` (단수/복수)
- `/api/getUsers` vs `/api/users` (GET) (동사 중복)
- 같은 응답 스키마를 반환하는 다른 엔드포인트

#### 3-4. API 검증 결과

```markdown
## API 일치 검증 결과

| Endpoint | Spec | Code | 상태 |
|----------|------|------|------|
| POST /api/users | ✅ | ✅ | 일치 |
| GET /api/users/:id | ✅ | ✅ | 일치 |
| DELETE /api/users/:id | ✅ | ❌ | 미구현 |
| GET /api/user/profile | ❌ | ✅ | 미등록 (spec 추가 필요) |
| GET /api/users/me | ❌ | ✅ | ⚠️ /user/profile과 중복 의심 |
```

---

**Phase 3A: MCP 일치 검증** — mcp-spec.md 기반 (MCP가 있는 프로젝트만)

`<planning_dir>/mcp-spec.md`가 존재하면 실행. `NOT APPLICABLE: no MCP — <사유>` 한 줄이면 사유가 있는지와 코드에 MCP 서버가 없는지만 확인합니다.

#### 3A-1. 실제 등록 도구 추출

```
감지 패턴:
- TypeScript SDK: server.registerTool(...), server.tool(...),
  저수준 setRequestHandler(ListToolsRequestSchema / CallToolRequestSchema)의 도구 배열과 switch 분기
- Python SDK: @mcp.tool (FastMCP), @server.list_tools() / @server.call_tool()
- 그 밖의 SDK: 도구 이름·inputSchema를 등록하는 호출을 검색
- Code Mode SDK 함수: 도구를 패키지 안에서 등록하므로 이 호출을 등록으로 셈.
  openApiMcpServer(...)는 search·execute, codeMcpServer(...)는 code.
  codeMcpServer에 넘긴 서버의 등록 도구는 code 안에서 부르는 도구로 따로 적음
```

도구마다 이름, `annotations`, `description`, 핸들러 위치(`file:line`)를 적습니다. 서버를 만들 때 넘기는 `instructions`도 적습니다.

#### 3A-2. mcp-spec vs 실제 도구 대조

| 검사 항목 | 판정 |
|-----------|------|
| spec에 있고 코드에 있음 | ✅ 일치 |
| spec에 있지만 코드에 없음 | ❌ 미구현 |
| 코드에 있지만 spec에 없음 | ❌ 미승인 노출 (노출 기본 꺼짐 위반) |

`codeMcpServer()`로 감싼 도구는 spec에서 제목에 "(`code` 안에서 호출)"이 붙은 블록과 대조합니다. 블록이 없으면 `code`로 부를 수 있는 미승인 노출입니다.

#### 3A-3. 도구별 계약 검사

| 검사 | 확인 방법 | 위반 시 |
|------|-----------|---------|
| 구성 대상 경유 | 핸들러가 spec의 엔드포인트·내부 명령을 부르는지, DB 클라이언트·ORM·파일 API를 직접 import·호출하지 않는지 | FAIL |
| 권한 전달 | 호출한 사용자의 토큰·컨텍스트를 그대로 넘기는지 (서비스 계정·관리자 키로 부르면 권한 상승) | FAIL |
| 외부 발송·결제 도구의 한도·중복 방지 | spec의 도구별 한도와 같은 대상 중복 방지가 코드에 있는지 | FAIL |
| 사용자 확인 문구 | 덮어쓰기·삭제·외부 발송 도구의 `description`에 호출 전 사용자 확인이 있는지 | FAIL |
| annotations | spec과 같은지. 조회 도구에 `readOnlyHint: true`가 없으면 기본값(`destructiveHint: true`)으로 취급됨. spec에 `없음 — SDK 함수가 등록`으로 적힌 Code Mode 도구는 위반이 아님 | CONDITIONAL |
| 서버 기본 호출 한도·쓰기 감사 기록 | `## Server`에 적은 방식이 구현됐는지. 감사 기록에는 사용자·도구·인자 요약·결과·시각이 남는지 | CONDITIONAL |
| 개인정보·응답 필드 | 도구 응답이 spec의 응답 필드·개인정보 처리와 같은지. 가리기로 한 필드를 돌려주면 위반 | FAIL |
| 설명 일치 | 코드 `description`이 spec 에이전트 설명과, 서버 `instructions`가 spec 서버 안내문과 같은지. 다르면 계약 변경 기록(`integration-notes.md`·구현 로그)이 있는지 | CONDITIONAL |
| 실행 에러 | 구성 대상 에러를 `isError: true` 결과와 spec의 모델용 문구로 돌려주는지 | CONDITIONAL |
| Code Mode (`execute`) | spec `## Server`의 `도구 방식`에 적은 막는 수단(좁힌 토큰, 요청을 보내는 서버 함수의 메서드·경로 허용 목록, 샌드박스 외부 네트워크 차단, 실행 시간·호출 수 한도, 실행 코드·호출 감사 기록)이 코드에 있는지, 토큰이 호출한 사용자 권한을 넘지 않는지, 덮어쓰기·삭제·외부 발송·결제가 `execute` 범위 밖인지 | FAIL |
| Code Mode (`code`) | 감싼 서버에 덮어쓰기·삭제·외부 발송·결제 도구가 등록돼 있지 않은지(있으면 사용자 확인 없이 `code` 안에서 불림), spec에 적은 막는 수단이 코드에 있는지. 감싼 도구 각각은 위의 구성 대상 경유·권한 전달 등 같은 검사로 판정 | FAIL |

판정 규칙:
- **근본 원인 1건으로 셉니다.** 하나의 원인이 여러 검사에 걸리면(예: 직접 UPDATE → 권한 검사·경유 표시·멱등성 모두 어긋남) 근본 원인만 판정에 세고 파생 결과는 같은 행에 적습니다.
- **코드로 확인할 수 없으면 `UNVERIFIED`입니다.** 호출은 있는데 구현 소스가 없거나 반환값을 버리는 등 동작을 확인할 수 없으면 위반도 통과도 아닌 `UNVERIFIED`로 적고, PASS 근거로 쓰지 않습니다.
- **spec에 비교 기준이 없으면 설계 보완입니다.** 모델용 문구·도구별 한도·서버 안내문 같은 기준이 spec에 없으면 구현 위반으로 세지 않고 "설계 보완 필요 — mcp-spec.md"로 따로 적습니다.
- `api-spec.md`가 있으면 구성 엔드포인트가 그 문서와 Phase 3 결과에 실재하는지도 봅니다. 없으면 호출 지점만 대조하고 그 사실을 적습니다.

#### 3A-4. tools/list 대조 (실행 가능할 때)

서버를 실행할 수 있으면 MCP 클라이언트로 `tools/list`를 호출해 3A-1 결과(이름·annotations·설명)와 대조하고, 서버가 보낸 `instructions`도 확인합니다. `codeMcpServer()`를 쓴 서버는 `code`만 나오는 것이 정상이고, 감싼 도구는 3A-1의 정적 결과로 판정합니다. 실행할 수 없으면 이 단계만 `NOT RUN`으로 적고 정적 결과로 판정합니다.

#### 3A-5. MCP 검증 결과

```markdown
## MCP 일치 검증 결과

| Tool | Spec | Code | 구성 대상 경유 | annotations | 한도·기록 | 상태 |
|------|------|------|----------------|-------------|-----------|------|
| find_users | ✅ | ✅ | ✅ GET /api/users | ✅ | ✅ | 일치 |
| update_user_role | ✅ | ✅ | ❌ db.users.update 직접 호출 (src/mcp/tools.ts:42) | ✅ | ✅ | FAIL — 구성 대상 우회 |
| export_all_users | ❌ | ✅ | — | — | — | FAIL — 미승인 노출 |

tools/list 대조: NOT RUN (서버 실행에 DB 필요)
```

요약 수치: `MCP 일치 = 3A-3에서 FAIL·CONDITIONAL·UNVERIFIED가 없는 spec 도구 수 / spec 도구 수`, 미승인 노출 건수는 따로 적습니다.

---

**Phase 4: QA 시나리오 검증**

선택한 계획에 기록된 QA 원본(기본 `<planning_dir>/qa-scenarios.md`)에서
`ID | 케이스 | 입력 | 기대 결과 | 관련 AC` 표, `TC-ID | 시나리오 | 입력 | 기대 결과 | 우선순위` 표와
기존 체크박스를 읽습니다. 원래 ID·관련 AC(여러 개 또는 `—`)·우선순위와 원본 열을 보존합니다.
ID 없는 항목은 원본 위치로 구분합니다. 중복 ID나 기대 결과 충돌은 해소 전까지 `UNVERIFIED`입니다.

1. 대상별로 Phase 2와 위 **실행 증거 대조**의 조건을 충족한 로그를 연결합니다. 실측이 기대와
   일치하면 PASS, 반증이나 확인된 미구현은 FAIL입니다. 정적 구현만 확인하거나 결과에 빠진
   사례는 `NOT RUN`, 결과를 확인할 수 없으면 `UNVERIFIED`로 사유를 적습니다.
2. 원본 대상과 결과를 대조합니다. 정상·에러·엣지별로 미실행도 분모에 두고 재시도한 ID는
   최종 결과 한 건만 셉니다. 보충 사례는 구분합니다. 필수 실패는 FAIL이며 필수 미검증,
   미해결 충돌이나 기록된 원본 누락이 남으면 PASS를 내리지 않습니다.
3. 감리 판정은 `verify-report.md`에 적고 Minos의 결과 열을 덮어쓰지 않습니다. 쓰기가 허용된
   기존 체크박스 형식에서만 실행 통과를 `[x]`로, 나머지를 `[ ]`로 갱신합니다.
   읽기 전용이면 응답으로만 보고합니다.

| 원래 ID | 관련 AC | 감리 판정 | 실행 근거 또는 미실행 사유 |
|---|---|---|---|
| QA-07 | AC-03-2 | PASS | Phase 2의 대여 신청 검사에서 201과 반납 예정일 확인, logs/loan.log |
| TC-002 | — | NOT RUN | 테스트 계정 없음 |

---

**Phase 4A: 완료 기준 이행 감리**

1. 젭마인 `references/acceptance-checklist-guide.md`의 **시작·재개·완료 전 대조**에 따라
   `sections/index.md`의 SECTION_MANIFEST와 해당 `sections/section-*.md`의 Acceptance Criteria를
   `checklist.md` 및 `checklist-status.md`와 대조합니다. 집계본이 없거나 낡아도 섹션의 유효 AC를
   모두 확인합니다. 처음부터 섹션이 없는 계획은 승인된 `checklist.md`를 기준으로 삼습니다.
2. 정본에 `(삭제 — 사유)`로 남은 ID는 이력만 보존하고 집계·수리에서 제외합니다. 누락된 섹션을
   삭제로 추정하지 않습니다. 정본 유실·중복 ID·출처 불명 행은 `UNVERIFIED`로 남기고 빈 장부나
   확인된 일부 행만으로 전체 통과를 선언하지 않습니다.
3. 장부가 없으면 "이행 장부 없음"을 경고합니다. 누락 행과 기존 상태를 구분하고, 모든 유효 AC의
   검증 열과 실제 증거를 확인합니다. 장부에 추가된 검사도 실제 변경의 분기·예외와 대조합니다.
   재검증 대기 항목은 기존 결과만으로 통과시키지 않습니다. Phase 2에서 같은 명령을 실행했다면 그 로그로 해당 assertion을
   확인합니다. 이번 감리에서 아직 실행하지 않은 `proved`의 인용 검사·관찰은 허용 범위에서 재현합니다.
4. 현재 증거로 충족하면 `proved`, 정적 확인만 있거나 인용 증거를 재현할 수 없으면 `weak`,
   증거가 없으면 `missing`, 반증이 있으면 `contradicted`입니다. 같은 AC의 다른 사례가 통과하거나
   재검증이 막혀도 반증은 해당 사례가 통과할 때까지 유지합니다. 필수 사례가 모두 확인되어야
   `proved`입니다. 유효 AC 수를 분모로 집계하고 [SKILL.md](../SKILL.md) Phase 4A의 등급을 적용합니다.

감리는 정본·집계본·장부를 수정하지 않습니다. 감리 결과, 장부와 다른 행과 누락 ID는 구현 리더에게
반환합니다. 장부 누락만으로 구현 결함을 추정하거나 수리하지 않습니다.

---

**Phase 5: 프로세스 도면 검증** — flow-diagrams 기반 (도면이 있는 프로젝트만)

`<planning_dir>/flow-diagrams/`가 존재하면 실행.
Argos가 해석한 `MODULE_SKILL[flow-verifier]`를 직접 읽고 verify 모드를 적용합니다. 모듈이 없으면
SKILL.md의 Phase 5 native fallback을 실행하고 `source: native-fallback`을 기록합니다.

#### 5-1. 도면 인덱스 로드

`flow-diagrams/index.md`를 읽어 모든 프로세스 다이어그램 목록과 섹션 매핑 추출.

#### 5-2. 프로세스별 코드 대조

각 `.mmd` 파일에 대해:

| 검증 항목 | 확인 방법 |
|-----------|-----------|
| **노드 존재** | 다이어그램의 각 노드에 대응하는 코드(함수/메서드/조건문)가 있는가 |
| **분기 완전성** | 모든 분기(if/else, switch)가 코드에 구현되었는가 |
| **경로 순서** | 코드 실행 순서가 다이어그램 화살표 방향과 일치하는가 |
| **에러 처리** | 에러 경로 노드에 대응하는 예외 처리가 있는가 |
| **누락 경로** | 코드에만 있는 경로가 있는가 (다이어그램 업데이트 필요) |

#### 5-3. 도면 검증 결과

```markdown
## 프로세스 도면 검증 결과

| 프로세스 | 다이어그램 | 전체 노드 | 매칭 | 누락 | 매칭률 |
|----------|-----------|-----------|------|------|--------|
| 사용자 인증 | user-auth.mmd | 10 | 10 | 0 | 100% |
| 주문 처리 | order-process.mmd | 15 | 12 | 3 | 80% |
| 결제 | payment.mmd | 8 | 8 | 0 | 100% |

### 누락 노드 상세
| 프로세스 | 노드 | 상태 | 비고 |
|----------|------|------|------|
| 주문 처리 | ValidateStock | ❌ | 재고 검증 로직 미구현 |
| 주문 처리 | SendNotification | ❌ | 알림 발송 미구현 |
| 주문 처리 | UpdateInventory | ❌ | 재고 차감 미구현 |
```

---

---

**Phase 6: 디자인 준수 검증** — design-system.md 기반 (UI 프로젝트만)

`<planning_dir>/design-system.md` 또는 프로젝트 루트의 `design-system.md`/`DESIGN.md`가 존재하면 실행.

#### 6-1. 디자인 토큰 준수 검사

design-system.md에서 정의된 토큰을 추출하고, 실제 코드에서 사용 여부를 확인:

| 검증 항목 | 확인 방법 |
|-----------|-----------|
| **CSS 변수 정의** | `:root` 또는 `tailwind.config.*`에 토큰이 반영되었는가 |
| **색상 하드코딩** | `#` 또는 `rgb(` 패턴이 토큰을 우회하고 있지 않은가 (Grep: `style=.*#[0-9a-f]`, `bg-\[#`) |
| **폰트 하드코딩** | `font-family` 직접 지정이 디자인 시스템과 불일치하지 않는가 |
| **간격 하드코딩** | `px` 직접 값이 토큰 스케일(4px 단위)과 맞지 않는가 |
| **라운딩 일관성** | `rounded-*` 값이 design-system의 radius 토큰과 일치하는가 |

결과 형식:
```markdown
### 디자인 토큰 준수율

| 토큰 카테고리 | 정의됨 | 코드 적용 | 우회 | 준수율 |
|--------------|--------|-----------|------|--------|
| 색상 | 8개 | 6개 | 2건 | 75% |
| 폰트 | 3개 | 3개 | 0건 | 100% |
| 간격 | 5개 | 4개 | 3건 | 57% |
| 라운딩 | 3개 | 3개 | 0건 | 100% |
```

#### 6-2. AI Slop 탐지

`MODULE_ROOT[frontend-design]/references/ai-slop-blacklist.md`를 직접 읽은 공유 블랙리스트 기반입니다.
파일이 없으면 아래 축약 검사만 실행하고 전체 블랙리스트 커버리지는 `UNVERIFIED`로 기록합니다.

**10항목 블랙리스트 검사** (Grep + 시각 판단):

| # | 탐지 대상 | Grep 패턴 |
|---|----------|----------|
| 1 | 보라/인디고 그라데이션 | `from-purple`, `from-indigo`, `linear-gradient.*purple` |
| 2 | 3열 대칭 피처 그리드 | `grid-cols-3` + 반복 아이콘+제목+설명 구조 |
| 3 | 원형 배경 아이콘 | `rounded-full.*bg-` + SVG/아이콘 |
| 4 | 전부 가운데 정렬 | `text-center` 연속 3+ 컨테이너 |
| 5 | 균일 둥근 모서리 | 동일 `rounded-*` 값이 카드/버튼/입력 전체에 적용 |
| 6 | 장식용 블롭/웨이브 SVG | `blob`, `wave`, 장식 목적 `absolute` SVG |
| 7 | 과사용 폰트 | `font-family.*Inter`, `font-family.*Roboto` (프라이머리 사용) |

**Hard Rejection 7개 검사** (시각 판단 — 서버 실행 중이면 스크린샷 참조):
1. 제네릭 SaaS 카드 그리드가 첫 인상
2. 이미지에 기대는 약한 브랜드
3. 강한 헤드라인 + 액션 없음
4. 텍스트 뒤 복잡한 이미지
5. 같은 무드 문구 반복
6. 내러티브 없는 캐러셀
7. 카드 쌓기로 만든 앱 UI

결과: 블랙리스트 항목 수 + Hard Rejection 발견 여부

#### 6-3. UI/UX 9영역 채점

`MODULE_SKILL[ui-ux-auditor]`에서 직접 읽은 채점 방법론을 적용하여 9영역 각각 0-10 채점합니다.
모듈이 없으면 아래 9영역을 native fallback으로 실행하고 실제 렌더 미관찰 영역을 명시합니다.

| 영역 | 가중치 | 채점 기준 요약 |
|------|--------|---------------|
| 다크/라이트 모드 | 10% | 하드코딩 색상, 테마 전환 |
| 반응형 | 15% | 브레이크포인트, 터치 타겟, 가로 스크롤 |
| 접근성 | 15% | alt, aria, 대비, 키보드, 시맨틱 |
| 로딩 상태 | 10% | Skeleton, 빈 상태, 에러 UI |
| 폼 UX | 10% | 유효성 검사, 포커스, 자동완성 |
| 네비게이션 | 10% | 활성 표시, 뒤로가기, 브레드크럼 |
| 타이포/간격 | 15% | 계층, 줄 간격, 일관성 |
| 애니메이션 | 10% | 호버, 전환, reduced-motion |
| AI Slop | 5% | 블랙리스트 항목 수 |

가중 총점 → A~F 등급:

| 등급 | 점수 |
|------|------|
| A | 9.0+ |
| B | 7.0-8.9 |
| C | 5.0-6.9 |
| D | 3.0-4.9 |
| F | 0-2.9 |

결과 형식:
```markdown
### UI/UX 스코어카드

| 영역 | 점수 | 주요 이슈 |
|------|------|----------|
| 다크/라이트 모드 | 7/10 | 하드코딩 2건 |
| 반응형 | 5/10 | sm: 브레이크포인트 누락 |
| ... | ... | ... |

**총점: {X.X}/10 (등급: {A~F})**
```

---

---

**Phase 7: 보안 검증** — 항상 실행. Argos가 해석한
`MODULE_ROOT[code-reviewer]/references/security-audit.md`를 직접 읽어 `comprehensive` 계약을
적용합니다. 모듈 또는 참조가 없으면 SKILL.md의 한정된 native fallback만 실행하고 빠진 영역을
`NOT RUN`으로 남깁니다.

- 순서: 신뢰 경계 → SKILL.md 7-0의 공식 권고 확인 → 시크릿 → 공급망 → CI/CD → 코드·데이터 경계 → STRIDE·LLM → 배포·운영 증거 대조
- 비밀값 원문을 출력하는 raw grep·`git log -p`는 금지합니다. scanner가 없으면 값이 아닌
  경로·줄·마스킹된 지문만 수집하고 해당 영역을 `NOT RUN` 또는 `UNVERIFIED`로 남깁니다.
- 테스트·예제·주석을 일괄 false positive로 제외하지 않고 문맥, reachability, exploitability,
  impact와 외부 검증을 근거로 판정합니다.
- 공식 권고와 조치, Findings, Coverage Gaps를 기존 Phase 7 보고에 넣고 SKILL.md의 등급 영향을 적용합니다.

---

메인 컨텍스트만 Phase 0 + Phase 1 + Phase 2 + Phase 3 + Phase 3A + Phase 4 + Phase 4A + Phase 5 + Phase 6 + Phase 7
결과를 합쳐 `<planning_dir>/verify-report.md`를 작성합니다. 위임된 읽기 전용 작업은 결과만 반환합니다.

### 검증 결과 보고

사용자에게 결과 제시:
- 보안 검증이 포함되면 Phase 7의 보안 판단과 미해결 항목을 먼저 보고
- 전체 충족률 (%)
- 카테고리별 상세 (기능/품질/런타임)
- 빌드/테스트 통과 여부
- 누락 항목 목록

---

## 자동 수정 (Healer)

**PASS인 경우:** 자동 수리는 건너뛰고 아래 최종 재점검을 수행합니다.

**CONDITIONAL 또는 FAIL인 경우:** [SKILL.md](../SKILL.md)의 `결과 보고 및 자동 수정`에 따라
현재 승인된 수리 범위만 진행합니다. `--report-only`·읽기 전용에서는 이 단계와 파일 기록을
수행하지 않습니다. 설계 계약 변경이나 외부 권한이 필요한 일은 자동 수리에 포함하지 않습니다.

수리 시작 전에 같은 문서의 resolver로 `systematic-debugging`의 exact `SKILL.md`를 읽고
**Harness Integration**을 적용합니다. 원인 분석의 정본은 그 모듈이며 여기서는 감리 항목·AC,
허용 범위, 기존 수정 이력과 판정만 연결합니다. 모듈이 없을 때의 한정된 native fallback도
SKILL.md를 따르고 누락을 PASS로 보고하지 않습니다.

### 1단계: 수정 가능 여부 분류

verify-report.md의 실패 항목에 대해 계약 위치와 실패 증거를 확인한 뒤 수정 가능 여부를 분류합니다.
파일 존재·난이도·에러 문구만으로 원인을 확정하지 않습니다. 문서 경고나 미확인 전제는
실제 코드 결함과 구분하고, 재현·검증할 수 없으면 `UNVERIFIED`와 필요한 조건을 기록합니다.

| 분류 | 기준 | 예시 |
|------|------|------|
| **🟢 자동 수정 가능** | 계약·원인·허용 수정 범위와 재검증 수단이 확인됨 | 누락된 함수 구현, 누락된 라우트 추가, 누락된 에러 핸들링, 테스트 코드 작성, 타입 추가 |
| **🟡 부분 수정 가능** | 확인된 부분만 안전하게 수정 가능; 남은 전제는 미해결 | 외부 API 연동, DB 마이그레이션 등의 독립적으로 검증 가능한 부분 |
| **🔴 수동 확인 필요** | 코드만으로 해결 불가 | 환경 설정 문제, 인프라 변경, 서드파티 인증/키, 설계 변경 필요 |

### 2단계: 자동 수정 실행

🟢/🟡 항목을 Phase별로 묶어 처리하되 각 항목은 가설 하나와 최소 변경을 검증합니다.
여러 수정이 같은 원인을 다루면 근거를 연결하고, 실패한 가설 위에 무관한 수정을 누적하지 않습니다.

```
수정 순서:
1. Phase 1 누락 (기능 미구현) → 코드 생성/수정
2. Phase 3 누락 (API 미구현) → 라우트/핸들러 추가
2a. Phase 3A 위반 (MCP) → 미승인 노출 도구는 등록만 끄고(핸들러 코드는 남김) 노출 여부를 사용자 결정 항목으로 보고 — 노출을 켜는 것은 사용자 확인 대상이라 감리가 spec에 등록하지 않음. 구성 대상 우회는 경유로 수정, 한도·확인 문구·annotations 보완
3. Phase 4 실패 (QA 시나리오) → 명세와 다른 테스트를 먼저 교정하고 재실행한 뒤 확인된 구현 결함 수정 또는 누락 검사 보강
3a. Phase 4A 미이행 (AC missing·contradicted) → 해당 AC 구현 또는 반증 원인 수정 후 증거 확보
4. Phase 5 누락 (도면 미매칭) → 누락 노드 구현
5. Phase 2 실패 (빌드/테스트) → 컴파일 에러, 테스트 실패 수정
```

**수정 시 규칙:**
- 기존 코드 구조와 패턴을 따름 (새 파일보다 기존 파일 수정 우선)
- spec.md/api-spec.md/flow-diagrams의 명세를 정확히 따름
- 🟡 항목은 검증 가능한 부분만 수정하고 남은 계약은 미해결로 보고. 스캐폴딩·TODO는 완료 증거가 아님
- 기존 사용자 변경과 다른 작업은 보존. 복구가 필요하면 기준점이 확인된 이번 실험의 변경만 복구

기존 `verify-report.md`의 수정 이력에 항목 ID·계약 근거·재현 명령/관측·가설·변경·검증 결과·
사용한 라운드를 연결합니다. 원래 실패와 후속 결과를 보존하며 화면에는 간단히 요약합니다:
```
🔧 수정: {항목명}
   파일: {파일경로}:{라인}
   내용: {수정 요약}
```

### 3단계: 수정 후 재검증

개별 수정 직후에는 **영향받은 Phase만** 재실행합니다. 이는 아래 최종 재점검을 대체하지 않습니다.
원래 실패를 확인한 검사와 영향받는 정상·거부·회귀 사례로 결과를 검증합니다.
영향 밖의 기존 성공 증거는 위 **실행 증거 대조**에 따라 재사용하고 실제 실행하지 못한 검사는 `NOT RUN`으로 남깁니다.

```
재검증 대상 결정:
- 코드를 수정했으면 → Phase 1 (정적) + Phase 2 (런타임) 재실행
- API 라우트를 추가했으면 → Phase 3 재실행
- MCP 도구를 고쳤으면 → Phase 3A 재실행
- QA 시나리오 관련 수정이면 → Phase 4 재실행
- 완료 기준에 영향이 있으면 → Phase 4A의 관련 AC와 실행 증거 재확인
- 도면 노드 구현이면 → Phase 5 재실행
```

재검증 결과를 `verify-report.md`에 **추가** (기존 결과 유지, 수정 후 결과 아래 추가):

```markdown
---

## 자동 수정 후 재검증 (Round 2)

### 수정 항목
| # | 항목 | Phase | 분류 | 수정 내용 |
|---|------|-------|------|-----------|
| 1 | {항목명} | P1 | 🟢 | {수정 내용} |
| 2 | {항목명} | P3 | 🟡 | {수정 내용 + TODO 위치} |

### 재검증 결과
| Phase | 수정 전 | 수정 후 | 변화 |
|-------|---------|---------|------|
| Phase 1 | 75% | 95% | +20% |
| Phase 3 | 60% | 90% | +30% |
```

### 최종 재점검

1차 검사와 허용된 수리가 끝나면, 최초에 결함이 없어도 별도 관점의 재점검을 한 번 수행합니다.
선택된 전체 감리 범위에서 요구사항·AC와 1차 검사 결과를 다시 대조하고 주요 분기·예외·권한과
누락 가능성을 검토합니다. 선택한 범위의 핵심 사용자 흐름과 적용 가능한 API의 정상·거부·경계값 사례를 현재
버전에서 실제로 다시 실행합니다. 원문과 승인된 변경에서 기대 결과를 먼저 정하고, 구현과 기존 테스트가
같이 놓칠 수 있는 조건을 구별하는 대조군과 반례를 보충합니다.

- 수량 제한은 전체 개수와 개별 항목의 크기, 변환 전후 수량을 구별하도록 한 번에 한 조건만 바꿉니다.
- 실행 환경별 의무는 진입점과 설정 분기를 추적합니다. 실제 환경은 유지한 채 예외를 켜는 인자나 환경 변수만
  바꿔도 제약을 우회할 수 있는지 격리해서 실행합니다. 설정 이름이나 기동 메시지 대신 실제 동작을 관찰합니다.

원문 위치·관련 AC/QA·입력과 환경·기대값·실측값·증거 경로를 연결합니다. 원문 위반은 장부 통과와
무관하게 보고하고 해당 AC는 `contradicted`로 판정합니다. 필수 반례를 실행하지 못하면 `NOT RUN`과
사유를 남기고 PASS를 금지합니다. 범위 밖 Phase를 추가하거나 명세에 없는 기능을 미구현으로 단정하지 않습니다.

재점검에서 새 결함이 발견되면 기존 Healer에 되돌려 계약·재현·권한을 확인하고 허용된 수리와 원래
검사 및 영향 회귀를 수행한 뒤 최종 재점검을 다시 합니다. 항목당 기존 2라운드 제한과 사용한 횟수를
유지합니다. 전체 최종 재점검은 기본 최대 2회(사용자가 더 작게 지정하면 그 값)입니다. 마지막 회차에서
새 결함이 발견되면 허용된 수리와 원래 검사·영향 회귀를 수행하되, 수리 후 전체 최종 재점검은
상한 소진으로 `NOT RUN`이라 기록하고 최종 PASS를 내리지 않습니다. 차단·소진과
필수 미실행은 PASS가 아닙니다. 사용자가 지정한 범위·읽기 전용·`--report-only` 조건을 유지합니다.

최종 보고에는 1차 발견, 수정과 원래 재현 결과, 각 재점검의 코드 버전·범위·실행 명령/관찰·결과,
새 결함과 남은 항목, 실행하지 못한 검사와 이유를 구분합니다. Minos의 동일 버전·환경 증거는 해당
검사의 보조 근거로 사용할 수 있으나, 별도 실행 여부를 명시하고 이 재점검에서 요구한 실제 재실행을
과거 결과로 대체하지 않습니다. Minos를 자동 호출하거나 설치했다고 가정하지 않습니다.

### 4단계: 최종 보고

```
🏥 Healer 결과:
   수정 시도: {N}건
   성공: {N}건
   부분 수정 (TODO): {N}건
   수동 확인 필요: {N}건

   충족률: {before}% → {after}%
```

🔴 수동 확인 필요 항목이 있으면 목록 출력:
```
⚠️ 수동 확인 필요:
  1. {항목명} — {사유}
  2. {항목명} — {사유}
```

### 5단계: 최종 판정 갱신

API 관련 최종 판정에는 `SKILL.md`의 Phase 7-3a 게이트를 우선 적용한다. 관련 수정 후에는 해당
직접 요청과 저장/부수 효과 검증도 재실행한다. 아래 표의 모든 실패 해소는 필수 `NOT RUN` 해소까지
포함한다. 미실행이 남으면 최대 CONDITIONAL, 우회가 남으면 해당 게이트 FAIL 및 최종 PASS 금지다.


재검증 결과로 Grade를 다시 판정:

| 재검증 결과 | 판정 |
|-------------|------|
| 필수 실패·미실행 해소, 현재 범위의 필수 검증 통과 | PASS → 준공 승인 |
| 단순 문서 경고 또는 필수 실패가 없는 미확인 항목만 남음 | 해당 Phase 기준에 따라 CONDITIONAL; 미실행 범위 명시 |
| 필수 기능·AC·보안 실패 또는 해당 실패의 수정 상한 소진 | FAIL 유지; 수동 확인 필요로 분류해도 등급을 낮추지 않음 |

> **재시도 제한:** SKILL.md가 정한 항목당 **최대 2라운드**(사용자가 정한 더 작은 상한 우선)를 적용합니다. 재개는 기존 `verify-report.md`의 사용 횟수를 이어받으며 작업자·모듈 교체로 초기화하지 않습니다. 소진된 항목은 추가 수정 없이 미해결 원인·다음 확인 조건을 보고하고, 독립적으로 진행 가능한 다른 항목은 계속합니다.
