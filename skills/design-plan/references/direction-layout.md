# 방향 탐색과 레이아웃 계약

## Phase 3: Explore Direction and System

### 3-1. 실제 렌더 방향 탐색

[render-critique-loop.md](render-critique-loop.md)의 필수 조건에 해당하면 텍스트 카드만
제시하지 않고 서로 다른 실제 화면 3안을 렌더합니다.

후보는 통과한 와이어프레임의 과업·주 행동·정보 순서를 입력으로 사용합니다. 후보가 그 결정을
바꾸면 해당 후보의 와이어프레임을 다시 검토하고 Phase 2-5 게이트를 통과시킵니다.

- 동일한 실제 카피·데이터·상태 사용
- 구성·위계·명도·타입·재질·모션 중 최소 4축 차이
- 데스크톱 대표 화면 + 모바일 핵심 화면 포함
- 스크린샷만 먼저 보고 이해·구도·리듬·제품성·신뢰·모바일을 비평

모션이 제품의 대표 표현이면 [web-motion-engineering.md](web-motion-engineering.md)를
읽고 후보의 핵심 입력→반응을 작은 프로토타입으로 실행합니다. 정적 화면 비평과 실제 조작감
비평을 함께 direction에 남기고, 새 주 행동이 생기면 Phase 2-5로 돌아갑니다.

선택 결과와 탈락 이유를 각각 `direction`과 `critique` 파일에 저장합니다. 실제 렌더를 만들지 않은
경우 생략 근거를 기록합니다.

### 3-2. 시각 시스템

`MODULE_SKILL[frontend-design]`을 직접 읽고 다음 순서로 확정합니다.

1. 선택된 방향과 제품 근거
2. 맞는 스타일 레시피 1개 또는 제품 유도 방향
3. 지배색 1 + 액센트 1, 실제 대비
4. 한글 글리프를 실제 로드하는 폰트 시스템과 자리별 줄바꿈 규칙
   ([korean-line-break.md](korean-line-break.md) — 제목·본문·좁은 칸·코드)
5. 밀도·간격·라운드·표면·모션 예산
6. 기억에 남을 signature 요소 정확히 1개

색·폰트 DB는 폴백이지 디자인의 출발점이 아닙니다. 값과 근거를
[design-md-guide.md](design-md-guide.md) 스키마의 루트 `DESIGN.md`에 저장합니다.

## Phase 4: Contract the Layout and Behavior

### 4-1. Layout Blueprint

Phase 2-5에서 검증한 Layout Blueprint를 선택된 시각 방향과 대조하고 페이지별로 다음을
정교화합니다. 구조·주 행동이 바뀌면 Phase 2-5 게이트를 다시 실행합니다.

- 블록 순서와 각 블록이 답하는 사용자 질문
- 필수 요소, 잉크 위계, 강조 1개, CTA 문법
- 첫 뷰포트와 스크롤 중 밀도 변화
- 기능형 화면의 pane·표·필터·상태 위치
- 기능형 화면은 공통 문법 #9의 주 작업 대상·상단 누적 높이·조작 배치 기록을 와이어프레임에서 이어받음
- 사용 가능한 scaffold와 적용 범위
- 보유 리소스 조합이면 화면별 리소스 대응 표(요구, 원본 경로·요소 ID, 범위, 채택할 배치·동작, 바꿀 점과 이유,
  적용 위치, 재사용 방식 — [site-benchmark-guide.md](site-benchmark-guide.md) 8절)

산출물: `docs/design-refs/YYYY-MM-DD-layout-{slug}.md`

### 4-1-1. 역할별 화면 (Role Variants)

역할이 둘 이상이면 Phase 2-5에서 결정한 화면 처리를 아래 형식으로 상세화합니다. `spec.md` 시스템 역할 표의 `화면` 열이 처리 방식을 결정합니다.

| `화면` 열 | 산출물 | 내용 |
|---|---|---|
| 공용 권한차등 | 기본 Blueprint + **역할별 변형표** | 같은 블록 순서 위에서 요소별로 역할에 따른 노출을 고정 |
| 별도 화면 | **역할 전용 Blueprint** 별도 파일 | `docs/design-refs/YYYY-MM-DD-layout-{slug}-{role}.md`. 블록 순서·첫 뷰포트·과업을 처음부터 다시 설계 |

역할별 변형표는 요소 x 역할 격자이며, 값은 `operation-scenarios.md` 거부 동작과 같은 어휘를 씁니다.

| 요소 | superadmin | admin | operator | user | guest |
|---|---|---|---|---|---|
| 주문 삭제 버튼 | 표시 | 표시 | 숨김 | 숨김 | 숨김 |
| 금액 입력란 | 표시 | 읽기전용 | 읽기전용 | 숨김 | 숨김 |
| 관리 메뉴 | 표시 | 표시 | 표시 | 숨김 | 숨김 |

규칙:

- 값은 `표시` / `숨김` / `비활성` / `읽기전용` 중 하나입니다. `403`·`404 위장`은 화면이 아니라 라우팅 결과이므로 진입 차단 항목에만 씁니다.
- **숨김과 비활성을 구분합니다.** 숨김은 권한이 있다는 사실 자체를 감추고, 비활성은 존재를 알리되 막습니다. 어느 쪽인지 정하지 않으면 구현자가 임의로 고릅니다.
- 상류 문서로 정해지지 않는 칸은 비우지 않고 권장값 뒤에 `(미결)`을 붙여 적고(예: `숨김 (미결)`), 같은 요소 이름으로 `Open Decisions`(structure)에 올립니다. 답이 오면 `(미결)`을 지웁니다.
- 전권 역할(superadmin)은 모든 요소가 `표시`인 기준 화면이며 별도 변형표를 만들지 않습니다.
- 역할을 지웠을 때 **화면이 텅 비거나 CTA가 사라지는 경우**를 확인합니다. 그 역할에는 다른 진입점이나 빈 상태 문안이 필요하다는 신호입니다.
- 역할이 1개이거나 인증이 없으면 `NOT APPLICABLE: single role`로 기록하고 이 절을 생략합니다.

Experience Contract의 `## System Roles`와 `## Role Variants` 절은 Phase 2-5 초안부터 두고 여기서 확정해 Phase 4-4 검증이 잡을 수 있게 합니다.

### 4-2. Responsive Transformation

데스크톱 요소마다 `retain/reorder/compress/collapse/defer/replace/sticky/remove` 중 하나와 이유를
Experience Contract에 기록합니다. `모바일은 1열 stack`만 있으면 실패입니다.

### 4-3. Web Motion Contract

브라우저에서 실행되는 signature motion, 스크롤 연동, 레이아웃 전환, 텍스트·SVG·Canvas/WebGL 모션이 있으면
[web-motion-contract.md](web-motion-contract.md)를 읽고 각 장면의 목적, trigger, engine,
fallback, cleanup, 검증 방법을 기록합니다. CSS transition·View Transitions·Scroll-driven
Animations를 우선하고, pin·snap·복잡한 timeline·DOM 재배치·텍스트 분할·SVG path가 실제로 필요할
때만 GSAP core, ScrollTrigger, Flip, SplitText, SVG plugin을 선택합니다. 프로젝트 manifest에 없는
dependency를 자동으로 추가하지 않습니다.

물리 반응·Canvas/WebGL·대표 인터랙션을 만들거나 원본 모션을 가져오고 복제하면
[web-motion-engineering.md](web-motion-engineering.md)의 해당 절만 추가로 읽습니다.
원본에서 관찰한 수치와 제품에 적용할 값을 구분하고, 장면별 검증 기준을 direction 또는 layout에
기록합니다. 기능형 UI의 단순 상태 전환에는 이 확장 절차를 요구하지 않습니다.

이 계약은 실시간 웹 UI만 다룹니다. Remotion, HyperFrames, BGM·SFX, MP4 렌더링, 영상용 storyboard는
Aphrodite의 범위 밖이며 `video-maker`로 인계합니다.

### 4-4. 계약 검증

Experience Contract를 완성하고 다음을 실행합니다.

```bash
python <DESIGN_PLAN_SKILL_DIR>/scripts/validate_experience_contract.py \
  docs/design-refs/YYYY-MM-DD-experience-{slug}.md
```

`PRODUCT.md`를 만들거나 고쳤으면 같은 스크립트를 `--product PRODUCT.md`로 한 번 더 실행해 검증합니다.
검증 실패 시 구현으로 넘어가지 않습니다. 실패 사유가 `Open Decisions`의 strategy·scope 미결뿐이면
(출력의 `blockingDecisions`에 이름이 있고, 그 한 줄 외에 `errors`·누락·빈 절이 없음) 계약은 더 고칠 것이 없고
사람의 답만 남은 상태입니다. 이때 결과를 `결정 대기`로 보고합니다 — 막는 결정마다 권장안과 정할 사람을 적고,
`--plan-only`나 질문할 수 없는 실행도 여기서 끝내되 "계획 완료"나 "검증 통과"로 쓰지 않습니다. 권장안을
사용자 결정처럼 적어 검증을 통과시키지 않습니다. 그 밖의 실패는 고쳐서 다시 검증합니다. 이 스크립트는 완성도를 검사하며 아름다움과 사용성은
Phase 5~6의 실제 렌더로 검증합니다. `## System Roles`가 있고 `NOT APPLICABLE`이 아니면
`## Role Variants`도 함께 요구하며, 변형표가 `표시/숨김/비활성/읽기전용` 어휘를 쓰지 않으면 실패합니다.
`## Object Flows`가 있고 `NOT APPLICABLE`이 아니면 대상마다 Create·View·Edit·After와 `## Scenario Facts`를
요구합니다. After가 그 행의 View·Create 화면과 같거나 Edit이 이유 없는 `n/a`면 실패합니다.
