# Experience Contract Guide

아프로디테가 화면의 외형뿐 아니라 이해·행동·신뢰·회복 흐름을 구현 단계까지 전달하기 위한 계약입니다.
`DESIGN.md`가 시각 토큰과 미학 원칙의 정본이라면, Experience Contract는 콘텐츠 위계, 과업 흐름,
상태 행동, 반응형 변환의 정본입니다.

## 목차

1. 정본 경계
2. 작성 시점과 파일명
3. 필수 템플릿
4. 모바일 변환 문법
5. 프롬프트 컴파일
6. 구현 인계와 검증
7. 예시

## 1. 정본 경계

| 정본 | 소유하는 결정 |
|---|---|
| `DESIGN.md` | 색, 타이포, 간격, 라운드, 표면, 컴포넌트 외관, 모션 원칙 |
| Experience Contract | 페이지 목표, 사용자 과업, 검증된 사실·콘텐츠 상태·자산 출처, 메시지 순서, CTA, 신뢰, 상태, 모바일 변환 |
| Layout Blueprint | 페이지별 블록 순서, 그리드, 요소 anatomy, 첫 뷰포트 구성 |
| 구현 코드 | 실제 기능과 렌더 결과. 위 계약을 임의로 재해석하지 않음 |

충돌 시 사용자 과업과 접근성이 항상 장식보다 우선합니다. 시각 토큰 충돌은 `DESIGN.md`, 콘텐츠와
행동 충돌은 Experience Contract를 따릅니다. 구현 과정에서 계약을 바꿔야 하면 코드만 고치지 말고
해당 정본에 먼저 역반영합니다.

상태 변경·외부 처리의 재시도 화면이면 design-plan의 모듈 해석 규칙으로 code-reviewer의
`references/reliability-contract.md`를 읽습니다. 기존 `States`·`CTA Strategy`·`Object Flows`에
처리 중/결과 미확정/확정 실패/완료, 결과 조회와 안전한 재시도·새로고침 후 복구 행동을 필요한 만큼
반영합니다. 서버의 동일 업무 식별·완료 조건은 API/섹션 계약을 링크하고 화면에서 새로 정의하지
않습니다. 디자인만 요청됐으면 백엔드 보장·실행 검증은 인계 사항으로 남기며 국소 스타일 변경에는
이 검토를 확장하지 않습니다. 공통 템플릿의 제목이나 모든 화면의 필수 상태를 늘리지 않습니다.

## 2. 작성 시점과 파일명

Phase 1~2에서 작성합니다. Phase 2-5에서는 이 계약의 과업·메시지·CTA·상태를 저충실도
와이어프레임으로 확인하고, 결과를 `docs/design-refs/YYYY-MM-DD-layout-{slug}.md`에 남깁니다.
Phase 4에서는 통과한 구조의 화면별 세부와 모바일 변환을 보강합니다. 시각 시안에서 처음 생긴
주 행동이나 정보 묶음은 이 단계의 미해결 결정으로 되돌려 검토합니다.

```text
docs/design-refs/YYYY-MM-DD-experience-{slug}.md
```

- 벤치마크 사이트가 있으면 `source mode: benchmark`로 작성하고
  [site-benchmark-guide.md](site-benchmark-guide.md)의 관찰 근거와 Adopt/Adapt/Avoid를 포함합니다.
- 벤치마크가 없으면 `source mode: product-derived`로 작성하고 제품·사용자·과업 근거를 남깁니다.
- 구현 전에 다음 검증을 통과해야 합니다.

```bash
python <DESIGN_PLAN_SKILL_DIR>/scripts/validate_experience_contract.py \
  docs/design-refs/YYYY-MM-DD-experience-{slug}.md
```

## 3. 필수 템플릿

아래 제목은 검증 스크립트가 읽는 계약이므로 이름을 바꾸지 않습니다.

````markdown
# Experience Contract: {프로젝트 또는 페이지}

## Source Mode

- Mode: benchmark | product-derived
- Evidence: {benchmark 파일, brief, 사용자 요구, 데이터}

## Product Facts

| Claim | Source | Captured at | Freshness/status | Allowed presentation |
|---|---|---|---|---|
| {사용자에게 보여줄 검증 가능한 사실} | {공식 문서·제품 데이터·사용자 제공 자료} | {YYYY-MM-DD} | current/stale/unverified | {허용 카피 또는 생략 규칙} |

## Benchmark Sources

- {benchmark 모드일 때 URL/스크린샷/캡처일과 적용 범위}

## Page Goal

- 사용자가 이 화면에서 달성할 결과:
- 제품이 얻어야 하는 결과:
- 관찰 가능한 성공 조건:

## Audience and Tasks

- 주요 사용자와 사용 상황:
- 최우선 과업:
- 시작 조건과 완료 조건:
- 주요 불안·마찰·실패 가능성:

## Header and Navigation

- 브랜드·현재 위치·전역 이동·주 행동의 순서:
- 머리에서 내린 것: {설명·메타·보조 행동을 어디로 옮겼는지. 화면 머리는 제목 + 보조 한 가지 + 주 행동까지}
- 데스크톱 내비게이션:
- 모바일 대체 구조:

## Core Message

- 핵심 약속:
- 설명: {화면에 싣는 문장만. 제목으로 충분하면 `없음 — 제목으로 충분`}
- 증거:
- 사용자가 다음에 이해해야 할 것: {설계 의도. 문장으로 옮기지 않고 구조·라벨·상태로 전달}

## Content Integrity

| Content item | Classification | Evidence | Presentation rule |
|---|---|---|---|
| {수치·후기·사례·카피} | verified/prototype/placeholder/hypothesis | {출처 또는 없음} | {표시·라벨·생략 규칙} |

## Section Order

1. {섹션}: {사용자 질문에 답하는 역할}
2. {섹션}: {앞 섹션 다음에 와야 하는 이유}

## CTA Strategy

- Primary: {정확한 문구, 목적지, 등장 시점}
- Secondary: {있을 때만}
- 반복 규칙: {언제 다시 보여주는가}
- 완료·실패 피드백:

## Trust Strategy

- 사용자가 불안을 느끼는 지점:
- 그 직전에 제시할 근거:
- 출처·날짜·검증 가능성:
- 근거가 없을 때 생략할 요소:

## Asset Provenance

| Asset | Source | Local path | License/trademark/attribution | Modification allowed | Status/fallback |
|---|---|---|---|---|---|
| {로고·이미지·아이콘·폰트·영상} | {공식 URL·사용자 제공·생성 도구} | {경로} | {근거} | yes/no/limited | verified/replace/remove |

## Desktop Structure

- 기준 뷰포트:
- 첫 뷰포트:
- 그리드·pane·콘텐츠 위계:
- 스크롤 흐름과 밀도 변화:

## Mobile Transformations

| Desktop element | Operation | Mobile result | Reason |
|---|---|---|---|
| {요소} | retain/reorder/compress/collapse/defer/replace/sticky/remove | {결과} | {과업 근거} |

## States

| State | Trigger | User sees | Available action | Recovery |
|---|---|---|---|---|
| loading | | | | |
| empty | | | | |
| error | | | | |
| success | | | | |

## Object Flows

| Object | Create | View | Edit | After |
|---|---|---|---|---|
| {사용자가 만들거나 신청하는 대상} | {처음 만드는 화면} | {보는 화면} | {고치기·지우기·취소 화면 또는 n/a — 이유} | {그 행동의 결과 화면} |

## Scenario Facts

| Fact | Value | Screens |
|---|---|---|
| {날짜·인원·남은 횟수·금액·상태 이름} | {모든 화면이 인용할 값} | {이 값이 나오는 화면} |

## System Roles

| Role ID | 표시명 | 화면 |
|---|---|---|
| {spec 시스템 역할 표의 역할 ID} | {표시명} | 공용 권한차등 / 별도 화면 |

## Role Variants

| 요소 | {role-a} | {role-b} |
|---|---|---|
| {역할마다 다르게 보이는 요소} | 표시/숨김/비활성/읽기전용 | 표시/숨김/비활성/읽기전용 |

## Performance Budget

- 첫 화면 필수 자산:
- 지연 가능한 자산:
- 폰트 weight·이미지·영상·모션 예산:
- 저성능 기기와 느린 네트워크 폴백:

## Accessibility Contract

- 문서·랜드마크·헤딩 읽기 순서:
- 키보드·포커스·Escape 동작:
- 레이블·오류 연결·상태 알림:
- 대비·색 외 신호·터치 타깃:
- reduced-motion과 대체 경험:

## Adopt

- {benchmark 모드 또는 보유 리소스 조합에서 근거와 함께 채택할 원리}

## Adapt

- {제품에 맞게 바꿀 원리와 변환 이유}

## Avoid

- {접근성·성능·제품 맥락·저작권 때문에 가져오지 않을 요소}

## Open Decisions

| Decision | Layer | Recommendation | Owner |
|---|---|---|---|
| {아직 정하지 못한 결정} | strategy/scope/structure/skeleton/surface | {AI 권장안과 근거 한 줄} | {정할 사람} |

## Prompt Contract

GOAL —
AUDIENCE —
TASK —
FLOW —
HEADER —
MESSAGE —
FACTS —
CONTENT_INTEGRITY —
SECTION_ORDER —
CTA —
TRUST —
ASSETS —
LAYOUT —
RESPONSIVE —
STATES —
PERFORMANCE —
ACCESSIBILITY —
PRESERVE —
EXCLUDE —
SUCCESS —

## Success Checks

- 첫 5초 안에 핵심 약속과 주 행동을 설명할 수 있는가?
- 화면의 사실·수치·후기·브랜드 자산이 출처와 상태를 가지며, unverified 항목을 사실처럼 보이지 않는가?
- 주요 과업을 막는 상태·정보·행동 누락이 없는가?
- 모바일이 데스크톱 축소판이 아니라 우선순위에 맞게 재구성됐는가?
- 아름다움, 접근성, 성능 중 하나를 다른 하나의 희생으로 얻지 않았는가?
````

계약의 칸은 화면 문구가 아닙니다. `Audience and Tasks`, `Trust Strategy`, `Core Message`의 "다음에 이해해야 할
것"에 적은 문장은 설계 의도이며, 화면에는 `핵심 약속`과 `설명`에 적은 문구, CTA·라벨·상태 문구만 싣습니다.
칸을 채웠다는 이유로 그 내용을 설명 문단·안내 카드로 옮기지 않습니다(텍스트 예산:
`layout-block-anatomy.md` 공통 문법 #8).

벤치마크가 없는 경우에도 `Benchmark Sources`, `Adopt`, `Adapt`, `Avoid` 제목은 남길 수 있지만
`해당 없음 — product-derived`라고 명시합니다. 빈 제목으로 두지 않습니다. 단, 보유 리소스 조합
([site-benchmark-guide.md](site-benchmark-guide.md) 8절)이면 product-derived여도 채택·변형한 원본을 `Adopt`·`Adapt`에
원본 경로·요소 ID와 함께 적고, `코드·자산 재사용` 행은 `Asset Provenance`에도 둡니다. 사용자 라이브러리에서
가져온 코드·자산도 이 표에서는 외부 자산으로 보므로 `해당 없음 — 프로젝트 내부 자산만 사용`으로 적지 않습니다. 권리를 확인하지 못해
가져오지 않기로 한 원본 요소(로고·사진·문구)는 `Avoid`에 적습니다. 권리 확인 없이 이미 들어간 자산은 `Avoid`에 적고
`Asset Provenance`에도 Status `remove`로 남깁니다.

`Product Facts`에 표시할 사실이 없으면 행을 지우고 `해당 없음 — 사용자에게 제시할 사실 주장 없음`을
기록합니다. `Asset Provenance`도 외부·생성 자산을 쓰지 않으면 `해당 없음 — 프로젝트 내부 자산만
사용`이라고 기록합니다. 제목을 비워 두거나 출처 없는 값을 채우는 것보다 명시적 해당 없음이
낫습니다.

`Object Flows`와 `Scenario Facts`는 사용자가 무언가를 만들거나 신청·예약·주문하는 **여러 화면 앱**에서만
씁니다. 단일 페이지·랜딩이면 두 절을 지우거나 `## Object Flows`에 `NOT APPLICABLE — {이유}`를 적습니다.
`Object Flows`가 있고 해당 없음이 아니면 검증기는 다음을 요구합니다.

- 표에 `Object`·`Create`·`View`·`Edit`·`After` 열이 있고 대상이 한 줄 이상
- 행마다 `Create`·`View`·`After`가 비어 있지 않음. `Edit`은 화면 또는 `n/a — 이유`
- `After`가 그 행의 `View`나 `Create` 화면과 같지 않음. 끝은 목록·상세가 아니라 그 행동의 결과 화면입니다.
  결과가 별도 화면이 아니라 같은 화면의 완료 모습이면 `<화면>-<결과>` 이름을 주고 괄호로 밝힙니다
  (예: `board-added (board의 추가 완료 상태)`). 그 이름은 `States` 표의 success 행과 와이어프레임 상태 시트에
  같은 이름으로 있어야 하며, 사이트맵에는 화면으로 더하지 않습니다
- `## Scenario Facts` 절이 함께 있고 비어 있지 않음

`System Roles`와 `Role Variants`는 로그인 역할이 둘 이상일 때 씁니다. 역할 ID는 spec 시스템 역할 표를
그대로 옮기고 새 이름을 만들지 않습니다. Phase 2-5 와이어프레임 때 초안을 두고 Phase 4-1-1에서 확정합니다.
역할이 하나이거나 인증이 없으면 `## System Roles`에 `NOT APPLICABLE: single role`을 적고 `Role Variants`를
지웁니다. `System Roles`가 있고 해당 없음이 아니면 검증기는 `## Role Variants`를 요구하고, 변형표 값이
`표시`·`숨김`·`비활성`·`읽기전용`(또는 visible·hidden·disabled·read-only) 어휘를 쓰는지 봅니다. 작성 규칙은
SKILL.md 4-1-1에 있습니다.

`Scenario Facts`는 `Product Facts`와 다릅니다. `Product Facts`는 사용자에게 사실로 내보이는 검증 가능한 주장이고,
`Scenario Facts`는 시안 화면들이 함께 쓰는 시나리오 데이터(날짜·인원·남은 횟수·상태 이름)입니다. 모든 화면이
이 표만 인용하고, `Content Integrity`에서는 `prototype`으로 분류합니다. 흐름 고리·사람 카드·사실 표의 작성
규칙은 [korean-mobile-app.md](korean-mobile-app.md) 1~3절에 있습니다.

`Open Decisions`는 선택 절입니다. 사용자·상류 문서 어디에도 없는 결정은 지어내지 않고 여기에
권장안과 함께 올립니다. 정할 것이 없으면 절을 지우거나 `해당 없음`을 적습니다. 검증기는 다음을 봅니다.

- `Layer`는 `strategy`(누구의 어떤 변화)·`scope`(넣을 것과 뺄 것)·`structure`(흐름·상태 연결)·`skeleton`(화면 구성)·`surface`(색·타입·모션) 중 하나
- `scope`와 `structure`의 경계: 상류 정본(`PRODUCT.md`·spec·MVP 범위)이 다루지 않은 대상이나 기능 묶음을 새로
  넣거나 빼면 `scope`입니다. 이미 범위 안인 대상의 흐름 고리 칸(고치기·지우기·취소), 권한, 상태 연결을 정하는
  것은 `structure`입니다. 상류가 제외한 항목을 되살리는 결정은 크기와 관계없이 `scope`입니다
- `Recommendation`과 `Owner`가 비어 있지 않음. 권장안 없는 미결은 설계를 사용자에게 떠넘기는 것입니다
- `strategy`·`scope` 행이 남아 있으면 실패합니다. 목적·범위가 미결인 채로 구현에 들어가지 않습니다.
  실패 사유가 이것뿐이면 계약을 더 고치지 않고 `결정 대기`로 보고합니다(SKILL.md 4-4)
- `structure` 이하 행은 경고로 남고 통과합니다
- 이 절 없이 본문에 `미결`·`[확인 필요`·`[빈칸`을 흩어 적으면 경고합니다

`Content Integrity`의 분류 의미는 다음과 같습니다.

| Classification | 의미 | 사용자 노출 규칙 |
|---|---|---|
| `verified` | 출처와 최신성을 확인한 실제 내용 | 사실로 표시 가능 |
| `prototype` | 인터랙션 검증을 위한 샘플 | 프로토타입임을 표시하고 운영 화면에 승격 금지 |
| `placeholder` | 교체 전 임시 내용 | 최종 완료 전에 교체하거나 명시적으로 제거 |
| `hypothesis` | 아직 검증하지 않은 제품·사용자 가정 | 사실처럼 카피하지 않고 검증 과제로 남김 |

공개 사업·서비스·브랜드 사이트에 해당하면 [public-site-guide.md](public-site-guide.md)를 읽고
조건부 `Public Site Delivery` 절을 추가합니다. 기존 Product Facts·Content Integrity·CTA·Trust를
다시 정의하지 않고, 페이지·전환·콘텐츠 정본·구현 소유권·전문 감사·요청된 출시 조건을 연결합니다.
이 절은 공통 템플릿의 필수 제목이 아니며 기존 계약의 검증 형식과 비해당 화면을 바꾸지 않습니다.

## 4. 모바일 변환 문법

모바일은 열을 쌓는 CSS 규칙이 아니라 정보 우선순위 변환입니다.

| Operation | 의미 | 예 |
|---|---|---|
| `retain` | 위치와 역할 유지 | 핵심 메시지와 primary CTA 유지 |
| `reorder` | 과업 순서에 맞게 앞뒤 변경 | 이미지보다 가격·행동을 먼저 노출 |
| `compress` | 의미를 보존하며 밀도 축소 | 긴 메타데이터를 2행 요약으로 |
| `collapse` | 필요할 때 펼치게 접기 | 보조 FAQ·세부 필터 |
| `defer` | 첫 렌더 뒤로 지연 | 무거운 영상·보조 그래프 |
| `replace` | 모바일에 맞는 다른 패턴으로 교체 | 메가메뉴를 bottom sheet로 |
| `sticky` | 손가락 도달 영역에 지속 배치 | 체크아웃 CTA를 하단 고정 |
| `remove` | 과업에 기여하지 않는 장식 제거 | 데스크톱 전용 장식 레이어 |

모든 변환에는 이유가 필요합니다. `mobile: stack` 한 줄은 계약 미완성입니다.

## 5. 프롬프트 컴파일

`Prompt Contract`는 구현 도구가 달라도 동일하게 사용합니다.

- 로컬 구현: 네이티브 구현 작업자가 해석된 `MODULE_SKILL[frontend-design]`의 계약을 직접 읽어
  컴포넌트·CSS·상태 UI로 변환합니다.
- Stitch: 상위 Aphrodite가 해석한 `MODULE_SKILL[stitch]`의 계약을 직접 적용해 같은 계약을
  generate·edit·variants 의도에 맞는 Stitch MCP 입력으로 컴파일합니다. 활성 `/stitch` 등록은
  전제하지 않습니다.
- 후속 수정: `PRESERVE`와 변경할 변수 1~2개를 명시합니다.

색·폰트 값을 프롬프트마다 반복하지 않습니다. 프로젝트 `DESIGN.md`를 참조하고 프롬프트에는 역할과
구조를 적습니다. 벤치마크 카피·브랜드명·에셋 URL을 복제하지 않습니다.

## 6. 구현 인계와 검증

아프로디테는 API나 데이터 처리 로직을 소유하지 않지만, 사용자가 보게 될 상태와 행동 피드백의
설계는 소유합니다. 구현 담당자는 계약의 loading/empty/error/success/permission 상태를 실제 기능과
연결합니다.

완료 전에 다음을 확인합니다.

1. Experience Contract 정적 검증 통과
2. Product Facts·Content Integrity·Asset Provenance와 실제 렌더의 주장·자산 대조
3. 데스크톱·모바일 렌더에서 섹션 순서와 변환 대조
4. primary task를 처음부터 완료·실패·복구까지 실행
5. 키보드·포커스·reduced-motion·스크린리더 순서 확인
6. 실제 자산으로 성능 측정
7. `DESIGN.md`와 구현 토큰 드리프트 확인
8. `Object Flows`가 있으면 대상마다 Create에서 After까지 실제 렌더로 따라가고, `Scenario Facts`와 모든 화면의
   글자(날짜·인원·상태 이름)를 대조

## 7. 예시

```markdown
## Core Message
- 핵심 약속: 흩어진 PDF를 읽던 위치 그대로 다시 연다.
- 설명: 최근 문서와 진행률을 책장처럼 보여준다.
- 증거: 실제 파일명, 마지막 열람 시각, 페이지 진행률.

## CTA Strategy
- Primary: "이어서 읽기" — 최근 문서가 있을 때 첫 뷰포트에 1회.
- Secondary: "PDF 추가" — 빈 상태와 라이브러리 헤더에서 제공.

## Mobile Transformations
| Desktop element | Operation | Mobile result | Reason |
|---|---|---|---|
| 좌측 책 목록 + 우측 뷰어 | replace | 목록 화면과 전체화면 뷰어로 분리 | 좁은 폭에서 읽기 집중 유지 |
| 상단 페이지 제어 | sticky | 하단 엄지 영역 제어바 | 한 손 조작 거리 단축 |
| 책 표지 6열 | compress | 2열 + 제목 2줄 제한 | 식별 가능성과 스크롤 밀도 균형 |
```

이 예시는 색이나 폰트가 없어도 구현 방향을 구체화합니다. 시각 값은 `DESIGN.md`가 공급합니다.
