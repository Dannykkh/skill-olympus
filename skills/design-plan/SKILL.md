---
name: design-plan
description: >
  아프로디테 디자인 오케스트레이터. 사이트 벤치마크 해부, 사용자 과업·메시지·CTA·신뢰·모바일
  변환을 담은 Experience Contract, 실제 렌더 방향 탐색, DESIGN.md, 구현, 미학·UX·성능·접근성
  검증과 학습까지 프론트 디자인 전 과정을 수행합니다. /aphrodite, 아프로디테, 디자인 계획,
  프론트 디자인 요청에 사용합니다.
---

# Aphrodite — Experience-led Frontend Design

사용자 과업과 오류 회복 흐름을 설계하고 실제 렌더로 시각 방향과 사용성을 검증합니다.

## Quick Start

```text
/aphrodite
/aphrodite <planning_dir>        # 젭마인 산출 폴더를 상류 정본으로 받음
/aphrodite --plan-only
/aphrodite --review-only
/aphrodite --learn-only           # 받은 디자인 지적을 DESIGN.md 규칙 후보로 정리
/aphrodite --benchmark <URL-or-file>
/aphrodite --product-design
/aphrodite --stitch
```

이 SKILL.md가 있는 디렉터리가 `DESIGN_PLAN_SKILL_DIR`입니다. 아래 단계별 안내는 이 경로에서
현재 실행할 단계의 절만 읽습니다. 재개할 때도 해당 절의 입력·실행·검증과 실패 처리를 적용합니다.

## 내부 소스 모듈 해석 계약 (필수)

`frontend-design`, `mermaid-diagrams`, `ui-ux-auditor`, `web-design-guidelines`는 모든 관련 실행에서
사용하는 핵심 source-only 내부 모듈입니다. `design-system-starter`, `stitch`, `skill-evolve`,
`autoresearch`도 등록 스킬을 호출하는 것이 아니라, 해당 선택 경로가 실제로 요청됐을 때만 직접
읽는 조건부 source-only 모듈입니다. 각 이름에 대해 해석된 `SKILL.md` 절대경로를
`MODULE_SKILL[name]`, 그 부모 디렉터리를 `MODULE_ROOT[name]`으로 기록합니다. 조건부 모듈은
다음 경계에서만 해석합니다.

- `design-system-starter`: 사용자가 상세 디자인 시스템 scaffold를 명시적으로 요청했을 때
- `stitch`: `--stitch` 또는 명시적인 Stitch 실행 요청이 있을 때, Phase 5 진입 직전
- `skill-evolve`: Phase 7에서 전역 규칙 변경을 사용자가 명시적으로 승인한 뒤
- `autoresearch`: 승인된 `skill-evolve` 절차가 대조 실험을 요구할 때
- `code-reviewer`: 상태 변경·외부 처리가 있는 화면의 재시도/결과 미확정 행동을 설계·구현할 때.
  해석된 모듈의 `references/reliability-contract.md` 중 UI·인계에 해당하는 기준을 읽습니다.

해석 순서는 프로젝트 → 현재 CLI 활성 루트 → 전역 카탈로그입니다.
프로젝트·활성 루트의 `skills/<name>/SKILL.md`가 실제로 있고 frontmatter 이름과 일치할 때만 씁니다.
Codex는 `$CODEX_HOME`(기본 `~/.codex`), Claude/Grok은 `~/.claude`, Antigravity는 `~/.gemini/antigravity-cli`가 기준입니다.
양쪽에 없으면 해당 CLI의 `SKILLS-CATALOG.md`에서 이름과 정확히 일치하는 유일한 행의 `읽을 경로`를 따릅니다.
경로·이름을 검증하고 레지스트리 등록을 가정하거나 slash 명령으로 호출하지 않습니다.
모듈 자체가 필요한 단계에서는 본문 전체를 읽습니다. 참조 하나만 쓰는 단계(2-4, 2-5)는 본문에 적힌 절만 읽고
스크립트와 참조는 `MODULE_ROOT[name]` 기준으로 찾습니다. 필수 파일·카탈로그 행·참조를 찾지 못하면
경로와 사유를 Module Coverage에 기록하고 [모듈별 대체 절차](references/route-discover.md#모듈별-대체-절차)만 적용합니다.
fallback도 실행할 수 없는 검사는 `NOT RUN`,
`UNVERIFIED`, 또는 `BLOCKED`로 남기며 통과로 바꾸지 않습니다. 요청되지 않은 조건부 모듈은
`NOT REQUESTED`이며 완료 누락으로 계산하지 않습니다.

## 성공 정의

다음 네 가지가 함께 통과해야 완료입니다.

1. **이해**: 첫 접촉에서 목적, 핵심 메시지, 다음 행동을 알 수 있음
2. **사용**: 주요 과업, 상태, 오류 회복, 모바일 흐름이 실제로 작동함
3. **아름다움**: 구도, 비례, 리듬, 타이포, 재질, 모션에 하나의 의도가 있음
4. **품질**: 접근성, 성능, 반응형, 구현 정합성이 기준을 충족함

금지 규칙·산출물 확인만으로 미학과 UX를 판정하지 않습니다.

## Phase Map

```text
Phase 0  Route        입력·기존 자산·벤치마크 유무 판별
Phase 1  Discover     사용자·과업·근거·레퍼런스 확보
Phase 2  Architect    IA + 과업 흐름 + 메시지·CTA·신뢰 + 상태 + 와이어프레임 판단 게이트
Phase 3  Explore      실제 렌더 3방향 탐색 + 시각 시스템 확정
Phase 4  Contract     검증된 레이아웃 정교화·모바일 변환·Experience Contract 고정
Phase 5  Build        계약 컴파일 → 구현 → 렌더 비평 → 구조/변형 수정
Phase 6  Validate     미학·과업·벤치마크·접근성·성능 검증
Phase 7  Evolve       성공·실패 근거 적립과 검증된 원리 승격
```

## Phase 0: Route

[경로 선택과 발견](references/route-discover.md)에서 역할 경계와 적용되는 0-0~0-2 절을 먼저 읽습니다.
공개 사이트인 경우 [공개 사이트 지침](references/public-site-guide.md)도 해당 범위에 적용합니다.

### 0-0. Codex Product Design 추천 게이트

Codex의 실제 렌더·구현 요청만 대상으로 합니다. plan·review·learn 전용 및 Stitch 경로는 제외합니다.
지원 옵션은 `--help`로 확인한 뒤 현재 세션의 메타데이터와 다음 조회를 대조합니다.

```bash
codex plugin marketplace list --json
codex plugin list --json
codex plugin list --available --json
```

marketplace가 0개이거나 selector가 불분명하면 `UNKNOWN`입니다. 미지원 환경은 `UNSUPPORTED`,
설치 후 세션 노출 전은 `RESTART_REQUIRED`로 표기합니다. 가용 목록의 exact `PLUGIN@MARKETPLACE`가
미설치임을 확인한 `ABSENT` 상태에서 설치를 정확히 한 번만 추천합니다. 출처·버전·변경 범위와 대안을 명시합니다.
exact selector를 보여주기 전의 동의는 설치 권한이 아닙니다. 동의 전에는 plugin 설치, 설정 변경,
marketplace 추가·갱신, 복사·동기화를 실행하지 않습니다. 거절하거나 로컬 계속 진행을 선택하면
다시 묻지 않고 로컬 어댑터를 사용합니다. 실제 설치 성공과 새 세션의 노출을 확인하기 전에는 `READY`로 보지 않습니다.
`--product-design`은 어댑터 선호이며 설치 동의로 간주하지 않습니다.

### 0-1. 요청 판정과 읽을 정본

요청이 어느 결정을 건드리는지 먼저 판정하고 brief(국소 변경이면 impl-log) 첫 줄에
`계층: <strategy|scope|structure|skeleton|surface> — 근거: <요청 원문과 빠진 결정>`으로 적습니다.

| 계층 | 이런 요청 | 상세로 읽을 정본 | 다시 실행 |
|---|---|---|---|
| strategy — 목적과 대상 | 새 제품·경험 | `PRODUCT.md`, spec 공유 전제, `docs/athena/`, `docs/hermes/` | 1 |
| scope — 범위 | 기능 추가·제외 | 제외 목록, `interview.md` Soft Gate 3 | 1-1 → 2 |
| structure — 연결 | 흐름·권한·상태 | experience, sitemap, 역할 표와 운영 시나리오 | 2 |
| skeleton — 배치 | 정보 밀도·조작 | layout, anatomy | 2-5 → 4 |
| surface — 표현 | 색·이미지·모션 | `DESIGN.md`, direction, 레시피 | 3 → 5 |

가장 근본인 변경 계층부터 시작해 미결은 권장안과 함께 Open Decisions에 기록합니다.
상류의 제외 항목을 직접 지목하면 `--plan-only`여도 사용자 결정 전에는 Phase 2로 가지 않습니다.
지정된 레시피 출처는 `recipe: <id>@<version>`으로 남깁니다.
spec에 `## 원문 대조`가 있으면 화면별 과업과 완료 조건은 그 `SRC` 행과 연결된 AC에서 받고, 판정이 `제외`인 행은
화면에 되살리지 않으며 `미결` 행은 같은 이름으로 `Open Decisions`에 올립니다.
`DESIGN.md`가 있다는 이유만으로 Phase 1~5를 건너뛰지 않습니다. 기존 결과가 못생기거나 UX 문제가
있으면 strategy 판정으로 Phase 1의 가정부터 다시 봅니다. `--review-only`면 Phase 6만 실행하고 필요한
정본이 없으면 신뢰도 제한을 보고합니다. `--learn-only`나 "오늘 디자인 지적 정리해줘"처럼 받은 지적을
남기는 요청이면 계층 판정 없이 Phase 7-1만 실행합니다.

### 0-2. 입력 경로 선택

| 조건 | 경로 |
|---|---|
| 사이트·앱 하나를 벤치마크로 지정(URL·스크린샷·영상·HTML) | reference-driven |
| 벤치마크 없음, 신규 디자인 | product-derived |
| 화면별 참고 원본(캡처·요소·컴포넌트)을 주고 조합 요청 | product-derived + 리소스 조합([site-benchmark-guide.md](references/site-benchmark-guide.md) 8절) |
| 승인된 디자인의 국소 변경 | delta |
| Codex + Product Design `READY` | 위 경로로 설계 확정 후 Product Design adapter |
| Stitch 프로젝트 | 위 경로로 설계 확정 후 Stitch adapter |

벤치마크가 있으면 Gate A~F를 통과하기 전에는 구현하지 않습니다.

## Phase 1: Discover

### 1-1. 디자인 브리프

[발견 절차](references/route-discover.md)의 Phase 1에서 기존 답을 제외하고 과업·성공 조건·제약과 사람 카드를 정리합니다.
strategy·scope이면 [제품 정본](references/product-md-guide.md)과 [사람 카드](references/korean-mobile-app.md) 2절을 적용합니다.
반복 지적이 `## Learned Rules`에 이미 있으면 묻지 않습니다.

### 1-2. 벤치마크와 레퍼런스

레퍼런스가 있으면 다음 파일을 순서대로 읽습니다.

1. [reference-capture-guide.md](references/reference-capture-guide.md) — URL·스크린샷·영상·HTML 증거 확보
2. [site-benchmark-guide.md](references/site-benchmark-guide.md) — 구조·메시지·반응형·품질 해부

사용자가 화면별 참고 원본(자기 캡처·요소 라이브러리·컴포넌트)을 주고 조합해 달라고 하면
[site-benchmark-guide.md](references/site-benchmark-guide.md) 8절로 받은 원본을 열어 그 화면의 과업과 대조합니다.
Olympus에는 캡처·요소 후보 라이브러리나 검색 도구가 없으므로 아프로디테가 후보를 찾지 않습니다. 예외는 0-1에서
`/recipe`로 찾아 쓰기로 한 `ui` 레시피이며, 이것도 받은 원본과 같은 기준으로 확인합니다. 과업과 맞지 않거나 열 수 없는
원본은 채택하지 않고 사용자에게 알리며, 원본이 없는 화면은 `신규 설계`로 둡니다. 확인 결과는 brief의 `## 원본 확인`에
남기고, Experience Contract `Evidence`가 이 기록을 가리킵니다.

한국 사용자 대상 모바일 앱은 [국내 앱 관례](references/korean-mobile-app.md) 6절을 적용합니다.

## Phase 2: Architect the Experience

페이지보다 사용자 과업을 먼저 설계합니다.

### 2-1. 페이지·내비게이션

[경험 설계와 와이어프레임](references/architecture-gate.md)의 해당 절을 2-1~2-5 실행 전에 읽습니다.
페이지가 3개 이상이면 Mermaid 사이트맵을 만들고 여러 화면 앱은 [흐름 고리](references/korean-mobile-app.md) 1절의
Create·View·Edit·After에 빠진 화면을 보완합니다.

### 2-2. 과업·메시지 흐름

과업과 메시지, 주 행동, 신뢰, 상태 및 오류 회복을 연결합니다.

### 2-3. Experience Contract 초안

[경험 계약](references/experience-contract-guide.md)에 페이지별 성공 조건과 흐름을 기록합니다.
여러 화면의 사실은 [사실 표](references/korean-mobile-app.md)로 일치시킵니다.

### 2-4. Interface Mode

대표 화면의 핵심 행동으로 Mode를 고릅니다. 기능형은 playbook의 `1. 페이지 유형 게이트`와 해당 절을 읽고
맞는 유형이 없으면 `Mode: 없음 — <화면 성격>`으로 기록해 장식 효과를 제외합니다.

### 2-5. 저충실도 와이어프레임 판단 게이트

새 화면·구조 변경은 anatomy의 `공통 문법`과 해당 블록, 시퀀스, `청사진(blueprint) 산출 절차`를 읽고
데스크톱·모바일 와이어프레임을 실제 파일로 만듭니다. 기능형 화면은 주 작업 영역부터 배치하고
헤더 누적 높이·첫 뷰포트의 메인 위치와 조작을 확인합니다. 모바일 우선 화면에는 [화면 유형](references/korean-mobile-app.md) 4절을 적용합니다.

**덜어내기 (다섯 기준 판정 전에):** `공통 문법` #8 텍스트 예산을 적용합니다. 덜어낼 대상은 근거 없는 문구와 블록이며
화면 유형의 골격이 아닙니다. 절반 가까이가 빈 채로 남으면 과하게 뺀 것입니다. 다음에 볼 구역을 복원하거나 주 콘텐츠를 키웁니다.
명료성은 “설명 문장을 지워도 라벨, 상태, 다음 행동을 이해하는가?”로 판정합니다.
위계·구조·흐름·일관성·명료성의 근거와 수정 결정을 Blueprint에 남기고 통과한 뒤에만 시각 탐색을 시작합니다.

## Phase 3: Explore Direction and System

### 3-1. 실제 렌더 방향 탐색

[방향 탐색과 레이아웃 계약](references/direction-layout.md)의 Phase 3을 읽고
[렌더 비평](references/render-critique-loop.md)에 따라 실제 렌더 3방향을 비교하거나 생략 근거를 적습니다.

### 3-2. 시각 시스템

선정한 방향을 [디자인 정본](references/design-md-guide.md)에 반영합니다.

## Phase 4: Contract the Layout and Behavior

### 4-1. Layout Blueprint

[레이아웃 계약](references/direction-layout.md)의 Phase 4를 읽고 보유 리소스가 있으면 화면별 리소스 대응 표를 작성합니다.
구조·주 행동 변경은 2-5를 다시 거칩니다.

### 4-1-1. 역할별 화면 (Role Variants)

역할별로 조작·권한과 거부 동작을 정하고 전용 화면은 별도 Blueprint를 작성합니다.

### 4-2. Responsive Transformation

모바일의 순서와 조작 변환을 정합니다.

### 4-3. Web Motion Contract

대표 모션·물리 반응·복제는 [모션 계약](references/web-motion-contract.md)과
[구현 및 계측 기준](references/web-motion-engineering.md)을 적용합니다. 영상 제작은 `video-maker`로 인계합니다.

### 4-4. 계약 검증

Experience Contract를 완성하고 다음을 실행합니다.

```bash
python <DESIGN_PLAN_SKILL_DIR>/scripts/validate_experience_contract.py \
  docs/design-refs/YYYY-MM-DD-experience-{slug}.md
```

`PRODUCT.md`를 만들거나 고쳤으면 같은 스크립트를 `--product PRODUCT.md`로 한 번 더 실행해 검증합니다.
검증에 실패하면 구현으로 넘어가지 않습니다. strategy·scope의 미결만 남으면 `결정 대기`로 보고합니다.
권장안을 사용자 결정처럼 적어 검증을 통과시키지 않습니다. 그 밖의 실패는 고쳐서 검증합니다.

## Phase 5: Build and Critique

### 5-1. 구현 전 소비 게이트

[구현과 검증](references/build-validation.md)에서 Phase 5를 읽습니다. 첫 번째 항목은 필수이고 나머지는 해당할 때만 읽습니다.

1. 루트 `DESIGN.md` 전체, `PRODUCT.md`, 최신 experience·layout·direction
2. 판정한 계층이 strategy·scope면 brief, 벤치마크 모드면 benchmark, structure면 sitemap, 재렌더면 critique
3. 선택된 style recipe와 Interface Mode playbook의 해당 절
4. 여러 화면 앱이면 [korean-mobile-app.md](references/korean-mobile-app.md) 2~5절
5. 보유 리소스 조합이면 Layout Blueprint의 리소스 대응 표와 그 표가 가리키는 원본 캡처·코드 경로

리소스 대응 표가 있으면 맡은 화면의 행과 원본 캡처·코드 경로를 함께 넘깁니다.
사용 권리를 확인한 재사용 행만 원본을 가져옵니다.

### 5-2. 구현 어댑터

확정한 계약을 기준으로 로컬, Product Design 또는 명시한 Stitch 경로에서 구현합니다.

### 5-3. 구현 로그

근거와 변경, 실제 재사용 내역을 원본 경로 → 사용처로 기록합니다.

### 5-4. Baseline-worthiness gate

기준선으로 채택할 수 있는지 실제 렌더로 판정합니다.

### 5-5. Product Design 유무 대조

요청 시 또는 최초 도입 시 동일한 brief·계약·데이터·viewport·theme로 대조합니다.
adapter가 `READY`가 아니면 비교를 `NOT RUN`으로 기록합니다.

## Phase 6: Validate the Experience

### 6-0. Antigravity `/browser` 실행 경계

[검증 절차](references/build-validation.md)의 Phase 6을 읽습니다. 브라우저에서 실제로 관찰한 범위만 보고합니다.

### 6-1. Benchmark conformance

같은 과업·상태의 **원본 캡처와 구현 캡처를 한 쌍**으로 대조합니다.
자체 시안 간 비교와 6-4 품질 검증은 이 대조를 대신하지 않습니다.

### 6-2. 미학 비평

데스크톱·모바일의 렌더를 비평하고 한국 사용자 대상 모바일 앱은 [P0·P1](references/korean-mobile-app.md)도 확인합니다.

### 6-3. 과업·상태 검증

완료와 실패·복구를 실행해 `관찰 가능한 성공 조건`을 항목별로 `PASS`/`FAIL`/`NOT RUN`으로 판정합니다.
[대상별 흐름과 사실](references/korean-mobile-app.md)도 대조합니다.

### 6-4. 품질 검증

화면 폭·테마·접근성·성능·모션을 확인합니다. 한국어는 `scripts/wrapcheck.mjs`로
[줄바꿈](references/korean-line-break.md)을 실측합니다. `## Learned Rules`가 있으면 규칙마다 실제 렌더·코드와 대조해
판정합니다. 수정과 재검증은 최대 2라운드입니다.

## Phase 7: Evolve

프로젝트 결과는 다음 실행의 근거가 되지만 한 번의 성공으로 전역 규칙을 바꾸지 않습니다. 배운 것은 두 곳에
남깁니다. 이 프로젝트의 취향은 7-1로 루트 `DESIGN.md`에, 여러 프로젝트에 통하는 원리는 7-2로 전역 진화
후보에 둡니다.

### 7-1. 프로젝트 취향 학습

같은 디자인 지적을 두 번 받지 않도록, 사용자의 지적을 이 프로젝트의 `DESIGN.md` 규칙으로 남깁니다.
전체 실행의 끝, 또는 `--learn-only`로 실행합니다. 이 단계는 화면과 코드를 고치지 않습니다.

1. **모으기.** 이번 작업에서 다음을 찾습니다. 현재 대화에 지적이 없으면(새 세션) 사용자가 말한 기간의
   대화 기록(`conversations/*.md`)과 git 이력에서 찾고, 찾아본 범위를 함께 보고합니다.
   - 사용자가 말로 한 디자인 지적. 두 번 이상 한 지적이 가장 중요합니다
   - 사용자가 직접 고친 화면·스타일(git이 있으면 작업 트리 `git diff`와 최근 커밋)
   - 사용자가 되돌린 변경
   - 사용자가 "이게 맞다"고 확인한 의외의 선택

   기능 버그와 그 화면에서만 의미 있는 문구·내용 수정은 후보가 아닙니다. 버그는 구현 담당에게 넘깁니다.
2. **거르기.** 다른 화면을 만드는 새 작업자도 같은 실수를 할 지적만 규칙 후보입니다. 그 실수를 막는 가장
   좁은 범위로, 토큰 이름이나 값으로 씁니다. "깔끔하게"처럼 값이 없는 말은 규칙이 아닙니다.
3. **나누기.**

   | 지적 | 기록할 곳 |
   |---|---|
   | 이 프로젝트의 디자인 취향 | 루트 `DESIGN.md`의 `## Learned Rules` |
   | 코드·도구 사용 실수 | 프로젝트 `memory/gotchas/` |
   | 다른 프로젝트에서도 같은 지적이 나온 원리 | 7-2 전역 진화 후보 |

4. **제안하고 멈추기.** 후보마다 번호, 규칙 한 줄, `Why:`(사용자 원문. 이유를 말하지 않았으면 `(추정)`을
   붙인 추정 이유), 근거(대화 시각·파일 줄)를 보여 줍니다. 기존 규칙·토큰과 부딪히면 두 문구를 나란히
   보여 줍니다. 그리고 저장할 번호를 묻고 멈춥니다.
5. **승인한 것만 쓰기.** 사용자가 고른 번호만 [design-md-guide.md](references/design-md-guide.md) 3절
   형식으로 추가합니다. 부딪힌 기존 규칙은 사용자가 고른 쪽만 남기고, 규칙이 토큰 값을 바꾸면 YAML 토큰도
   같이 고칩니다. 고르지 않은 후보는 쓰지 않습니다. 저장한 뒤 다음 검증(6-4)부터 대조한다고 알립니다.

루트 `DESIGN.md`가 없으면 토큰을 지어내지 않습니다. `## Learned Rules` 절만 있는 파일을 만들지 묻고,
토큰은 나중에 3-2가 채우면서 이 절을 보존합니다.

### 7-2. 전역 진화

1. `critique`와 구현 로그에 성공·실패·사용자 피드백·측정 결과 기록
2. 재사용 가능한 후보를 Adopt·Adapt·Avoid와 함께 분리
3. 서로 다른 과제에서 반복된 원리만 승격 후보로 표시
4. 전역 진화 후보가 있으면 `MODULE_SKILL[skill-evolve]`를 직접 읽어 3~6개 체크리스트를 먼저
   **대화에만** 제시합니다. 이 시점에는 체크리스트 파일·전역 스킬·실험 로그를 만들거나 수정하지 않습니다.
5. 사용자가 그 체크리스트와 정확한 수정 대상을 명시적으로 승인한 뒤에만 체크리스트를 저장합니다.
   승인된 진화 절차가 대조 실험을 요구하면 `MODULE_SKILL[autoresearch]`를 별도로 직접 읽어 한 번에
   변수 하나만 비교합니다. `/skill-evolve`나 `/autoresearch` 등록을 가정하지 않습니다.
6. 기준점보다 나빠지면 변경을 승격하지 않음

아프로디테가 자기 결과를 보고 즉시 자기 규칙을 수정하게 하지 않습니다. 관찰, 비교, 사용자 승인,
회귀 방지가 진화의 하네스입니다.

## Completion Evidence

완료를 보고하려면 적용 가능한 항목이 모두 있어야 합니다.

[완료 증거 목록](references/build-validation.md#completion-evidence)의 해당 항목을 모두 확인합니다.
여러 화면 앱은 Object Flows와 사실 대조를 포함합니다.
- 보유 리소스 조합이면 brief `## 원본 확인`(채택하지 않은 원본과 이유 포함), 리소스 대응 표, 원본·구현 캡처 쌍과
  행별 판정(`반영`/`의도한 변형`/`불일치`/`신규 설계`/`NOT RUN`). 리소스 조합 실적은 `반영`·`의도한 변형` 행만
  세고 그중 `사후 기록` 수를 따로 적음. 재사용 방식은 실적 행만 판정 뒤 실제 방식으로 `시각 패턴 참고`와 `코드·자산 재사용`을
  나눠 셈. `신규 설계` 화면은 리소스 조합 실적에 넣지 않음. `불일치`가 남은 화면은 완료가 아니라 잔여 이슈이고,
  `NOT RUN` 행도 잔여 이슈로 적음. 해당하지 않으면 `NOT APPLICABLE`

검증하지 못한 범위와 남은 결정을 보고합니다.

## Options

| 옵션 | 동작 |
|---|---|
| `--plan-only` | Phase 0~4 실행. 4-4 검증이 strategy·scope 미결만으로 실패하면 `결정 대기`로 끝냄 |
| `--review-only` | Phase 6 실행 |
| `--learn-only` | Phase 7-1만 실행. 규칙 후보를 제안하고 사용자가 고른 것만 `DESIGN.md`에 저장 |
| `--benchmark <source>` | reference-driven 경로 강제 |
| `--product-design` | Codex Product Design 가용성을 확인하고 준비됐으면 프로토타입 어댑터로 우선 사용. 설치 동의는 별도 |
| `--stitch` | 승인된 계약을 Stitch adapter로 실행 |
| `--no-review` | Phase 6 생략. 결과에 검증 미완료 표시 |
| `--no-lint` | DESIGN.md 보조 lint만 생략 |
| `--export` | DESIGN.md를 Tailwind/DTCG로 파생 |
| `--skip-ia` | 단일 컴포넌트일 때 사이트맵만 생략. 과업·상태·계약은 유지 |
