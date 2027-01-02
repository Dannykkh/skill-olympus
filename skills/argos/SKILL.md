---
name: argos
description: 준공검사 감리 스킬. 설계 산출물(spec, api-spec, qa-scenarios, flow-diagrams) 대비 구현을 정적·런타임·API·QA·도면·보안 관점으로 검증한다. 일반 diff 품질은 가용한 CLI 네이티브 리뷰에 위임하고 spec 대비 감리는 직접 소유한다. /argos로 실행한다.
---

# Argos (아르고스) — 100개의 눈으로 검증하는 감리

> **아르고스 판옵테스(Argus Panoptes)**: 100개의 눈을 가진 그리스 신화의 감시자.
> 설계 도면과 스펙 대비 구현 상태를 빠짐없이 검증합니다.

## GS 작업을 전달받은 경우에만

GS 인증 사전점검에서 등급·기관 기준·run_dir을 전달받으면 `gs-certification` 모듈을
프로젝트 실제 경로 → 현재 CLI 활성 루트 → SKILLS-CATALOG.md의 정확한 source-only 경로로 해석한다.
그 SKILL.md를 읽고 부모 디렉터리의 `references/argos-gs-audit.md`를 적용한다.
GS 입력이 없는 일반 실행은 기존 절차를 따른다. 필수 참조 누락은 NOT RUN으로 반환한다.
사용자의 점검/수정 권한과 GS 출력 경로를 우선하고 기존 latest 보고서를 덮어쓰지 않는다.

## Quick Start

```
/argos                              # planning_dir 자동 탐색
/argos docs/plan/my-feature         # 특정 계획 디렉토리 지정
/argos --phase 5                    # 특정 Phase만 실행
```

**공식 호출명:** `/argos` (별칭: `아르고스`, `감리`)

`--report-only`는 기존 보고서 표시만 수행합니다. 사용자가 검토만·읽기 전용을 요청했다면
검증 결과를 응답으로 제공하고 소스·테스트·설계·보고서 파일을 수정하지 않습니다.
아래 자동 수정은 현재 요청에서 수리가 허용된 범위에만 적용합니다.

## 내부 소스 모듈 해석 계약 (필수)

`code-reviewer`, `flow-verifier`, `frontend-design`, `ui-ux-auditor`, `systematic-debugging`은 Argos 안에서
호출하는 등록 스킬이 아니라, 절차와 기준을 직접 읽는 source-only 내부 모듈입니다. 각 이름에 대해
해석된 `SKILL.md` 절대경로를 `MODULE_SKILL[name]`, 그 부모 디렉터리를
`MODULE_ROOT[name]`으로 기록합니다.

`systematic-debugging`은 CONDITIONAL/FAIL 항목의 승인된 수리에 진입할 때만 읽습니다.
일반 검사·PASS·보고 전용 경로에서는 로드하지 않습니다.

각 모듈을 처음 쓰기 전에 다음 순서로 해석합니다.

1. 프로젝트 루트의 `skills/<name>/SKILL.md`가 **실제 파일로 존재하고 frontmatter의 `name`이
   정확히 `<name>`일 때만** 그 절대경로를 사용합니다. 없거나 이름이 다르면 프로젝트의 다른
   경로를 추측하지 않고 2번으로 갑니다.
2. 없으면 현재 런타임의 활성 루트에서 정확한 `skills/<name>/SKILL.md`를 확인합니다. Codex는
   `$CODEX_HOME/skills`(미설정이면 `~/.codex/skills`), Claude와 Grok 호환 표면은
   `~/.claude/skills`, Antigravity는 `~/.gemini/antigravity-cli/skills`입니다. 파일 존재와 frontmatter 이름이
   모두 일치할 때만 사용하고, 아니면 3번으로 갑니다.
3. 없으면 현재 런타임의 전역 `SKILLS-CATALOG.md`를 읽습니다. Codex는
   `$CODEX_HOME/SKILLS-CATALOG.md`(미설정이면 `~/.codex/SKILLS-CATALOG.md`), Claude와
   Grok 호환 표면은 `~/.claude/SKILLS-CATALOG.md`, Antigravity는
   `~/.gemini/antigravity-cli/skills/.olympus/SKILLS-CATALOG.md`입니다. 첫 번째 셀이 정확히 `<name>`인 행
   (`| <name> | ... | ... | <읽을 경로> |`) 하나를 찾아 `읽을 경로`의 절대 `SKILL.md`를
   그대로 사용합니다. 정확한 이름의 행이 0개이거나 2개 이상이면 해석 실패이며 다른 행이나
   레지스트리 경로를 추측하지 않습니다.
4. 해석한 파일의 존재를 확인하고 `SKILL.md` 전체를 읽은 뒤에만 그 모듈의 기준을 적용합니다.
   참조 파일은 `MODULE_ROOT[name]/references/...`, 스크립트는
   `MODULE_ROOT[name]/scripts/...`로부터 절대경로를 만듭니다.

이 과정은 모듈 읽기이지 스킬 호출이 아닙니다. `/code-reviewer`, `/flow-verifier`,
`/frontend-design`, `/ui-ux-auditor`, `/systematic-debugging`을 호출하거나 스킬 레지스트리에 등록됐다고 가정하지 않습니다.
프로젝트·활성 루트 파일도 없고 카탈로그의 정확한 행·`읽을 경로`·필수 참조 중 하나라도 없으면 보고서의
`Module Coverage`에 경로와 이유를 기록하고 아래의 한정된 native fallback을 사용합니다. fallback도
실행할 수 없는 검사는 `NOT RUN` 또는 `UNVERIFIED`로 남기며 PASS로 바꾸지 않습니다.

| 모듈 | 한정된 native fallback |
|------|------------------------|
| `flow-verifier` | Phase 5의 노드·분기·순서·오류·코드에만 있는 경로 대조를 직접 수행하고 `source: native-fallback` 표기 |
| `frontend-design` | 이 문서와 verify-protocol에 적힌 축약 블랙리스트만 검사하고 전체 블랙리스트 커버리지는 `UNVERIFIED` |
| `ui-ux-auditor` | Phase 6의 9영역을 실제 렌더 우선으로 점검. 렌더 불가 시 `static-only`와 미관찰 영역을 명시 |
| `code-reviewer` | Phase 7에서 신뢰 경계, 마스킹된 시크릿 위치, 설치된 감사 도구, 입력·권한 경계, STRIDE만 점검하고 빠진 영역은 `NOT RUN` |
| `systematic-debugging` | 모듈 적용은 `NOT RUN`. 허용된 수리만 기존 실패 증거·계약과 관측 대조·가설 하나·최소 수정·원래 검사와 관련 회귀로 한정해 native로 진행. 재현·검증 불가 항목은 `UNVERIFIED` |

## 파이프라인 위치

```
/zephermine (설계사)  →  /agent-team (포세이돈)  →  /argos (감리)  →  /minos (실사)
     도면 생성               섹션 기반 구현           준공검사          런타임 테스트
```

## CRITICAL: First Actions

### 1. Print Intro

```
아르고스(Argos) — 100개의 눈으로 감리 시작
순서: Detect → Phase 0 (CPS 추적) → Phase 1 (정적) → Phase 2 (런타임) → Phase 3 (API) → Phase 3A (MCP) → Phase 4 (QA) → Phase 4A (완료 기준) → Phase 5 (도면) → Phase 6 (디자인) → Phase 7 (보안) → Phase 8 (도메인사전) → 수리 → 최종 재점검 → Report
```

### 2. Resolve Planning Directory

계획 산출물 디렉토리를 찾습니다:

1. 명시한 경로 또는 현재 실행에서 인계받은 `planning_dir`를 사용합니다. 지정한 계획의 파일이 없어도 다른 계획을 대신 읽지 않습니다.
2. 단독 실행에서 경로가 없을 때만 `docs/plan/*/spec.md`를 탐색합니다. `archive/` 경로는 제외합니다.
3. 대상이 불명확하면 경로를 확인합니다. 무인 실행이면 미확정 범위를 `UNVERIFIED`로 반환합니다.

### 3. Scan Artifacts

`<planning_dir>/`에서 검증 대상 파일을 확인:

```
필수:
  spec.md              → Phase 0 (CPS 추적, Context Map/Problem Statement 있을 때)
                       → Phase 1 (정적 검증)

선택 (있으면 해당 Phase 실행):
  sections/index.md    → Phase 0-2, 0-3 (없으면 해당 서브체크 건너뜀)
  api-spec.md          → Phase 3 (API 일치)
  mcp-spec.md          → Phase 3A (MCP 일치, `NOT APPLICABLE: no MCP`면 사유만 확인)
  qa-scenarios.md      → Phase 4 (QA 시나리오)
  sections/의 AC, checklist.md 또는 checklist-status.md → Phase 4A (완료 기준 이행)
  flow-diagrams/index.md      → Phase 5 (도면 대조)
  docs/domain-dictionary.md   → Phase 8 (도메인사전 감리)
```

**spec.md조차 없으면:** 에러 메시지 출력 후 종료.
```
❌ 검증 대상 없음: spec.md를 찾을 수 없습니다.
   /zephermine으로 설계를 먼저 완료하세요.
```

상태 출력:
```
📋 검증 대상:
  ✅ spec.md (CPS)     → Phase 0 (Context Map + Problem Statement 감지됨)
  ✅ spec.md           → Phase 1, 2
  ✅ sections/index.md → Phase 0 (에코시스템 커버리지)
  ✅ api-spec.md       → Phase 3
  ✅ mcp-spec.md       → Phase 3A
  ✅ qa-scenarios.md   → Phase 4
  ✅ checklist.md      → Phase 4A (장부: checklist-status.md 있음/없음)
  ✅ flow-diagrams/ (3개)     → Phase 5
```

---

## 검증 프로세스 (9 Phase: 0~8)

### Phase 0: CPS 추적성 검증

spec.md에 `## Context Map`과 `## Problem Statement`가 **모두 있는 경우만** 실행합니다.
없으면 아래 메시지 출력 후 Phase 1로 바로 진행:
```
ℹ️ CPS 섹션 미감지 — 레거시 계획, Phase 0 건너뜀
```

See [verify-protocol.md](references/verify-protocol.md) — Phase 0

#### 0-1. Problem → Solution 추적
Problem Statement의 각 문제(P1, P2, P3...)에 대해:
- spec.md Requirements에 대응하는 솔루션이 기술되어 있는가?
- 결과: ✅ 추적됨 / ❌ 솔루션 없음

#### 0-2. 에코시스템 → 섹션 커버리지
Context Map의 에코시스템 맵 각 시스템에 대해:
- `sections/index.md`에서 대응 섹션이 있는가?
- ⏭️ 제외 사유가 문서화되어 있는가?
- 결과: ✅ 커버됨 / ⏭️ 명시적 제외 / ❌ 누락

#### 0-3. Problem → 섹션 매핑
Problem Statement의 '해결 섹션' 열이 가리키는 섹션 파일이 실제로 존재하는가?
- 결과: ✅ 존재 / ❌ 파일 없음

#### 등급 영향
- Phase 0 전체 통과 → 다음 Phase로 진행
- Phase 0 일부 실패 → **CONDITIONAL** 등급 (FAIL이 아님 — 문서 수정으로 해결 가능)
- Healer 분류: "manual fix required" (자동 수정 불가, 설계 문서 수정 필요)

---

### Phase 1: 정적 검증

See [verify-protocol.md](references/verify-protocol.md) — Phase 1

서로 독립적인 **읽기 전용 검증 작업** 2개를 실행합니다. 이 이름은 의미 계약입니다.
현재 CLI가 제공하는 내장 탐색·검토 기능을 사용하되 특정 에이전트 이름이나 호출 인자 형식을
요구하지 않습니다. 각 작업은 spec과 코드를 읽고 근거가 있는 발견만 반환하며, 소스·계획 산출물·
`verify-report.md`를 수정하지 않습니다. 네이티브 병렬 위임이 가능하면 동시에 실행하고, 위임이
없거나 실패하면 메인 컨텍스트에서 아래 두 작업을 순차 수행합니다.

1. **기능 검증 작업**: spec.md의 기능적 요구사항 vs 실제 코드
   - 각 요구사항별 구현 여부 (✅/❌)
   - 누락된 기능 구체적 명시
   - 엣지 케이스 처리 확인

2. **품질 검증 작업**: 비기능 요구사항 + 코드 품질
   - 성능/보안/접근성 요구사항 충족 여부
   - 테스트 커버리지
   - 타입 안전성
   - 문서화 상태

**일반 코드 품질 층 — 네이티브 리뷰 엔진 위임 (native-first, code-reviewer 모듈과 동일 경로):**

품질 검증 중 spec과 무관한 일반 코드 품질(버그·타입 안전성·중복)은 자체 스캔을 중복하지 않고 네이티브 결과를 재사용합니다:

- 같은 대상 버전과 범위의 code-reviewer 보고서가 있으면 발견을 병합합니다. 변경·미확인 범위만 다시 검토합니다.
- Claude: Skill 목록에 `code-review`가 있으면 호출 (⚠️ `ultra` 호출 금지 — 클라우드 과금, 사용자 트리거 전용)
- Codex: `codex review --uncommitted` 또는 `--base <브랜치>`
- 네이티브 부재, 또는 감리 대상이 diff가 아니라 전체 코드베이스인 경우 → 위 품질 검증 체크리스트를 읽기 전용 작업자나 메인 컨텍스트에서 실행

병합 발견은 verify-report.md Phase 1에 `source: native`로 표기합니다.
**spec 대비 기능 검증(1번 작업)은 네이티브 diff 리뷰로 대체 불가** — diff 엔진은 spec을 모릅니다.

메인 컨텍스트만 두 축(기능 검증 + 품질 검증/네이티브 병합)의 결과를 정규화·중복 제거하고
정적 검증 보고서에 반영합니다. 위임된 작업은 보고서나 공유 상태를 직접 쓰지 않습니다.

담당 기능에 재시도·동시 변경·외부 연동·메시지 처리가 있으면 내부 모듈 해석 계약에 따라
`MODULE_ROOT[code-reviewer]/references/reliability-contract.md`를 직접 읽습니다. 적용된 멱등성·
원자성 경계·부분 실패 복구·데이터 일관성 계약을 구현과 대조하고, 관련 AC와 Phase 2~4의 실제
실행 증거를 연결합니다. 도면 유무와 관계없이 해당 범위만 확인하며 단일 DB에 분산 구조를 요구하지 않습니다.
미정인 계약은 설계 보완, 관측된 위반은 구현 결함, 참조 누락·미실행·관찰 불가는 `NOT RUN`/`UNVERIFIED`로
구분합니다. 정적 일치·응답 성공만으로 데이터와 외부 효과의 검증을 완료 처리하지 않습니다.

### Phase 2: 런타임 검증

빌드, 테스트, E2E를 검증합니다. Phase 2·4·4A의 동일 검사에는 [검증 절차](references/verify-protocol.md)
Phase 2의 **실행 증거 대조**를 적용합니다. 필수 재실행과 독립 최종 재점검은 유지합니다.

> 네이티브 `/run`·`/verify`와의 관계: 둘은 단발 동작 확인용이고, 이 Phase는 감리 보고서에 들어갈
> 구조화된 검증 결과(빌드/테스트/E2E 파싱)를 만들기 위한 자체 절차입니다 — 의도된 설계.

1. **프로젝트 감지**: package.json, pom.xml, pyproject.toml 등에서 기술 스택 자동 감지
2. **빌드 검증**: `npm run build`, `mvn compile` 등 실행
3. **단위 테스트**: `npm test`, `pytest` 등 실행 + 결과 파싱 (통과/실패/스킵)
4. **E2E 테스트**: Playwright/Cypress 감지 시 실행 (미감지 시 건너뜀)

### Phase 3: API 일치 검증

`api-spec.md`가 있는 경우만 실행.

See [verify-protocol.md](references/verify-protocol.md) — Phase 3

1. 코드에서 실제 API 라우트 추출 (Express/Next.js/Spring/FastAPI 패턴 감지)
2. API Spec 문서와 대조:
   - spec에 있고 코드에 있음 → ✅ 일치
   - spec에 있지만 코드에 없음 → ❌ 미구현
   - 코드에 있지만 spec에 없음 → ⚠️ 미등록
3. 중복 API 탐지 (단수/복수, 동사 중복)

### Phase 3A: MCP 일치 검증

`mcp-spec.md`가 있는 경우만 실행. 규약은 젭마인 `references/mcp-spec-guide.md`의 `## Conventions`입니다.

See [verify-protocol.md](references/verify-protocol.md) — Phase 3A

1. 코드에서 실제 등록된 MCP 도구(이름·annotations·설명·핸들러)와 서버 안내문(`instructions`)을 추출합니다.
2. `mcp-spec.md` `## Tools`와 대조합니다: 일치 / 미구현 / **미승인 노출**(코드에만 있는 도구 — 노출 기본 꺼짐 위반).
3. 도구마다 계약을 확인합니다: 구성 대상(엔드포인트·내부 명령) 경유와 DB·파일 직접 접근 없음, 호출한 사용자 권한을 그대로 전달, annotations, 호출 한도·중복 방지, 쓰기 감사 기록, 에이전트 설명과 서버 안내문이 명세와 같은지, 실행 에러가 `isError: true`와 모델용 문구로 나가는지.
4. 서버를 실행할 수 있으면 MCP 클라이언트로 `tools/list`를 호출해 1의 결과와 대조합니다. 못 하면 이 단계만 `NOT RUN`입니다.

`mcp-spec.md`가 `NOT APPLICABLE: no MCP`인데 코드에 MCP 서버가 있으면 미승인 노출로 봅니다.

**등급 영향:** 미승인 노출, 구성 대상 우회(DB·파일 직접 접근), 사용자보다 넓은 자격 증명으로 호출, 한도·중복 방지 없는 외부 발송·결제 도구, 덮어쓰기·삭제·외부 발송 도구의 사용자 확인 문구 누락, 가리기로 한 개인정보를 돌려주는 도구가 1개라도 있으면 FAIL. 명세 도구 미구현, annotations 누락·불일치, 서버 기본 호출 한도나 쓰기 감사 기록 없음, 설명이 명세와 다름(계약 변경 기록 없이)은 CONDITIONAL. 코드로 확인할 수 없는 항목은 `UNVERIFIED`, spec에 기준이 없는 항목은 설계 보완으로 따로 적습니다.

### Phase 4: QA 시나리오 검증

선택한 계획의 QA 원본에 [검증 절차](references/verify-protocol.md) Phase 4를 적용합니다.
원래 QA ID·관련 AC별로 실행 결과와 정적 확인을 구분합니다. 처음부터 대상이 없으면 생략하고,
기록된 원본이 사라졌으면 해당 범위를 `NOT RUN`으로 남깁니다.

### Phase 4A: 완료 기준 이행 감리

섹션 AC·집계본·장부 중 하나라도 있거나 기존 기록에 AC가 있으면 실행합니다.
젭마인 `references/acceptance-checklist-guide.md`와 [검증 절차](references/verify-protocol.md) Phase 4A를 따릅니다.

1. 정본의 유효 AC를 `checklist.md`와 `checklist-status.md`에 일대일 대조합니다. 장부에 없는 AC도 직접 확인합니다.
2. 감리 판정과 장부의 차이는 보고서에만 남깁니다. 두 AC가 서로 모순되면 **설계 결함 — 계약 변경 필요**로 분리합니다.
3. AI 품질 AC는 젭마인 `references/tripwire-guide.md`의 `처리 경계와 평가 재현성`으로 평가 조건과 사례별 실행 증거를 대조합니다. UI/API 테스트만으로 품질을 증명하지 않습니다. 재현 불가·평가셋/채점 기준이 다른 비교는 `weak`, 고정 기준에서 실제 실패하면 `contradicted`입니다. 품질 AC 자체가 빠졌으면 설계 보완으로 보고하고 AI 품질 검증을 PASS로 표시하지 않습니다.

**등급 영향:** 감리 판정에 `missing`·`contradicted`가 1개라도 있으면 FAIL입니다.
`weak` 또는 정본·ID 대조의 미해결 불일치가 남으면 최대 CONDITIONAL입니다.

### Phase 5: 프로세스 도면 검증

`flow-diagrams/`가 있는 경우만 실행.

See [verify-protocol.md](references/verify-protocol.md) — Phase 5

`MODULE_SKILL[flow-verifier]`에서 직접 읽은 verify 모드를 참조하여 검증합니다. 모듈 해석에
실패하면 위 native fallback을 쓰고 보고서에서 모듈 적용으로 표기하지 않습니다.

1. `flow-diagrams/index.md`에서 프로세스 다이어그램 목록 추출
2. 각 `.mmd` 파일의 노드와 실제 코드를 대조:
   - **노드 존재**: 다이어그램 노드에 대응하는 코드가 있는가
   - **분기 완전성**: 모든 분기(if/else, switch)가 구현되었는가
   - **경로 순서**: 코드 실행 순서가 화살표 방향과 일치하는가
   - **에러 처리**: 에러 경로 노드에 예외 처리가 있는가
   - **누락 경로**: 코드에만 있는 경로 (다이어그램 업데이트 필요)

상태·전이 계약이 있으면 현재 상태·트리거·실행 역할·허용 조건·다음 상태와 금지된 조합을
실제 코드·저장 상태와 대조합니다. 해당 실패·취소·재시도·중복 요청 경로의 실행 증거를 Phase 2~4와
연결하고, 정적 일치만 확인한 경로는 런타임 검증으로 표시하지 않습니다. 재설계·CI 변경의 감리도
채택된 보존 조건과 필수 검사 계약을 기준으로 하며, CI 시간 감사 결과를 동작 검증으로 대체하지 않습니다.

### Phase 6: 디자인 준수 검증

공개 사이트의 Experience Contract·Layout Blueprint·`Public Site Delivery`가 있으면 승인된
페이지/섹션·카피/가격/조건·신뢰 근거·CTA 목적지와 실제 구현을 대조합니다. 기능 연결·실제
접수/저장·거부/실패의 증거는 Phase 2~4와 연결하며 목업이나 성공 표시로 대체하지 않습니다.
검색·개인정보·운영 공개의 필수 조건은 관련 AC/전문 감사/출시 점검의 대상·결과를 확인하고
미실행은 별도로 남깁니다. 아프로디테의 미학 비평이나 QA PASS를 모든 출시 조건의 증거로 쓰지 않습니다.

`design-system.md`가 있는 경우만 실행. UI/프론트엔드가 없는 프로젝트는 자동 건너뜀.

See [verify-protocol.md](references/verify-protocol.md) — Phase 6

#### 6-1. 디자인 토큰 준수
`design-system.md`의 디자인 토큰(색상, 폰트, 간격, 라운딩)이 실제 코드에 적용되었는지 확인:
- CSS 변수 / Tailwind config에 토큰이 정의되어 있는가
- 하드코딩된 색상/폰트가 토큰을 우회하고 있지 않은가
- 결과: ✅ 준수 / ⚠️ 일부 우회 / ❌ 미적용

#### 6-2. AI Slop 탐지
`MODULE_ROOT[frontend-design]/references/ai-slop-blacklist.md`를 직접 읽어 검사합니다. 참조가
없으면 축약 native fallback만 실행하고 전체 블랙리스트 커버리지를 `UNVERIFIED`로 남깁니다.
- 10항목 블랙리스트 grep/시각 확인
- Hard Rejection 7개 확인 → 발견 시 FAIL
- 과사용 폰트(Inter, Roboto 등) 프라이머리 사용 여부

#### 6-3. UI/UX 9영역 채점
`MODULE_SKILL[ui-ux-auditor]`에서 직접 읽은 채점 방법론을 적용합니다. 해석 실패 시 위
native fallback을 사용하고 `source: native-fallback`을 표시합니다.
- 9영역 각각 0-10 채점
- 가중 총점 → A~F 등급
- 5.0 미만 → CONDITIONAL, Hard Rejection 발견 → FAIL

#### 등급 영향
- Phase 6 등급 A~B → 다음 Phase로 진행
- Phase 6 등급 C → **CONDITIONAL** (디자인 개선 권장)
- Phase 6 등급 D~F 또는 Hard Rejection → **FAIL** (디자인 재작업 필요)
- design-system.md 미감지 → 건너뜀 (등급에 영향 없음)

### Phase 7: 보안 검증

**항상 실행.** `MODULE_ROOT[code-reviewer]/references/security-audit.md`를 직접 읽고 인프라 우선
감사 계약을 적용합니다. 모듈 또는 참조가 없으면 위 한정된 보안 fallback을 실행하며, 실행하지
못한 영역을 `NOT RUN`으로 남깁니다.

> 런타임의 보안 change review와의 관계: change review는 현재 변경 집합을 보강할 뿐입니다.
> 이 Phase는 전체 코드베이스 + 안전하게 마스킹된 이력 검사 + 의존성 감사라 대체되지 않습니다.
> 같은 세션의 change-review 발견이 있으면 7-3에 병합하고 동일 diff는 다시 스캔하지 않습니다.

See [verify-protocol.md](references/verify-protocol.md) — Phase 7

#### 7-0. 공식 권고와 배포·운영 근거

`MODULE_ROOT[code-reviewer]/references/security-maintenance.md`를 직접 읽고 이번 감리에서 대상
스택의 공식 원문을 확인합니다. 이전 실행의 권고는 갱신하고 같은 감리 안에서는 결과를 재사용합니다.
관련 조치를 AC·배포 산출물과 대조하고 운영 감시·복구 증거를 구분합니다. 참조나 원문 조회 누락은
`NOT RUN`, 실제 배포 여부 등 판단 근거 부족은 `UNVERIFIED`로 남깁니다.

#### 7-1. 시크릿 탐지 (Secret Archaeology)
- 현재 코드와 이력에서 하드코딩 시크릿 후보의 **경로·줄·마스킹된 지문만** 수집
- 비밀값 원문을 출력하는 raw grep과 `git log -p` 금지
- .env 파일 커밋 이력 확인
- scanner 부재나 미실행 범위는 `NOT RUN`/`UNVERIFIED`로 기록

#### 7-2. 의존성 공급망 (Supply Chain)
- `npm audit` / `pip-audit` / `trivy` 실행 (설치된 도구 사용)
- Critical/High CVE 탐지
- Lock 파일 커밋 여부
- 결과: 🔴 Critical CVE 수 / 🟠 High CVE 수

#### 7-3. OWASP Top 10 코드 스캔
- `security-audit.md`의 `사용 지점별 방어와 확인 값` 표와 `MODULE_ROOT[code-reviewer]/specialists/security.md`의
  분류를 함께 읽고 입력 지점부터 사용 지점까지 추적합니다. 패턴 Grep은 후보를 찾는 데만 쓰고, 0건을 안전 근거로 삼지 않습니다
- 표에서 적용한 행과 제외한 행의 이유를 보고합니다. 확인 값의 실행 증거는 7-3a에서 대조합니다
- `validate-code` 훅보다 넓은 범위 (훅은 3개 패턴, 여기서는 전체 OWASP)
- 인증/권한 체계 확인 (미인증 엔드포인트 탐지)
- Rate Limiting 존재 여부

#### 7-3a. API 직접 호출·서버 검증 (런타임 감리)

`MODULE_ROOT[code-reviewer]/references/security-audit.md`의 `API 직접 호출·서버 검증 계약`을
대상 API와 관련 DB·파일 제공 설정에 매핑한다. Phase 3/4 및 api-tester/Minos의 같은 버전·환경·조건
증거를 재사용하고 누락 사례는 계약에 지정한 테스트·설정 근거로 보완한다. HTTP 응답만으로 DB 권한이나
파일 실행 차단을 판정하지 않는다. 정적 패턴 검색·인증 여부·UI 테스트만으로 통과시키지 않는다.
계약 ID별 정상 대조군, 계정 간 접근, 변조 요청, 거부 응답, 저장/상태/부수 효과 증거를 보고서에 포함한다.
계약상 `FAIL`은 이 게이트도 `FAIL`이며 최종 PASS를 금지한다. 미실행은 `NOT RUN`으로
남겨 최종 결과를 최대 `CONDITIONAL`로 제한한다(다른 FAIL은 유지). 적용 대상이 없으면 근거 있는 `N/A`다.
이 제한은 점수 합산 및 Healer 재검증 후에도 적용한다. 참조 누락은 기존 fallback으로 확인 가능한
증거만 수집하고 계약 전체를 검증했다고 주장하지 않는다.

#### 7-4. STRIDE 위협 요약
- Spoofing / Tampering / Repudiation / Info Disclosure / DoS / Elevation
- 각 위협별 현재 대응 상태: ✅ 대응 / ⚠️ 부분 / ❌ 미대응
- 미대응 위협에 대한 권고 1줄씩

#### 등급 영향
- 필수 보안 조건 실패는 **FAIL**입니다. 공식 권고 확인이나 적용 대상의 필수 증거가 `NOT RUN`·`UNVERIFIED`면
  최종 등급은 최대 **CONDITIONAL**입니다. 재점검 이후에도 공백이 남으면 이 상한을 유지합니다.
  근거 있는 `N/A`는 제외하고, 다른 FAIL 판정은 유지합니다.
- 🔴 Critical 1건 이상 → **FAIL** (보안 수정 필수)
- 🟠 High만 있고 Critical 없음 → **CONDITIONAL**
- 🟡 Medium 이하만 → PASS에 영향 없음 (권고만)

### Phase 8: 도메인사전 감리

`docs/domain-dictionary.md`가 있는 경우만 실행. 없으면 자동 건너뜀.

> 도메인사전(Ubiquitous Language)이 코드/문서에 일관되게 적용됐는지 검증합니다.
> Phase 1 정적 검증과 다른 점: Phase 1은 "기능 구현" 중심, Phase 8은 "용어 일관성" 중심.

#### 8-1. 영문 식별자 준수

사전의 각 핵심 용어가 코드의 식별자(클래스/함수/변수/타입명)에서 정확히 사용되는지:
- 사전: `Cart` (영문 식별자: `cart`)
- 코드: `class Cart`, `const cart`, `cartService` → ✅
- 코드: `class Basket`, `const bag` → ❌ 금지 표현 사용
- 결과: ✅ 준수 / ⚠️ 일부 위반 (N건) / ❌ 다수 위반

#### 8-2. 금지 표현 검출

사전의 "금지 표현" 섹션에 등재된 용어가 코드/문서/주석에 사용되었는지 Grep:
- 금지: `~~basket~~`, `~~bag~~` (Cart로 통일)
- 검출 시 보고: 파일:라인, 권장 대체 용어
- 결과: ✅ 클린 / ❌ N건 검출

#### 8-3. UI 한글 표기 일치

사전이 정의한 한글 표기와 UI 라벨/메뉴/메시지가 일치하는지:
- 사전: `Cart = 장바구니`
- UI: `"장바구니에 담기"` → ✅
- UI: `"쇼핑백 추가"` → ❌ 사전 위반
- 검출 도구: i18n 파일, JSX/TSX 문자열 리터럴 Grep
- 결과: ✅ 일치 / ⚠️ 일부 불일치 (N건)

#### 8-4. 사전 미등재 신규 식별자

코드에 새로 등장한 도메인 식별자가 사전에 등재되어 있는지:
- 코드: `class Voucher` (사전에 없음)
- 결과: ⚠️ 신규 식별자 N개 — 사전 갱신 권장 (또는 도메인 외 기술 용어로 분류)

#### 등급 영향
- Phase 8 8-1, 8-2, 8-3 모두 통과 → 다음 단계로 진행
- 8-2 (금지 표현 검출) 5건 이상 → **CONDITIONAL** (용어 통일 작업 필요)
- 8-1, 8-3 다수 위반 (전체 코어 용어의 30% 이상) → **CONDITIONAL**
- 사전 자체가 없음 → 건너뜀 (등급에 영향 없음)
- Healer 분류: 대부분 자동 수정 가능 (rename), 단 의미 변경은 사람 판단 필요

---

## 검증 보고서

**Archive 기존 보고서:** `<planning_dir>/verify-report.md`가 이미 존재하면:
```
1. <planning_dir>/archive/ 디렉토리 생성 (없으면)
2. 기존 파일 → <planning_dir>/archive/verify-report-{YYYY-MM-DD-HHMM}.md 로 이동
```

읽기 전용 감리는 파일 이동·작성 없이 응답으로 보고하고 `--report-only`는 기존 보고서만 표시합니다.
쓰기 가능한 감리에서 메인 컨텍스트만 기존 보고서를 archive하고 대상 Phase 결과를 합쳐
`<planning_dir>/verify-report.md`를 작성합니다. 읽기 전용 작업자는 이 경로를 수정하지 않습니다.

### 보고서 구조

```markdown
# Argos 검증 보고서

## 요약
- 보안 판단 — {Phase 7 대상이면 미해결 ID·상태·등급 영향과 조치 또는 검증 근거. 심각도별 건수 포함}
- CPS 추적성: ✅/⚠️ CONDITIONAL/ℹ️ 건너뜀
- 전체 충족률: {N}%
- 빌드: ✅/❌
- 테스트: {passed}/{total}
- API 일치: {matched}/{total}
- MCP 일치: {계약 통과 도구}/{spec 도구}, 미승인 노출 {n}건, 설계 보완 {n}건 또는 건너뜀
- QA 통과: {passed}/{total}
- 완료 기준: {proved}/{total} proved (장부 불일치 {n}건) 또는 건너뜀
- 도면 매칭: {matched}/{total} 노드
- 디자인 준수: {등급} ({총점}/10) 또는 건너뜀

## Module Coverage
| 모듈 | 해석 경로 | 적용 상태 | 미실행·fallback 범위 |
|------|-----------|-----------|----------------------|
| {name} | {absolute path 또는 없음} | module/native-fallback/NOT RUN | {coverage gap} |

## Phase 0: CPS 추적성 검증
{Problem→Solution 추적 + 에코시스템→섹션 커버리지 + Problem→섹션 매핑 결과}
(CPS 섹션 미감지 시: "레거시 계획 — 건너뜀")

## Phase 1: 정적 검증
{기능 검증 + 품질 검증 결과 테이블}

## Phase 2: 런타임 검증
{빌드/테스트/E2E 결과 테이블}

## Phase 3: API 일치 검증
{endpoint 대조 테이블}

## Phase 3A: MCP 일치 검증
{도구 대조 테이블 + 도구별 계약 위반 + tools/list 대조 또는 NOT RUN}

## Phase 4: QA 시나리오 검증
{선택한 QA 원본 경로 + 원래 ID·관련 AC별 결과와 실행 근거 + 통과/전체·실패·미실행 범위}

## Phase 4A: 완료 기준 이행 감리
{유효 AC별 감리 판정과 근거 + 장부와 다른 행·누락 ID + 미이행 AC 목록}

## Phase 5: 프로세스 도면 검증
{노드 매칭 테이블 + 누락 노드}

## Phase 6: 디자인 준수 검증
{디자인 토큰 준수율 + AI Slop 탐지 결과 + 9영역 스코어카드}
(design-system.md 미감지 시: "UI 없음 — 건너뜀")

## Phase 7: 보안 검증
{시크릿 탐지 + 의존성 CVE + OWASP 스캔 + STRIDE 요약}
{공식 권고와 조치 결과 행 + 관련 서버 검증 ID + 운영 감시·복구 근거 + 미확인 사유와 등급 영향}

## 누락 항목 목록
{전체 Phase에서 ❌인 항목 통합}

## 최종 재점검
{1차 발견·수정과 원래 재현 결과, 재점검 회차별 범위·실행 증거·새 발견,
마지막 수정 이후 회귀 결과, 미해결·NOT RUN 및 사유}
```

### 판정 기준

| Grade | 조건 | 판정 |
|-------|------|------|
| **PASS** | 전체 Phase 통과, 누락 0 | 준공 승인 |
| **CONDITIONAL** | 필수 기능 통과, 일부 경고 | 조건부 승인 |
| **FAIL** | 필수 기능 미구현 또는 빌드 실패 | 재시공 필요 |

필수 모듈을 해석하지 못했는데 fallback도 실행하지 않은 Phase는 PASS 근거가 될 수 없습니다.

---

## 결과 보고 및 자동 수정

제품을 편집하기 전에 변경할 조건을 공유하는 기존 검사와 새 검사를 찾습니다. 처음에 통과한
단언도 다른 호출 경로까지 포함해 전제·입력·기대값을 원문과 대조합니다.
테스트가 틀렸다면 먼저 바로잡고, 관련 기존 검사와 새 경계 검사를 변경 전 구현에서 함께 실행합니다.
이때 확인한 계약 위반만 수리하고 같은 검사로 재검증합니다.

자원 사용 위험은 보고하되 기존 입력을 거절하게 되는 새 상한·형식 제한은
승인된 근거가 있어야 도입합니다. 근거가 없으면 영향과 선택지를
분리해 기록하고, 그 제한을 전제로 만든 테스트 실패를 제품 결함으로 세지 않습니다.
자료형이나 허용 범위에 여러 해석이 가능하면 해당 입력의 기존 응답과 상태 변화를 먼저 확인합니다.
해석이 갈리는 동작은 그대로 두고 미확인으로 보고합니다. 같은 코드의 명확한 위반은 계속 수리합니다.

검증 결과를 사용자에게 표시한 후:

- **PASS**: 수리를 건너뛰고 아래 최종 재점검으로 진행합니다.
- **CONDITIONAL/FAIL**: 수리가 허용된 코드·테스트 결함은 별도 재승인 없이 아래 수리 경로로 진행합니다. 설계 계약의 누락·모순, 외부 전제 부족과 단순 경고는 원인을 구분해 보고하며 임의 구현으로 메우지 않습니다.
  - 위 resolver로 `MODULE_SKILL[systematic-debugging]`을 직접 읽고 **Harness Integration** 계약을 적용합니다. 모듈이 없으면 표의 한정된 native fallback과 검증 한계를 기록합니다.
  - 항목 ID·관련 AC/명세·실패 증거·허용 수정 파일·이미 사용한 라운드를 넘깁니다. 기존 `verify-report.md`의 수정 이력을 이어 쓰며 별도 디버깅 장부를 만들지 않습니다. 상세 진행은 [verify-protocol.md](references/verify-protocol.md)의 `자동 수정 (Healer)`를 따릅니다.
  - 수정-재검증은 항목당 **최대 2라운드**입니다. 사용자가 정한 더 작은 상한을 우선하고, 재개·작업자 교체·모듈 전환으로 사용 횟수를 초기화하지 않습니다.
  - 소진되거나 수정할 수 없는 항목은 미해결 이유·다음 확인 조건을 보고합니다. 필수 기능·AC·보안 실패의 FAIL을 "수동 확인 필요"라는 이유로 CONDITIONAL로 낮추거나 PASS로 올리지 않습니다.

### 최종 재점검과 종료

전체 감리는 1차 검사와 수리 후, 수리할 결함이 없었더라도 별도의 최종 재점검을 수행합니다.
구현자 테스트가 모두 통과해도 원문에서 제한 대상·적용 환경을 독립적으로 복원해 반례를 실측합니다.
수리로 입력 허용 범위가 바뀌면 이전에 통과한 유효 입력을 같은 조건으로 다시 실행합니다.
승인 없이 정상 동작을 좁힌 경우 수리 성공으로 판정하지 않습니다.
범위 지정 `--phase`는 선택한 범위만 재점검하며 전체 준공검사로 보고하지 않습니다.
`--report-only`는 재점검을 실행하지 않고, 읽기 전용 요청은 허용된 기존 검사와 응답 보고만 합니다.
재점검의 범위·실행·새 결함 처리·상한은 [verify-protocol.md](references/verify-protocol.md)의
`최종 재점검`을 따릅니다. 마지막 수정 이후 필요한 재점검이 끝나기 전에는 최종 PASS를 내리지 않습니다.

---

## 옵션

| 옵션 | 설명 | 기본값 |
|------|------|--------|
| `--phase N` | 특정 Phase만 실행 (0~7) | 전체 |
| `--skip-build` | Phase 2 빌드 건너뜀 | false |
| `--skip-e2e` | Phase 2 E2E 건너뜀 | false |
| `--report-only` | 기존 보고서 표시만 | false |

---

## 연관 스킬

| 스킬 | 역할 | 연결 |
|------|------|------|
| zephermine | 설계 산출물 생성 | 검증 대상 (spec, api-spec, qa-scenarios, flow-diagrams) |
| flow-verifier (source-only module) | 프로세스 도면 검증 | Phase 5에서 `MODULE_SKILL` 직접 읽기 |
| agent-team (포세이돈) | 구현 수행 | 검증 전 선행 단계 (젭마인 산출물 기반 또는 자유 모드) |
| minos | Playwright 실사 테스트 | 검증 후 후행 단계 |
| code-reviewer (source-only module) | 코드 품질·보안 감사 계약 | Phase 7에서 `MODULE_ROOT` 참조 직접 읽기. 별도 보고서가 이미 있으면 발견만 병합 |
| systematic-debugging (source-only module) | 실패 증거 기반 수리 | 승인된 자동 수정에 진입할 때만 `MODULE_SKILL`의 Harness Integration 적용 |

---

## 다음 단계 안내

```
✅ 아르고스 감리 완료! (결과: {PASS/CONDITIONAL/FAIL})

👉 다음 단계 (선택):
  /minos          → Playwright 실사 테스트 (아직 안 했다면)
  /commit              → 변경사항 커밋
  /wrap-up             → 세션 요약 + MEMORY.md 업데이트
```
