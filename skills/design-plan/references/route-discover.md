# 모듈 대체·입력 판정·발견

## 모듈별 대체 절차

| 모듈 | 한정된 native fallback |
|------|------------------------|
| `frontend-design` | 루트 `DESIGN.md`, Experience Contract, 프로젝트 manifest와 기존 컴포넌트만 사용해 승인 범위를 구현. recipe·anatomy 의존 결정은 `UNVERIFIED` |
| `mermaid-diagrams` | `flowchart TD`, 안정적인 노드 ID, 인용된 label, 명시적 edge로 사이트맵을 작성. renderer가 없으면 문법 검증은 `NOT RUN` |
| `ui-ux-auditor` | Phase 6-4의 항목을 실제 스크린샷 우선으로 점검하고 점수 대신 관찰 근거와 미관찰 범위를 보고 |
| `web-design-guidelines` | 키보드·포커스·레이블·상태 알림·reduced-motion만 점검하고 전체 가이드라인 준수는 `NOT RUN` |
| `design-system-starter` | `DESIGN.md`에서 DTCG를 파생하고 scaffold 확장은 `NOT RUN`으로 기록. 정본은 계속 `DESIGN.md` |
| `stitch` | 명시 요청이면 Stitch 단계는 `BLOCKED` 또는 `NOT RUN`으로 보고하고 원격 산출물을 꾸며내지 않음. 사용자가 로컬 대체를 허용한 범위만 네이티브 구현 작업자로 계속 |
| `skill-evolve` | 전역 진화 단계만 `NOT RUN`으로 남기고 Phase 0~6 결과는 보존. 자체 판단으로 전역 파일을 수정하지 않음 |
| `autoresearch` | 비교 실험만 `NOT RUN`으로 남기며 단일 결과를 개선 증거로 승격하지 않음 |

## 정본과 역할 경계

| 정본·담당 | 소유하는 결정 |
|---|---|
| `DESIGN.md` | 색, 타이포, 간격, 표면, 컴포넌트 외관, 모션 원칙 |
| Experience Contract | 과업, 메시지, CTA, 신뢰, 상태, 모바일 변환, 여러 화면 앱의 흐름 고리·사실 표 |
| Layout Blueprint | 시각 탐색 전에 검증한 저충실도 와이어프레임, 페이지별 블록 순서, 그리드, anatomy, 첫 뷰포트 |
| Aphrodite | UX 행동 명세, 상태 표현, 시각 구현, 렌더 비평 |
| 앱 구현 파이프라인 | 라우팅, 상태 관리, 데이터, API, 비즈니스 로직 |
| Product Design | 승인된 계약을 인터랙티브 프로토타입으로 실행하는 선택적 Codex 어댑터 |
| Stitch | 승인된 계약을 실행하는 선택적 생성 백엔드와 원격 상태 |

아프로디테는 비즈니스 로직을 직접 소유하지 않지만, 사용자가 보는 loading·empty·error·success,
행동 피드백, 오류 회복의 설계 책임은 가집니다. 구현 담당자는 이 계약을 실제 기능에 연결합니다.

공개 사업·서비스·브랜드 사이트의 신규 설계나 관련 내용·전환·출시 요청은
[public-site-guide.md](public-site-guide.md)를 Phase 1~2에서 읽습니다. 오퍼·타깃·
사실 기반 카피·소개·검색·개인정보·출시 인계를 기존 계약에 연결하고 Phase 5~6에서 해당 범위만
소비·검증합니다. 업무 UI·국소 표현 수정에는 이 확장을 강제하지 않습니다.

## Phase 0: Route

### 0-0. Codex Product Design 추천 게이트

현재 요청이 실제 렌더 방향 탐색이나 프론트 구현을 포함하고 런타임이 Codex이면, 디자인 결정을
시작하기 전에 현재 세션이 노출한 플러그인·스킬·도구 메타데이터와 지원되는 Codex CLI의 다음
읽기 전용 조회를 교차 확인합니다.

```bash
codex plugin marketplace list --json
codex plugin list --json
codex plugin list --available --json
```

첫 명령은 구성된 marketplace, 두 번째는 설치된 plugin, 세 번째는 설치 가능한 marketplace 후보를
확인합니다. CLI가 해당 옵션을 지원하는지는 먼저 `--help`로 확인합니다. marketplace가 0개이거나
정확한 `PLUGIN@MARKETPLACE` selector가 확인되지 않으면 `ABSENT`가 아니라 `UNKNOWN`입니다.
`Product Design`이라는 표현은 exact selector가 검증되기 전까지 사용자가 원하는 capability label일
뿐, 공식·내장 plugin 이름이라고 단정하지 않습니다. 캐시 디렉터리나 검색 결과만으로 설치·활성을
판정하지 않습니다. 공식 OpenAI 문서상 IDE extension은 plugin을 지원하지 않으므로 그 표면은
`UNSUPPORTED`입니다. 지원되는 ChatGPT desktop 또는 Codex CLI에서는 Plugins tab이나 `/plugins`
browser를 사용할 수 있습니다. `--plan-only`, `--review-only`, `--learn-only`, 명시적인 `--stitch`
경로에서는 이 추천을 생략합니다.

상태는 다음 다섯 가지 중 하나로 기록합니다.

| 상태 | 동작 |
|---|---|
| `READY` | exact selector가 설치 목록에 있고 현재 세션에 capability가 노출됨. Phase 3·5의 선택 어댑터로 사용 |
| `ABSENT` | exact selector가 available 목록에 있지만 installed 목록에 없음. 같은 요청에서 정확히 한 번만 설치를 추천 |
| `RESTART_REQUIRED` | 설치는 됐지만 현재 세션에 노출되지 않았음을 한 번 알리고 새 세션 또는 로컬 계속 진행을 제안 |
| `UNKNOWN` | marketplace·selector·조회 결과 중 하나가 확인되지 않음. 미설치라고 단정하거나 설치를 묻지 않고 로컬 경로를 제안 |
| `UNSUPPORTED` | 현재 표면이 plugin을 지원하지 않음. 설치 추천 없이 로컬 경로를 사용 |

`ABSENT`이면 exact `PLUGIN@MARKETPLACE`, marketplace source, 확인된 snapshot/version, 설치로
생기는 skill·MCP·hook·설정 변경을 먼저 보여주고 “이 plugin을 설치할까요? 설치하지 않아도 로컬
경로로 계속할 수 있습니다.”처럼 이점과 폴백을 함께 제시합니다. 그 정확한 제안에 대한 직접 답변인
`설치해`, `좋아`, `알겠음`만 설치 동의로 인정합니다. exact selector를 보여주기 전의 일반적인
동의나 단순 확인 응답은 설치 권한이 아닙니다. 동의 전에는 plugin 설치, marketplace 추가·upgrade,
설정 변경, 다른 CLI나 전역 스킬 디렉터리로의 복사·동기화를 실행하지 않습니다. marketplace 추가가
필요하면 plugin 설치와 분리해 대상 source와 변경을 제시하고 별도 승인을 받습니다. 거절하거나 로컬
계속 진행을 선택하면 해당 요청에서는 다시 묻지 않고 로컬 어댑터로 진행합니다. 설치를 승인해도 실제
설치 성공과 새 세션의 노출을 각각 확인하기 전에는 `READY`나 사용 완료로 보고하지 않습니다.

`--product-design`은 가용성 확인과 어댑터 선호를 명시할 뿐 설치 동의로 간주하지 않습니다.
Product Design은 `DESIGN.md`, Experience Contract, Layout Blueprint를 소비하는 실행 엔진이며
시각 방향이나 UX 정책을 다시 결정하지 않습니다.

### 0-1. 요청 판정과 읽을 정본

요청이 어느 결정을 건드리는지 먼저 판정하고 brief(국소 변경이면 impl-log) 첫 줄에
`계층: <strategy|scope|structure|skeleton|surface> — 근거: <요청 원문과 빠진 결정>`으로 적습니다.

| 계층 | 이런 요청 | 상세로 읽을 정본 | 다시 실행 |
|---|---|---|---|
| strategy — 누구의 어떤 변화 | 새 제품·화면, 대상·목적 변경, 첫 사용 경험, "휑해·채워줘·대시보드답게"처럼 무엇을 채울지 정해지지 않은 요청 | 루트 `PRODUCT.md`. 없으면 `docs/plan/*/spec.md`의 `공유 전제`·`Problem Statement`, `docs/athena/*.md` 판정, `docs/hermes/*.md` 북극성 | Phase 1부터 |
| scope — 넣을 것과 뺄 것 | 기능·탭·섹션·화면 추가나 삭제 | `PRODUCT.md` 제외 목록. 없으면 `docs/plan/*/interview.md` Soft Gate 3 `MVP 범위`, `docs/athena/*.md` 삭제 권고 표 | 1-1 → 2 |
| structure — 연결 | 흐름·내비게이션·상태·권한 | 최신 `docs/design-refs/*-experience-*`·`*-sitemap-*`, spec 시스템 역할 표(역할 ID 정본), `docs/plan/*/operation-scenarios.md` | 2 |
| skeleton — 화면 구성 | 블록 순서·배치·밀도·컴포넌트 | 최신 `*-layout-*`, 2-5의 anatomy 절 | 2-5 → 4 |
| surface — 표현 | 색·타입·이미지·모션·톤 | `DESIGN.md`(없으면 `design-system.md`·`design-tokens.json`·tailwind·theme·CSS 변수), 최신 `*-direction-*`, 맞는 `ui` 레시피(`/recipe` — `CODE_RECIPES_DIR` 또는 `~/code-recipes`), 표현형이면 `MODULE_ROOT[frontend-design]/references/motion-first-prompt-playbook.md` | 3 → 5 |

1. **근본 쪽으로 판정합니다.** 표현 어휘("예쁘게", "채워줘")라도 대상·목적·범위가 정본에 없으면 그
   계층 요청입니다. 여러 계층에 걸치면 가장 근본인 계층을 적습니다.
2. **근본 계층은 요약으로, 판정한 계층은 상세로 읽습니다.** 판정한 계층보다 근본인 계층은 `PRODUCT.md`
   한 장으로 읽고, 없으면 표의 해당 절만 찾아 읽습니다. `docs/` 전체를 훑지 않습니다.
3. **정본에 없는 결정은 지어내지 않습니다.** 권장안과 함께 Experience Contract의 `## Open Decisions`에 올립니다.
   상류 문서끼리 어긋날 때도(예: spec 역할 표에는 있는데 MVP 범위 목록에는 없는 기능) 한쪽을 고르지 않고
   두 원문을 인용해 같은 곳에 올립니다.
4. **상류의 제외 결정과 부딪히면 멈춥니다.** 요청이 `PRODUCT.md` 제외 목록, Soft Gate 3의 제외, 아테나
   삭제 권고의 항목을 직접 지목하면 1-1 brief에 판정 줄·출처 원문·`scope` 결정 행(권장안: 유지 또는
   뒤집기와 이유, 정할 사람: 사용자)만 남기고 Phase 2로 가지 않습니다. 명시적 요청이어도, `--plan-only`여도
   같습니다. 해석에 따라 제외 항목일 수 있는 요청("대시보드답게")은 제외하지 않는 해석으로 진행하고 그
   해석을 `scope` 미결로 올립니다. 사용자가 뒤집기로 정하면 그 답을 출처로 남기고 진행합니다.
5. **정본끼리 부딪히면** 사용자 과업·접근성 > Experience Contract > `DESIGN.md` > Layout Blueprint >
   anatomy·playbook 기본값 > 벤치마크 순으로 따릅니다.

`/aphrodite <planning_dir>`로 받으면 표의 `docs/plan/*/`는 그 폴더 하나입니다. 폴더만 받고 화면이나 변경을
지목하지 않은 요청은 strategy로 판정하고, 대표 화면은 spec `Problem Statement`의 최우선 문제(P1)를 푸는 첫
화면으로 정해 그 근거를 판정 줄에 적습니다. 맞는 `ui` 레시피를 쓰기로
하면 `recipe: <id>@<version>`을 Experience Contract에 남기고, 견본은 기준일 뿐 `DESIGN.md` 토큰으로 다시
구현합니다. 젭마인 산출물이 있으면 역할 ID와 거부 동작을 그대로 물려받고 새 역할명을 만들지 않습니다.
spec에 `## 원문 대조`가 있으면 화면별 과업과 완료 조건은 그 `SRC` 행과 연결된 AC에서 받고, 판정이 `제외`인 행은
화면에 되살리지 않으며 `미결` 행은 같은 이름으로 `Open Decisions`에 올립니다.
`operation-scenarios.md`가 없으면 spec 역할 표의 `금지 행동`을 4-1-1 어휘로 옮기고, 거기서도 정해지지
않는 칸과 역할 표 없이 보이는 관리 기능은 `Open Decisions`(structure)에 올립니다.

`DESIGN.md`가 있다는 이유만으로 Phase 1~5를 건너뛰지 않습니다. 기존 결과가 못생기거나 UX 문제가
있으면 strategy 판정으로 Phase 1의 가정부터 다시 봅니다. `--review-only`면 Phase 6만 실행하고 필요한
정본이 없으면 신뢰도 제한을 보고합니다. `--learn-only`나 "오늘 디자인 지적 정리해줘"처럼 받은 지적을
남기는 요청이면 계층 판정 없이 Phase 7-1만 실행합니다.

### 0-2. 입력 경로 선택

| 조건 | 경로 |
|---|---|
| 사이트·앱 하나를 벤치마크로 지정(URL·스크린샷·영상·HTML) | reference-driven |
| 벤치마크 없음, 신규 디자인 | product-derived |
| 화면별 참고 원본(캡처·요소·컴포넌트)을 주고 조합 요청 | product-derived + 리소스 조합([site-benchmark-guide.md](site-benchmark-guide.md) 8절) |
| 승인된 디자인의 국소 변경 | delta |
| Codex + Product Design `READY` | 위 경로로 설계 확정 후 Product Design adapter |
| Stitch 프로젝트 | 위 경로로 설계 확정 후 Stitch adapter |

벤치마크가 있으면 [site-benchmark-guide.md](site-benchmark-guide.md)의 Gate A~F를
통과하기 전 구현하지 않습니다. 모든 항목을 관찰하되 전부 복제하지 않고 Adopt·Adapt·Avoid로
판정합니다.

## Phase 1: Discover

### 1-1. 디자인 브리프

요구에 이미 있는 내용은 다시 묻지 않습니다. 빠진 것만 확인하고
`docs/design-refs/YYYY-MM-DD-brief-{slug}.md`에 저장합니다.

- 무엇을 만드는가
- 누가 어떤 상황에서 사용하는가
- 최우선 과업과 완료 조건은 무엇인가
- 사용자가 망설이거나 불신하는 지점은 어디인가
- 기술·콘텐츠·브랜드·접근성 제약은 무엇인가
- 관찰 가능한 성공 기준은 무엇인가
- AI가 만든 화면에 그동안 반복해서 한 지적은 무엇인가. 루트 `DESIGN.md`의 `## Learned Rules`에 이미
  있으면 묻지 않습니다. 새 답은 brief에 적고 7-1의 규칙 후보로 넘깁니다(저장은 7-1의 승인을 거칩니다)

요구사항 자체가 불명확하면 `zephermine`에 인계합니다. 아프로디테는 디자인에 필요한 경험 가정을
확정합니다. strategy·scope로 판정했는데 루트 `PRODUCT.md`가 없으면 상류 정본에서 옮겨 만들고, 결정마다
`사용자`·`AI 권장`·`미결` 중 하나로 출처를 답니다([product-md-guide.md](product-md-guide.md)).

strategy·scope로 판정했으면 기기와 관계없이 브리프에 사람 카드 2~3명과 핵심 사람을 넣습니다
([korean-mobile-app.md](korean-mobile-app.md) 2절). 화면이 여러 장이고 사용자가 무언가를 만들거나
신청·예약·주문하면 그 문서의 1~3절을, 한국 사용자 대상 모바일 앱이면 4~8절(화면 유형, 국내 앱 규칙, 시장
관례, 여섯 질문, P0·P1 체크리스트)도 적용합니다. 단일 랜딩과 화면 2장 이하는 해당하지 않습니다.

### 1-2. 벤치마크와 레퍼런스

레퍼런스가 있으면 다음 파일을 순서대로 읽습니다.

1. [reference-capture-guide.md](reference-capture-guide.md) — URL·스크린샷·영상·HTML 증거 확보
2. [site-benchmark-guide.md](site-benchmark-guide.md) — 구조·메시지·반응형·품질 해부

산출물은 `docs/design-refs/YYYY-MM-DD-benchmark-{slug}.md`입니다. 색·폰트만 기록한 분석은
실패입니다. 헤더, 핵심 메시지, 섹션 순서, CTA, 신뢰, 상태, 데스크톱→모바일 변환을 포함합니다.

레퍼런스가 없으면 제품 세계의 실물·도구·유물·어휘에서 색, 구조, 카피, 미디어의 근거를 유도합니다.
카테고리 클리셰를 제품 근거로 착각하지 않습니다.

사용자가 화면별 참고 원본(자기 캡처·요소 라이브러리·컴포넌트)을 주고 조합해 달라고 하면
[site-benchmark-guide.md](site-benchmark-guide.md) 8절로 받은 원본을 열어 그 화면의 과업과 대조합니다.
Olympus에는 캡처·요소 후보 라이브러리나 검색 도구가 없으므로 아프로디테가 후보를 찾지 않습니다. 예외는 0-1에서
`/recipe`로 찾아 쓰기로 한 `ui` 레시피이며, 이것도 받은 원본과 같은 기준으로 확인합니다. 과업과 맞지 않거나 열 수 없는
원본은 채택하지 않고 사용자에게 알리며, 원본이 없는 화면은 `신규 설계`로 둡니다. 확인 결과는 brief의 `## 원본 확인`에
남기고, Experience Contract `Evidence`가 이 기록을 가리킵니다.

한국 사용자 대상 모바일 앱이면 같은 문제를 푸는 국내 앱 3~5개의 관례를
[korean-mobile-app.md](korean-mobile-app.md) 6절로 판정해 브리프의 `시장 관례` 절에 남깁니다.
2개 이상 앱에서 본 구조만 기본값으로 삼고, 문구·그림·색은 가져오지 않습니다. 이 조사는 Source Mode를 바꾸지
않습니다. 사용자가 특정 앱을 벤치마크로 지정했을 때만 benchmark 모드입니다. 앱을 보지 못했으면
`시장 관례 NOT RUN`과 이유를 남깁니다.
