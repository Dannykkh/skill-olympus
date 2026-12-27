# 구현·검증·완료 증거

## Phase 5: Build and Critique

### 5-1. 구현 전 소비 게이트

코드를 쓰기 전에 다음을 읽습니다. 1번은 생략하지 않는 소비 게이트이고, 나머지는 0-1에서 판정한 계층이
요구할 때만 읽습니다.

1. 루트 `DESIGN.md` 전체, `PRODUCT.md`, 최신 experience·layout·direction
2. 판정한 계층이 strategy·scope면 brief, 벤치마크 모드면 benchmark, structure면 sitemap, 재렌더면 critique
3. 선택된 style recipe와 Interface Mode playbook의 해당 절
4. 여러 화면 앱이면 [korean-mobile-app.md](korean-mobile-app.md) 2~5절
5. 보유 리소스 조합이면 Layout Blueprint의 리소스 대응 표와 그 표가 가리키는 원본 캡처·코드 경로

Experience Contract의 `Prompt Contract`를 구현 지시로 사용합니다. `예쁘게`, `모던하게` 같은
소원으로 대체하지 않습니다. 여러 화면 앱을 작업자에게 나눠 맡기면 사람 카드, `Scenario Facts`,
맡은 화면의 화면 유형 행을 함께 넘기고 "사실 표에 없는 날짜·숫자·상태를 지어내지 말 것"을 지시합니다.
리소스 대응 표가 있으면 맡은 화면의 행과 원본 캡처·코드 경로를 함께 넘깁니다. 사용 권리를 확인한 `코드·자산 재사용` 행만
원본을 가져와 쓰게 하고, `시각 패턴 참고` 행은 새로 작성하게 하되 어느 쪽이었는지 작업자가 돌려주게 합니다.

시안용 숫자는 미리보기 데이터로 분리합니다. 실제 화면에서는 지표별 응답 필드와 단위, 로딩·실패·빈 상태를
확인하고 예시값이나 임의의 0을 대신 표시하지 않습니다. 연동 구현 시 젭마인 `references/test-scenario-guide.md`의
**표시 수치와 조회 범위** 중 화면 검사를 적용합니다. 시안만 요청받으면 연동 검증과 구분해 보고합니다.

### 5-2. 구현 어댑터

- Product Design: Phase 0에서 `READY`로 확인됐거나 승인된 설치 뒤 새 세션에서 노출이 확인됐을 때만
  사용합니다. Experience Contract의 Prompt Contract와 `DESIGN.md`를 입력으로 실제 방향 렌더와
  인터랙티브 프로토타입을 만들고, 결과는 Phase 5-4와 Phase 6의 동일한 비평·품질 게이트를 통과시킵니다.
- 로컬: 네이티브 구현 작업자가 `MODULE_SKILL[frontend-design]`의 계약을 직접 적용하여 기존
  스택과 컴포넌트 규칙에 맞게 구현. Product Design이 없거나 거절·확인 불가·재시작 대기이면 이 경로로 진행
- Stitch: 명시 요청이 있을 때 `MODULE_SKILL[stitch]` 전체를 직접 읽고 그 preflight·상태·검증
  계약을 적용합니다. 사용자 의도를 generate·edit·variants·loop·react 중 하나로 분류한 뒤 현재
  노출된 Stitch MCP capability를 직접 사용하며 `/stitch` 등록이나 고정 도구 이름을 가정하지 않습니다.
- Stitch loop: 해석된 `MODULE_ROOT[stitch]` 기준으로 사이트맵을 `.stitch/SITE.md` 실행 상태로 파생
- Stitch react: Stitch 결과를 기존 React 구조에 반영하되 프로젝트 manifest와 테스트를 우선

Stitch는 디자인 정책을 다시 결정하지 않습니다. 루트 `DESIGN.md`와 `docs/design-refs/`가 정본이고
`.stitch/`는 원격 ID·다운로드·재개 상태만 소유합니다. Stitch MCP나 필수 capability가 없으면 해당
경로를 `BLOCKED` 또는 `NOT RUN`으로 보고하며 원격 결과를 생성했다고 주장하지 않습니다.

### 5-3. 구현 로그

페이지·작업당 하나의 `docs/design-refs/YYYY-MM-DD-impl-log-{slug}.md`에 실제 Prompt Contract,
변경 범위, 보존 영역, 구현 중 계약 변경을 누적합니다. 리소스 대응 표가 있으면 행마다 실제로 쓴 방식과
앱의 컴포넌트·호출 위치(`코드·자산 재사용`이면 원본 경로 → 사용처, 사용처는 그 자산을 실제로 쓰는 컴포넌트·호출 위치)를 적습니다.

### 5-4. Baseline-worthiness gate

첫 결과에서 바로 레이아웃·위계·카피를 고정하지 않습니다.

- 구조·메시지·모바일 흐름이 좋음: 보존 영역 선언 후 변수 1~2개 variants
- 구조·메시지가 나쁨: 섹션 순서·레이아웃·카피·CTA·신뢰 위치까지 수정 후 재렌더

[render-critique-loop.md](render-critique-loop.md)를 따르고 실제 스크린샷을 봅니다.
HTML 정적 검사만으로 시각 충실도를 선언하지 않습니다.

### 5-5. Product Design 유무 대조

사용자가 유무 비교를 요청했거나 exact Product Design adapter를 처음 도입해 기준선이 없으면
[render-critique-loop.md](render-critique-loop.md)의 Adapter Comparison Contract를
실행합니다. 로컬과 Product Design 후보에 동일한 brief, Experience Contract, `DESIGN.md`, 실제
카피·데이터·상태, viewport·theme를 제공합니다. 과업 완수, 위계, 방향 차별성, 반응형 변환,
접근성, 성능, 기존 코드 적합성을 실제 렌더와 실행 증거로 비교합니다. plugin 결과라는 이유만으로
승자로 정하지 않습니다.

adapter가 `READY`가 아니면 가상 결과를 만들지 않고 비교를 `NOT RUN`으로 남기며 로컬 구현을
계속합니다. 결과는 `docs/design-refs/YYYY-MM-DD-adapter-comparison-{slug}.md`에 기록합니다.

## Phase 6: Validate the Experience

### 6-0. Antigravity `/browser` 실행 경계

Antigravity에서 사용자가 `/browser`를 명시적으로 열었거나 현재 세션에 네이티브 browser capability가
노출돼 있으면 URL 탐색, 실제 화면 관찰, 과업 경로 실행에 우선 사용합니다. 이 스킬이 slash command를
프로그램적으로 호출한다고 가정하지 않습니다. 관찰 결과는 동일한 viewport·theme·상태와 스크린샷 근거로
Experience Contract 및 아래 게이트에 연결합니다. 브라우저 capability가 없으면 사용 가능한 로컬 렌더·
스크린샷 경로로 축소하고, 관찰하지 못한 항목을 `PASS`로 처리하지 않습니다.

### 6-1. Benchmark conformance

벤치마크 모드이거나 리소스 대응 표가 있으면 [site-benchmark-guide.md](site-benchmark-guide.md)의
Gate E~F를 실행합니다. 픽셀 유사성이 아니라 Adopt·Adapt 결정, 데스크톱·모바일 변환, 제품 적용 근거를 대조합니다.
같은 과업·상태의 **원본 캡처와 구현 캡처를 한 쌍**으로 놓고 첫 화면의 정보 순서, 핵심 조작 위치, 화면 전환을
봅니다. 리소스 대응 표의 행은 8절 어휘(`반영`/`의도한 변형`/`불일치`/`신규 설계`/`NOT RUN`)와 판정 순서로 판정하고, `불일치`는 그
화면의 미해결 항목으로 남깁니다. 자체 시안 간 비교와 6-4 품질 검증은 이 대조를 대신하지 않습니다.

### 6-2. 미학 비평

네이티브 시각 비평 작업자가 [render-critique-loop.md](render-critique-loop.md)의
비평 계약을 사용해 다음을 실제 렌더로 평가합니다.

- 시각 논지와 제품 고유성
- 메시지·CTA·신뢰의 위계
- 구도·비례·여백·밀도·리듬
- 타이포·색·재질·모션의 일관성
- signature 장면과 주변 요소의 절제
- 모바일에서의 재구성 품질

AI Slop이 없다는 것만으로 통과시키지 않습니다. 한국 사용자 대상 모바일 앱이면
[korean-mobile-app.md](korean-mobile-app.md) 8절의 P0·P1 체크리스트로 스크린샷을 보고,
P0·P1은 완료 전에 고칩니다.

### 6-3. 과업·상태 검증

주 과업을 시작→진행→완료와 실패→복구 두 경로로 실행합니다. 사이트맵, Experience Contract,
실제 내비게이션과 상태가 일치해야 합니다. Experience Contract `Page Goal`의 `관찰 가능한 성공 조건`을 항목별로
`PASS`/`FAIL`/`NOT RUN`으로 판정하고 근거(실행 경로·스크린샷)를 남깁니다. 처음 정한 완성 상태를 끝에서 확인하는
단계이며, 조건이 관찰할 수 없게 쓰였으면 `FAIL`이 아니라 계약을 고칩니다. `Object Flows`가 있으면 대상마다 Create에서 After까지 따라가고,
읽기 전용 작업자 하나가 `Scenario Facts`와 모든 화면의 글자를 대조해 어긋난 사실과 누른 뒤 갈 곳이 없는
조작만 돌려줍니다. 고치는 것은 메인입니다([korean-mobile-app.md](korean-mobile-app.md) 3절).

상태 변경·외부 처리 화면은 Experience Contract의 `States`·`CTA Strategy`에 따라 처리 중,
결과 미확정, 확정 실패, 완료와 복구를 확인합니다. 타임아웃을 즉시 실패로 표시해 새 작업을 만들거나
새로고침 후 이미 완료된 작업을 다시 제출하지 않도록 결과 조회/재시도 계약을 구현 담당과 연결합니다.
버튼 비활성화는 UX 증거이며 서버 멱등성·실제 부수 효과 검증은 해당 백엔드/QA 증거로 구분합니다.

### 6-4. 품질 검증

1. `MODULE_SKILL[ui-ux-auditor]`를 직접 읽어 반응형, 다크모드, 접근성, 성능, 폼, 내비,
   타이포, 모션, AI Slop 감사
2. `MODULE_SKILL[web-design-guidelines]`를 직접 읽어 Web Interface Guidelines 감사
3. 데스크톱·모바일 × 지원 테마 스크린샷 관찰
4. 키보드·포커스·레이블·상태 알림·reduced-motion 확인
5. 실제 이미지·폰트·영상·스크립트로 성능 측정
6. `DESIGN.md` lint는 대화형일 때만 보조 신호로 사용. 헤드리스 무출력은 통과로 간주하지 않음
7. 한국어 텍스트가 있는 화면이면 `scripts/wrapcheck.mjs`로 한글 줄바꿈 실측. 폰 폭과 데스크톱 폭
   (`360,390,768,1280`을 넘긴다. 검사기 자체 기본값은 390·768·1280), 폰 폭 하나는 `--text 200 --zoom 200`까지. 웹폰트 로드를 확인한 상태에서
   재고, 고친 뒤 같은 조건으로 다시 잰다. 처방·보고·`NOT RUN` 조건은
   [korean-line-break.md](korean-line-break.md)
8. 루트 `DESIGN.md`에 `## Learned Rules`가 있으면 규칙마다 실제 렌더·코드와 대조해 `PASS`/`FAIL`/`NOT RUN`으로
   판정합니다. `FAIL`은 사용자가 이미 지적한 실수의 재발이므로 다른 다듬기보다 먼저 고칩니다

대표 모션·물리 반응·복제 작업은 Web Motion Contract의 장면별 입력·중간 상태·수렴 검사를
실행합니다. `scripts/measure_web_motion.py` 또는 기존 프로젝트 테스트로 근거를 수집하고,
미학 비평·모바일 과업·reduced-motion 검증 결과와 함께 보고합니다. 계측만 한 결과는
`UNVERIFIED`이며, 자동 검사의 `PASS`는 실행한 장면별 기준에만 적용합니다.

자동 수정→재검증은 최대 2라운드입니다. 남은 문제는 숨기지 않고 잔여 이슈로 보고합니다.

## Completion Evidence

완료를 보고하려면 적용 가능한 항목이 모두 있어야 합니다.

- brief 첫 줄의 계층 판정과 Source Mode
- strategy·scope 판정이면 `PRODUCT.md` 검증 결과와 남은 `Open Decisions`
- 벤치마크가 있으면 캡처 근거와 Adopt·Adapt·Avoid
- 보유 리소스 조합이면 brief `## 원본 확인`(채택하지 않은 원본과 이유 포함), 리소스 대응 표, 원본·구현 캡처 쌍과
  행별 판정(`반영`/`의도한 변형`/`불일치`/`신규 설계`/`NOT RUN`). 리소스 조합 실적은 `반영`·`의도한 변형` 행만
  세고 그중 `사후 기록` 수를 따로 적음. 재사용 방식은 실적 행만 판정 뒤 실제 방식으로 `시각 패턴 참고`와 `코드·자산 재사용`을
  나눠 셈. `신규 설계` 화면은 리소스 조합 실적에 넣지 않음. `불일치`가 남은 화면은 완료가 아니라 잔여 이슈이고,
  `NOT RUN` 행도 잔여 이슈로 적음. 해당하지 않으면 `NOT APPLICABLE`
- Experience Contract 검증 통과. strategy·scope 미결만 남았으면 통과가 아니라 `결정 대기`와 막는 결정 목록
- 새 화면·구조 변경이면 시각 탐색 전에 만든 데스크톱·모바일 와이어프레임 파일, 덜어내기 기록(뺀 것과 남긴
  설명 문구의 이유), 다섯 기준의 판단 근거
- 기능형 화면이면 공통 문법 #9의 메인·조작 배치와 첫 뷰포트 기록, 와이어프레임과 최종 렌더의 판정
- 선택된 방향의 실제 렌더 또는 생략 근거
- `DESIGN.md`와 Layout Blueprint
- 데스크톱·모바일 구현 스크린샷
- 미학 비평과 주 과업 검증, `Page Goal` 성공 조건별 판정
- 접근성·성능·가이드라인 결과
- 한국어 화면이면 한글 줄바꿈 실측 전후 수(쪼개짐·넘침·버튼 글자 잘림·안 눌림)와 잰 폭·브라우저·폰트,
  또는 `NOT RUN` 이유. 한국어 텍스트가 없으면 `NOT APPLICABLE`
- 여러 화면 앱이면 `Object Flows` 검증과 사실 대조 결과(어긋남 수와 고친 수). 한국 사용자 대상이면
  P0·P1 체크리스트의 남은 항목과 시장 관례 판정 또는 `시장 관례 NOT RUN` 이유. 해당하지 않으면 `NOT APPLICABLE`
- 잔여 이슈와 다음 진화 후보
- `## Learned Rules`가 있으면 6-4의 규칙별 판정. 7-1을 실행했으면 후보 수, 승인·보류한 번호, 추가한 규칙
- `Product Design Gate`: `READY`/`ABSENT`/`RESTART_REQUIRED`/`UNKNOWN`/`UNSUPPORTED`, exact selector,
  marketplace·설치·세션 노출 근거, 추천·동의 결과,
  실제 선택한 Product Design/local/Stitch 어댑터. 적용 대상이 아니면 `NOT APPLICABLE`
- Product Design 유무 대조가 요청됐거나 첫 도입이면 adapter comparison 결과 또는 `NOT RUN` 이유
- Web Motion Contract 적용 여부와 선택한 엔진. 대표 모션·물리 반응·복제면 실제 입력 trace,
  장면별 검사 결과와 시각 근거. 영상 요청이면 `video-maker` 인계 근거
- 공개 사이트 확장 적용 시 `Public Site Delivery`의 인계·검증 상태와 후속 담당. 디자인 범위의
  완료, 기능 연결·QA, 요청된 출시 점검의 완료를 구분하고 미실행을 준비 완료로 보고하지 않음
- `Module Coverage`: 각 내부 모듈의 절대 해석 경로, module/native-fallback/NOT RUN 상태,
  미실행 범위. 조건부 모듈은 NOT REQUESTED/requested를 구분하고, 요청된 경로의
  `NOT RUN`/`UNVERIFIED`/`BLOCKED` 항목은 완료 증거로 계산하지 않음
