# 워크플로우 가이드

프로젝트 규모와 상황에 따른 워크플로우 선택 가이드입니다.

---

## 전체 파이프라인

```
설계 (What)        구현 (Build)            검증 (Verify)         배포 (Ship)
─────────────     ─────────────────      ─────────────        ──────────────
                  ┌ /agent-team ──┐
/zephermine ──→   │ (CLI 네이티브) │ ──→  /minos ──→  Docker 배포 요청
(없으면 자유 모드)  └───────────────┘                       (source-only 직접 로드)
```

기본 활성 slash 진입점은 파이프라인 하네스와 런타임 어댑터에만 제공됩니다. `docker-deploy`, `mermaid-diagrams`, `documentation-and-adrs`, `code-reviewer` 같은 source-only 기능은 자연어로 요청하면 카탈로그의 정확한 `SKILL.md`를 직접 읽어 적용합니다. 해당 이름의 slash 호출이 필요할 때만 `--include-source-only-skills`로 활성화합니다.

Antigravity에서는 네이티브 workflow가 단순 요청을 먼저 소유합니다. `/goal`은 지속성, `/plan`과
`/grill-me`는 가벼운 계획·인터뷰, `/teamwork-preview`는 가용한 일반 장기 팀 작업, `/learn`은 최근
교정 학습, `/schedule`은 예약·반복 실행, `/browser`는 브라우저 관찰에 사용합니다. Olympus 하네스는
저장형 설계 묶음, Wave·파일 소유권, 반복 가능한 테스트 증거, 검증·감사 로그가 필요한 경우에만
추가합니다. 자세한 매트릭스는 [Antigravity CLI 통합](resources/antigravity-cli.md)을 따릅니다.

### 각 Phase의 역할

| Phase | 진입점/요청 | 산출물 | 핵심 질문 |
|-------|--------|--------|----------|
| **설계** | `/zephermine` | 스펙(시스템 역할 표), 기능 모듈 섹션(Module Contract) + 하네스, QA 시나리오, API 명세(허용 역할), DB 스키마, 역할 레인 도면, RBAC 매트릭스 | **무엇**을 만드는가? |
| **디자인** | `/aphrodite` | 요청 결정 계층 판정, 루트 `PRODUCT.md`(대상·범위·출처 라벨), 시각 탐색 전 와이어프레임 판단 결과, Experience Contract, 레이아웃 청사진, 역할별 화면 변형표, DESIGN.md; 대표 모션·복제 시 입력 trace와 장면별 검증 | **무엇을 먼저 보고 어떻게 움직이며 어떻게 느끼는가?** |
| **아키텍처** | `아키텍처를 검토하고 ADR로 기록해줘` | ADR, 기술 스택 결정 | **어떤 구조**로 만드는가? |
| **구현** | `/agent-team` (설계가 없으면 자유 모드) | 소스 코드 | **코드**를 작성 |
| **검증** | `/minos` | 테스트 코드, QA 보고서 | **동작**하는가? |
| **배포** | `Docker 배포 환경 만들어줘` | Dockerfile, docker-compose, install.bat | **어떻게 배포**하는가? |

### 각 Phase에서 사용되는 리소스

공개 사업·서비스·브랜드 사이트는 [아프로디테 공개 사이트 가이드](../skills/design-plan/references/public-site-guide.md)의
조건부 확장을 사용합니다. 젭마인은 방문자·오퍼·주요 전환·페이지/기능·필요한 출시 조건을 정하고,
아프로디테는 사실 기반 카피·브랜드 신뢰·화면 코드·렌더 비평을 맡습니다. 포세이돈은
같은 프론트 작업자에게 디자인 계약과 기능 계약을 전달해 라우팅·상태·API·데이터 연결을 통합합니다.

아르고스는 계약과 실제 구현을 대조하고, 미노스는 [공개 사이트 QA](../skills/minos/references/public-site-qa.md)로
CTA·폼의 실제 결과·모바일·링크 등을 검증합니다. SEO 감사와 테미스의 실제 처리/방침 검토 결과를
연결하고, 출시 점검이 요청되면 클리오가 [공개 사이트 출시 준비](../skills/clio/references/public-site-release.md)의
필수 조건·운영 환경·미확인을 모아 판정합니다. QA PASS·디자인 완료·전문 감사 점수/초안은 각각의
범위에서 보고하며 운영 출시 완료로 합산하지 않습니다. 관리 화면·국소 UI 수정에는 이 확장을 강제하지 않습니다.

로그인, JSON의 객체·필드 권한, DB 접근, 업로드와 웹셸 방지는
[서버 검증 계약](../skills/code-reviewer/references/security-audit.md#api-직접-호출서버-검증-계약)을
따릅니다. 젭마인은 허용 범위를 명세에 담고 이리스와 포세이돈은 구현 전부터 관련 기준을 적용합니다.
리뷰는 변경된 코드와 설정을 확인합니다. API 테스터와 미노스는 허용·거부 결과와 데이터 변화를 확인하고
아르고스는 실행 증거를 대조합니다. 예를 들어 “본인 프로필 수정 API를 보안 기준에 맞춰 개발해줘”와
“파일 업로드와 다운로드의 보안 설정을 점검만 해줘”처럼 범위를 지정할 수 있습니다.

SQL·HTML·템플릿·XML·명령·파일 경로 등에 들어가는 입력값은
[사용 지점별 방어와 확인 값](../skills/code-reviewer/references/security-audit.md#사용-지점별-방어와-확인-값)으로
점검합니다. 격리된 테스트 환경에서 `O'Brien` 같은 무해한 값을 직접 요청으로 넣습니다. DB를 통한 웹셸 생성은
DB 계정의 파일·명령 권한 설정으로 확인합니다. 실제 웹셸이나 대량 공격은 실행하지 않습니다.

[보안 우선 원칙](../skills/code-reviewer/references/security-audit.md#보안-우선-원칙)에 따라
관련 결과는 전체 통과율보다 먼저 표시합니다. 예를 들어 “보안 판단 — 본인 정보 수정은 통과했지만
타인 정보 비공개 검사는 테스트 계정이 없어 미실행입니다. 배포 전에 이 조건을 확인해야 합니다.”처럼
확인한 범위와 남은 조치를 구분합니다.

#### 아이기스로 보안만 점검하기

[아이기스](../skills/aegis/SKILL.md)는 설계서나 변경분 없이 현재 프로젝트에서 바로 사용할 수 있습니다.
Codex에서는 `$aegis`를 선택하거나 `아이기스`로 요청합니다.

| 호출 예시 | 점검 범위 |
|---|---|
| `/aegis` 또는 `아이기스 전체` | 전체 영역의 방어 설정, 공식 예방 권고와 기존 검증 기록 |
| `$aegis 로그인 권한` | 로그인·세션 및 POST JSON 처리 시 역할·소유권 보호와 타인 데이터 비노출 |
| `아이기스 DB 업로드` | DB 접근 정책과 저장된 값의 재사용, 파일 저장 격리와 실행 차단, DB를 통한 웹셸 생성 권한 |
| `/aegis 운영` | 배포 버전, 경보 전달, 대응·복구 기록 |

서비스·환경·근거 경로를 함께 지정할 수 있습니다. 예를 들어 `아이기스 운영 docs/qa/ 기준으로`라고 요청하세요.
파일 변경이나 대상 서버 접속 없이 대화에 결과를 남깁니다. 실행 근거가 없는 항목은 통과로 집계하지 않습니다.

#### 공식 보안 권고를 반영하는 방법

“이 프로젝트의 최신 보안 권고만 정리해줘”라고 요청하면 `code-reviewer`의
[공식 보안 권고와 운영 대응](../skills/code-reviewer/references/security-maintenance.md)을 적용합니다.
실행할 때마다 대상 버전과 공식 자료를 대조하고 출처·확인 시각·필요한 조치와 미확인 사유를 남깁니다.
공개 제품명과 지원 계열로 조회하며 비공개 의존성 목록이나 코드를 외부에 보내지 않습니다.

| 요청 예시 | 결과 |
|---|---|
| “인증 공급자 변경에 필요한 보안 조치를 개발에 반영해줘” | 해당 제품의 권고와 회귀 테스트를 기존 완료 기준에 연결 |
| “배포 전 보안 점검을 해줘” | 소스·산출물·운영 반영 근거를 구분하고 감리와 출시 판정에 전달 |
| “운영 보안 점검만 해줘” | 제공된 로그·설정·경보 수신·복원 기록을 대조하고 필요한 후속 조치를 보고 |

상시 감시 서비스나 예약 작업을 설치하지 않습니다. 운영 관찰 자료가 없으면 설정으로 확인한 범위까지만 보고합니다.

#### 상태 변경과 복구

상태 변경·외부 연동·비동기 처리에는 [상태 변경의 신뢰성 계약](../skills/code-reviewer/references/reliability-contract.md)을
조건부로 적용합니다. 젭마인이 동일 업무 식별·원자성 경계·부분 성공 복구·데이터 불변 조건을 기존
AC/QA에 연결하고, 포세이돈이 구현합니다. 미노스/API 테스터는 반복·동시 요청·응답 유실·
재전달의 실제 데이터와 부수 효과를 확인하고, 아르고스가 계약과 증거를 대조하며 클리오가 기존 필수
기준으로 집계합니다. 아프로디테는 처리 중·결과 미확정·실패/복구 UI를 맡습니다. 단일 DB 작업에
분산 구조나 큐를 추가하지 않고, 없는 경계의 검사는 제외 근거만 남깁니다. 별도 스킬 등록은 없습니다.

#### 단계별 도구

| Phase | 스킬 | 필요 시 명시적으로 쓰는 에이전트 | MCP |
|-------|------|-----------------|-----|
| **설계** | zephermine | 현재 CLI의 네이티브 계획·탐색 및 artifact-writer | Tavily/Exa (선택 리서치), 설치된 Codex/Antigravity 외부 리뷰 프로세스 (선택) |
| **아키텍처** | documentation-and-adrs, mermaid-diagrams (source-only 직접 로드) | 네이티브 계획·검토 | 공식 기술 문서 (필요 시) |
| **구현** | agent-team (활성) | 네이티브 작업자 + 프로젝트 설정·인접 코드·테스트 계약 | Playwright (E2E), Context7 (선택 문서 조회) |
| **검증** | minos·aegis·consistency-audit (활성), code-reviewer (source-only 직접 로드) | 네이티브 테스트·리뷰 작업자 | Playwright (테스트 실행) |
| **배포** | docker-deploy (source-only 직접 로드) | — | — |
| **공통** | mnemo·hestia (활성), commit-work·deprecation-and-migration (source-only 직접 로드) | 네이티브 범용 작업자; 보안 감사 시 source-only code-reviewer 계약 | GitHub (PR/이슈) |

MCP 열의 서버는 통합 설치기가 기본으로 등록하지 않습니다. 등록된 stdio MCP 서버는 CLI가 세션을 시작할 때마다 함께 띄우기 때문입니다. 쓰려면 `install.bat --register-mcp`(`./install.sh --register-mcp`) 또는 [MCP 설정 안내](../mcp-configs/README.md)의 `install-mcp*.js`로 등록합니다.

---

## 규모별 워크플로우 선택

### 대형: 신규 프로젝트, 복잡한 다기능 시스템

```
/zephermine → 아키텍처 검토·ADR 작성 요청 → /agent-team → /minos → Docker 배포 요청
```

1. **`/zephermine`**: 심층 인터뷰 → 리서치 → 스펙 → 섹션 분리
2. **아키텍처 검토·ADR 작성 요청**: 네이티브 대안 비교 → 프로젝트 제약 검증 → source-only `documentation-and-adrs` 직접 로드
3. **`/agent-team`**: 섹션별 teammate 배정 → Wave 병렬 구현 → verify
4. **`/minos`**: QA 시나리오 → Playwright 테스트 → Healer 루프
5. **Docker 배포 요청**: source-only `docker-deploy`를 카탈로그에서 직접 읽어 Dockerfile + docker-compose + 설치 스크립트 생성

**예시**: SaaS 플랫폼, 관리자 대시보드, 멀티테넌트 시스템

---

### 중형: 기존 프로젝트에 기능 추가

```
/zephermine → /agent-team 또는 수동 구현 → /minos
```

1. **`/zephermine`**: 요구사항 정리 → 영향 분석 → 섹션 분리
2. **구현**: 독립 작업의 분장·통합 관리가 필요하면 `/agent-team`, 그 계약이 필요 없는 작은 작업은 수동 구현. 섹션 개수만으로 선택하지 않음
3. **`/minos`**: 기능 테스트 + 회귀 테스트

**예시**: 결제 기능 추가, 알림 시스템 도입, OAuth 연동

---

### 소형: 버그 수정, 단일 기능

```
구현 → /minos
```

1. **구현**: 직접 코드 작성 (설계 단계 불필요)
2. **`/minos`**: 수정 확인 + 회귀 방지

**예시**: 로그인 버그, 폼 유효성 검증 추가, API 응답 포맷 변경

---

### QA만: 구현은 끝났고 테스트만 필요

```
/minos
```

1. **`/minos`**: 시나리오 자동 생성 → 테스트 → Healer

**예시**: 기존 코드 인수인계 후 품질 확인, 리팩토링 후 회귀 테스트

---

### 전자동: 한 줄 설명으로 전부 끝내기

```
/zeus "할일 관리 앱 만들어줘"
```

1. **`/zeus`**: 설명 파싱 → 설계(zephermine) → 구현(agent-team) → 감리(argos) → Docker → 테스트(minos) → 증거 보고의 **Phase 0~6**을 zero-interaction으로 실행

Hermes, Athena, Clio는 필요할 때 독립 호출하는 진입점이며 Zeus가 암묵적으로 실행하지 않습니다.

자동 응답 표로 처리할 수 있는 선택은 기록하고, 사용자만 아는 사실이나 필수 승인이 빠지면 해당 작업만 보류합니다. 재개 시 [선택한 계획의 섹션 목록·운영·QA·완료 기준](../skills/zeus/references/phase-transitions.md)을 원본과 대조합니다. 감리 후 수리로 무효가 된 증거는 [최종 보고 전](../skills/zeus/references/final-report-format.md)에 다시 확인합니다. 별도로 클리오를 실행하면 같은 계획과 검증 결과를 전달합니다.

[자동 재개](../skills/auto-continue-loop/references/engines.md)는 한 실행에서 한 엔진만 사용합니다. 각 CLI는 자기 상태만 다루고 Codex는 알림과 루프의 스레드 ID가 일치할 때만 재개합니다. Grok과 훅을 사용할 수 없는 환경은 현재 턴에서 직접 진행합니다.

Zeus는 원문에서 수량의 단위·변환 시점·환경별 실행 조건을 구분하는 반례를 정하고 같은 버전에서 실제 결과를 확인합니다. 재개한 실행에서도 성공을 보고하기 전에 `--pre-report`로 누락된 증거와 잘못된 QA 연결을 찾습니다. 해당 근거를 보완한 뒤 재검사합니다. 비대화식 호출에서는 종료 코드 0과 최종 보고서가 있어도 권한 취소나 독립 검사의 실패가 남을 수 있습니다. [보고 전 보완과 호출자 검사 절차](../skills/zeus/references/final-report-format.md#최종-상태와-호출자-확인)에 따라 실행 기록과 검증 대상 파일을 대조합니다.

[Argos 감리](../skills/argos/SKILL.md#결과-보고-및-자동-수정)와 [Minos 자동 수리](../skills/minos/SKILL.md#step-6-healer-loop)는 같은 입력의 수정 전후 결과와 기존 정상 입력의 동작을 함께 확인합니다. 제품 편집 전 같은 조건을 다루는 기존 검사와 새 검사를 명세에 대조합니다. 처음에 통과한 검사도 포함합니다. 테스트가 틀리면 먼저 바로잡고 변경 전 구현에서 관련 검사를 함께 실행해 수리 대상을 판단합니다. 허용 범위가 모호한 입력은 관측한 동작을 보존하고, 명확한 위반은 같은 파일에서도 계속 수리합니다.

두 스킬을 직접 지정할 때는 첫 검사 직후 각 `SKILL.md`를 직접 열고 적용한 조항을 결과에 남기도록 요청합니다. Zeus에서는 각 단계 진입 시 해당 정본을 읽습니다. 비대화식 호출에서 실제 읽기까지 검증하려면 [호출자 확인 절차](../skills/zeus/references/final-report-format.md#최종-상태와-호출자-확인)의 `--require-skill-reads`를 사용합니다.

**예시**: 빠른 프로토타입, 해커톤, "일단 돌아가는 것" 확인

---

## Phase 1: 설계 — `/zephermine`

**언제 쓰나**: 요구사항이 모호하거나, 여러 기능이 엮여 있을 때

```
/zephermine "온라인 서점 만들어줘"
```

### 사용되는 리소스

| 종류 | 이름 | 역할 |
|------|------|------|
| **스킬** | zephermine | 26단계 워크플로우 (리서치→인터뷰→스펙+시스템 역할 표→6전문가 검토→계획→DB/API/도면→섹션→운영·QA→역할명 정합성 검증) |
| **네이티브 역할** | `read-only-analysis` | 기존 코드·문서 분석만 수행하고 파일은 쓰지 않음 |
| **네이티브 역할** | `artifact-writer` | UX/Architecture/Red Team/Domain Research/Domain Process/Domain Technical의 고유 산출물 1개만 작성 |
| **Main/Lead** | 통합 소유자 | `team-review.md`, 도메인사전 병합, 공유 상태와 완료 판정을 단독 소유 |
| **MCP** | Tavily | 웹 리서치 (기술 트렌드, 경쟁사 분석) |
| **MCP** | Exa | 코드 스니펫 검색 (구현 패턴, API 사용법) |
| **외부 리뷰 프로세스** | Codex / Antigravity CLI | 설치되고 해당 provider 실행이 가능할 때만 독립 도메인 분석에 사용; 실패·부재 시 현재 런타임의 `artifact-writer`, 이어서 Main 순차 실행으로 폴백 |

의미 역할은 Claude `Explore`/`general-purpose`, Codex `explorer`/`worker`, Antigravity
`research`/Main 또는 명시적으로 정의한 쓰기 에이전트, Grok `explore`/`general-purpose`로 매핑합니다. provider 이름을
역할처럼 하드코딩하지 않으며, 외부 CLI 프로세스와 현재 런타임의 네이티브 위임을 구분합니다.

### 산출물

| 파일 | 내용 | 다음 Phase에서 소비 |
|------|------|-------------------|
| `spec.md` | 설계 스펙 (기능, 비기능, 제약사항) | 아키텍처 검토, 개발자 |
| `plan.md` | 구현 계획 (섹션 분할 근거) | agent-team |
| `domain-process-analysis.md` | 업무 흐름표 (역할/CRUD/입출력/예외) | 개발자 (API 설계 근거) |
| `domain-technical-analysis.md` | 기술 스택 매핑 (연동/규제/솔루션) | 아키텍처 검토, 개발자 |
| `qa-scenarios.md` | QA 테스트 시나리오 | minos |
| `db-schema.md` | DB 스키마 (ERD + DDL + 설계 근거) | 아키텍처 검토, 개발자, api-spec |
| `api-spec.md` | API 계약 (화면 데이터 요구 + 페이지네이션·에러 규약 + 엔드포인트) | 프론트/백엔드, minos |
| `checklist.md` | 완료 기준 계약 (섹션 AC를 ID로 모은 집계본, 구현 중 수정 금지) | 포세이돈·크로노스·아르고스·클리오 |
| `checklist-status.md` | 완료 기준 이행 장부 (구현 하네스가 증거와 함께 갱신) | 아르고스·클리오·제우스 |
| `sections/index.md` | 섹션 의존성 그래프 | agent-team (Wave 계획) |
| `sections/section-NN-*.md` | 완료 기준별 테스트 시나리오, 검증 방법과 영향 회귀, 구현·테스트 담당 파일 | 포세이돈·아르고스 |

### 건너뛸 때

- 요구사항이 명확하고 단순할 때
- 이미 상세 기획서가 있을 때
- 버그 수정이나 리팩토링일 때

---

## Phase 1.5: 아키텍처 — 네이티브 검토 + source-only 직접 로드

**언제 쓰나**: 기술 스택 선정, 확장성 설계, 큰 구조 결정이 필요할 때

```
이 스펙 기반으로 아키텍처 설계해줘
@spec.md
```

### 사용되는 리소스

| 종류 | 이름 | 역할 |
|------|------|------|
| **네이티브 기능** | 계획·검토 | 프로젝트 제약을 근거로 대안·트레이드오프·경계 검증 |
| **source-only 모듈** | documentation-and-adrs | 카탈로그에서 직접 읽어 선택된 결정을 ADR로 기록하고 변경 이력 관리 |
| **source-only 모듈** | mermaid-diagrams | 카탈로그에서 직접 읽어 아키텍처 다이어그램 시각화 |
| **source-only 모듈** | database-schema-designer | 카탈로그에서 직접 읽어 DB-First 스키마 설계, ERD, DDL 작성 |

### 산출물

- ADR (Architecture Decision Record)
- 기술 스택 평가 매트릭스
- 시스템 아키텍처 다이어그램
- `db-schema.md` (ERD + DDL + 설계 근거)

### 건너뛸 때

- 기존 프로젝트에 기능 추가 (아키텍처 이미 결정됨)
- 기술 스택이 이미 정해져 있을 때

---

## Phase 2: 구현 — `/agent-team`

### 시작 방식

| 기준 | 섹션 모드 | 자유 모드 |
|------|--------------|-----------|
| **입력** | 젭마인 `sections/index.md` | 사용자 지시 |
| **먼저 하는 일** | 산출물 검토와 의존성 분석 | 조사 → 제안 → 완료 기준·도면·영향도 확인 |
| **실행** | Wave 기반 | Wave 기반 |
| **적합** | 설계를 마친 기능 | 바로 구현할 요청 |

입력에 따라 모드를 고르므로 사용자는 `/agent-team`만 부르면 됩니다. 예전 다이달로스(`workpm`)는
자유 모드로 합쳤고, “다이달로스로 …”라고 불러도 포세이돈이 받습니다. Orchestrator MCP 서버와
`pmworker` 터미널 방식은 8.0.0에서 없앴습니다.

읽기 전용 탐색은 Claude `Explore` / Codex `explorer` / Antigravity `research` / Grok `explore`, 파일 변경과 명령 실행은 Claude `general-purpose` / Codex `worker` / Antigravity Main 또는 명시적으로 정의한 쓰기 에이전트 / Grok `general-purpose`로 매핑합니다.

정상 위임 경로에서 메인은 업무 분장·의존성 조율·사용자 소통·검증과 통합을 맡고, 구현·관련
테스트는 작업자가 수행합니다. 한 계약·판단에 묶인 작업은 함께 배정하고, 독립적으로 완료·검증할
작업만 병렬화합니다. 작업이 하나면 한 작업자에게 맡기며, 관련 후속 작업은 담당자를 유지합니다.
인원·파일 개수에 맞추기 위한 분할과 중첩 작업자 생성은 하지 않습니다. 현재 가용 슬롯과 기존
예산이 동시성의 상한이며, 메인 직접 구현은 위임 불가·실패 등 명시된 순차 폴백으로 한정합니다.

공유 파일을 읽을 수 있으면 작업자는 정확한 섹션 경로와 AC·소유권·필수 제약을 전달받습니다.
후속 작업을 배정하기 전에 소비할 계약만 확인하고, 의존성이 막힌 작업과 독립 작업을 구분합니다.
중단 후에는 기존 실행의 기준점·증거·사용한 재시도 예산을 이어갑니다.
정본: [검증·재개 프로토콜](../skills/agent-team/references/verification-protocol.md).

자유 모드는 범위가 명확하거나 방향이 이미 선택됐으면 단일 실행안으로 진행합니다. 의미 있는 설계
선택이 남았을 때만 대안을 비교하며, 이미 허용된 가역적 작업을 다시 승인받지 않습니다. 흐름·분기·
모듈 경계가 그대로인 국소 수정은 기존 계약과 테스트로 검증하고 새 제안서·도면·사전을 만들지 않습니다.
상세 기준은 [규모와 진행 판단](../skills/zephermine/references/direct-build-guide.md#규모와-진행-판단)입니다.

AI 기능은 젭마인의 [처리 경계와 평가 재현성](../skills/zephermine/references/tripwire-guide.md#처리-경계와-평가-재현성)을
plan·섹션 AC로 전달합니다. 구현 하네스가 같은 평가를 실행하고 아르고스가 증거를 재확인합니다.
미노스의 Healer는 승인된 요구사항·명세로 구현과 테스트 중 수정 대상을 정하며, 실제 응답만 보고
기대값을 바꾸지 않습니다. 신규 제품의 수요 검증 상태도 헤르메스에서 젭마인으로 그대로 전달합니다.

### 테스트를 작성하고 실행하는 시점

젭마인의 [기능별 검증 예시](../skills/zephermine/references/test-scenario-guide.md#기능별-검증)처럼
섹션의 `Implementation Strategy`에서 완료 기준(AC)과 검사를 연결합니다. 개발 중에는 그 섹션의
`Quality Gate`를 확인하고, 리더가 `checklist-status.md`에 결과를 남깁니다.

| 시점 | 확인할 내용 |
|---|---|
| 설계 | 잘못 구현해도 정상 예시는 통과할 수 있는가? 그 차이가 드러나는 입력과 기대 결과를 정합니다. |
| 구현 중 | 기존 검사로 빠지는 핵심 동작에 테스트를 추가합니다. 불확실한 부분과 결함 재현에 필요한 검사부터 실행합니다. |
| 새 분기·예외 발견 | 해당 구현을 계속하기 전에 [테스트 계획을 갱신](../skills/zephermine/references/test-scenario-guide.md#구현-중-테스트-계획-갱신)합니다. 기존 검사로 충분하면 근거만 연결합니다. |
| 기능 완료 | 해당 기능과 변경으로 영향받는 호출부의 검사를 실행합니다. 예를 들어 배송비 계산을 바꾸면 할인 적용 후 주문 합계도 확인합니다. |
| 최종 통합 | 포세이돈이 병합 결과의 빌드·타입 검사와 전체 테스트를 확인합니다. 같은 결과에 대한 유효한 실행 증거는 재사용합니다. |
| 감리·QA | 아르고스가 빠진 검증을 찾고 미노스가 요구사항에서 독립적으로 도출한 반례와 사용자 흐름을 확인합니다. |

예를 들어 재주문 화면도 배송비를 따로 계산한다는 사실을 발견하면, 같은 완료 기준에 재주문 시의
할인 후 금액과 예상 배송비를 추가합니다. [장부](../skills/zephermine/references/acceptance-checklist-guide.md#구현-중-추가된-검사)의
`재검증 대기:` 표시는 작업을 재개해도 유지되고, 해당 검사와 영향받은 회귀를 확인한 뒤 해제합니다.

대시보드·배지·목록처럼 [수치와 조회 범위](../skills/zephermine/references/test-scenario-guide.md#표시-수치와-조회-범위)가
있는 기능은 젭마인이 [API 명세](../skills/zephermine/references/api-spec-guide.md)에 집계 기준과 조회 한도를 정합니다.
이리스는 API 단독 작업에서, 포세이돈은 화면을 포함한 구현에서 해당 검사를 테스트 코드에 넣습니다.
예를 들어 결제 3건 중 2건을 보여 주는 화면에서 다음 페이지로 이동해도 전체 합계는 같아야 합니다.
응답이 2건이어도 서버가 전부 읽어 잘랐을 수 있어 저장소 쿼리도 확인합니다. 미노스는 조건을 바꿔
원본 데이터의 기대값과 응답·화면을 다시 대조합니다.

단순한 문구 변경은 화면 관찰로 확인할 수 있습니다. 필수 검사가 실행되지 않았으면 해당 AC에
`NOT RUN`과 이유를 남깁니다. 기능별 통과 건수와 전체 실행 건수에 같은 검사가 있으면 중복 합산하지 않습니다.

### 실행 중 실행 방식 조정

포세이돈은 실패 증거로 구현 결함·환경 문제·실행 방식 문제를 구분합니다. 구현 결함은
직접 수정하며, 문맥·작업 분할·도구 순서 변경이 필요할 때만 기존 재시도 예산 안에서 가설 하나를
비교합니다. 정본은 젭마인의 [실행 방식 비교](../skills/zephermine/references/execution-adjustment.md)이며,
네이티브 위임과 메인 순차 실행이 공유합니다.

기준점과 후보의 시작 코드·입력·환경·검증 기준을 맞추고 실제 산출물을 비교합니다. 조건이 다르면
과제 복구와 방식 개선을 분리해 `recovered + unverified`로 기록할 수 있습니다. 비교 결과는 기존
activity log에 남기며 완료 권한은 기존 통합 게이트에 있습니다. 므네모는 핸드오프에서 근거와
적용 조건을 정제하고, 영구적인 스킬 수정은 별도 평가 사례가 있는 개선 작업에서 검증합니다.

### `/agent-team` 사용 시 리소스

| 종류 | 이름 | 역할 |
|------|------|------|
| **스킬** | agent-team | Wave 계획, 태스크 분배, 검증 |
| **네이티브 작업자** | 프론트엔드 구현 | package/lockfile·tsconfig·기존 UI 구조·DESIGN.md·테스트 계약 |
| **네이티브 작업자** | Java/Spring 구현 | build manifest·BOM·기존 계층·설정·테스트 계약 |
| **네이티브 작업자** | DB 구현 | 실제 DB 버전·schema·migration 도구·실행 계획·테스트 계약 |
| **스킬** | naming-analyzer | 이름 검토가 필요할 때 명시 호출 |
| **MCP (선택)** | Context7 | 공식 문서 직접 조회를 보조하는 라이브러리 문서 검색 |
| **MCP** | Playwright | E2E 테스트 실행 |

파일 패턴에 따라 네이티브 작업자에게 프로젝트 계약이 자동 매칭됩니다:
- `*.tsx`, `components/**` → package/lockfile·tsconfig·기존 컴포넌트·DESIGN.md·테스트
- `api/**`, `controllers/**` → build manifest·기존 서비스 경계·API 계약·통합 테스트
- `migrations/**`, `*.sql` → 실제 DB 종류·schema·migration 설정·실행 계획
- `*.py` → 네이티브 범용 teammate + 프로젝트 `pyproject.toml`·테스트
- 매칭 안 됨 → 별도 가이드 없는 네이티브 범용 teammate

---

## Phase 3: 검증 — `/minos`

**언제 쓰나**: 구현이 끝나고 테스트를 자동화하고 싶을 때

```
/minos                           # 자동 감지
/minos @docs/plan/cart/qa-scenarios.md   # 선택한 계획의 QA 문서 지정
/minos --api-only                # API 테스트만
/minos --fix-test-only           # 구현 코드 수정 금지
/minos --ci-audit                # CI 이력·시간·실패 감사, 분석·보고 전용
/minos --ci-audit --limit 150    # 최대 150개 workflow run 분석
```

### 사용되는 리소스

설계에서 구현을 거쳐 QA를 이어가면 선택한 계획의 원래 QA ID와 관련 AC를 유지합니다.
[완료 기준 장부](../skills/zephermine/references/acceptance-checklist-guide.md)는 구현 리더가 관리합니다.
[Minos](../skills/minos/SKILL.md)는 같은 조건의 실행 증거를 확인하고 변경·누락·실패 사례를 검사합니다.
인계 시 계획 경로, 장부와 QA 결과, 미해결 ID와 다음 검사를 연결합니다.

CI 감사 요청은 QA 7단계에 들어가기 전에 [CI 감사 모드](../skills/minos/references/ci-audit.md)로
분기합니다. 기본 표본은 기본 브랜치의 최근 최대 30개 run이며 대상·기간·실행 수 지정이 우선합니다.
미노스가 관측 가능한 대기·준비·작업 시간과 실패를 분석해 보고하고, 개선이 요청되면 포세이돈이
구현합니다. 변경 전후 측정은 미노스, 필수 검사·계약 보존 감리는 아르고스가 맡습니다.
감사만으로 서버·브라우저·Healer나 원격 재실행을 시작하지 않으며, 감사 상태를 QA PASS로 합산하지 않습니다.

| 종류 | 이름 | 역할 |
|------|------|------|
| **스킬** | minos | 7단계 워크플로우 (수집→생성→서버 준비→실행→탐색 QA→Healer→보고) |
| **내장 계약** | Minos Step 1 | 시나리오가 없을 때 프로젝트 근거로 현장 생성 |
| **네이티브 작업자** | 프로젝트 테스트 계약 | 실제 test runner 설정·인접 테스트·빌드 명령 기반 구현·검증 |
| **source-only 모듈** | code-reviewer | 자연어 리뷰 요청 시 카탈로그에서 직접 읽는 코드 품질 정책 |
| **MCP** | Playwright | 브라우저 자동화, E2E 테스트 실행 |

### 입력 소스 (우선순위)

1. `$ARGUMENTS`로 전달된 파일
2. `qa-scenarios.md` (젭마인 산출물)
3. `docs/qa/*.md` (기존 QA 문서)
4. 없으면 프로젝트 분석해서 현장 생성

### 7단계

```
시나리오 수집 → 하네스 선택·검사 작성 → 서버 준비 → 실행 → UI가 있으면 탐색 QA → Healer → 보고
```

API 전용 검사는 기존 통합 테스트 하네스를 사용할 수 있습니다. Zeus에서 넘긴 서버는
[실행 ID·소유자·대상 버전·실제 접속 주소](../skills/minos/references/server-setup.md)를 확인하고 재사용합니다.
[로컬 QA용 Compose](../skills/zeus/references/docker-setup.md)는 실행별로 프로젝트를 구분하고
루프백에 동적 포트나 빈 포트를 지정합니다. 포트가 겹쳐도 점유자를 유지합니다. 종료 시 각 단계가 직접 시작한
자원만 식별자를 대조해 정리합니다.

미노스의 Healer와 아르고스의 자동 수정 단계는 실제 실패를 처리할 때만
[systematic-debugging](../skills/systematic-debugging/SKILL.md#harness-integration)을 source-only로
직접 읽습니다. 원래 실패·기대 계약·원인 가설·수정·재검증을 기존 이력에 연결하며 별도 루프를 만들지 않습니다.
검사만 요청한 경우는 무수정, 미노스 `--fix-test-only`는 구현 수정 금지입니다.
미노스는 테스트가 통과해도 미해결 탐색 이슈를 처리하고, 차단·소진을 테스트 제외나 통과로 바꾸지 않습니다.
아르고스 전체 감리는 1차 검사와 허용된 수리 뒤 핵심 흐름·경계 사례를 별도로 재점검합니다.
재점검에서 새 결함이 나오면 기존 수리 상한 안에서 수정하고 재검사하며, 회차별 근거와 미실행을
최종 보고합니다. 선택 Phase와 읽기 전용 범위는 유지합니다.

### 판정

| Grade | 조건 | 의미 |
|-------|------|------|
| **PASS** | 전체 통과 | 실행한 QA 범위 통과 |
| **CONDITIONAL** | P0/P1 통과, P2/P3 미해결·경고만 | 남은 범위를 명시하고 조건부 진행 |
| **FAIL** | P0/P1 실패 또는 필수 검증 미완료 | 구현 결함과 NOT RUN을 구분해 보고 |

---

## Phase 4: 배포 — 자연어 요청

**언제 쓰나**: QA 통과 후 Docker 기반 배포 환경을 만들 때

```
Docker 배포 환경 만들어줘
```

`docker-deploy`는 기본 활성 slash 진입점이 아닙니다. 위 자연어 요청으로 카탈로그 원본을 직접 읽거나, `--include-source-only-skills`로 활성화한 환경에서만 해당 slash 호출을 사용합니다.

### 사용되는 리소스

| 종류 | 이름 | 역할 |
|------|------|------|
| **source-only 모듈** | docker-deploy | 카탈로그에서 직접 읽어 Dockerfile, docker-compose, install 스크립트 생성 |

### 산출물

| 파일 | 내용 |
|------|------|
| `Dockerfile` | 백엔드/프론트엔드 빌드 이미지 |
| `docker-compose.yml` | 서비스 구성 (앱 + DB + nginx) |
| `install.bat` / `install.sh` | 원클릭 설치 스크립트 |
| `.env.example` | 환경 변수 템플릿 |
| `nginx.conf` | 리버스 프록시 설정 (필요 시) |

### 자동 감지

프로젝트 구조를 분석해서 적절한 Docker 설정을 생성합니다:
- `package.json` → Node.js/React 감지
- `pom.xml` / `build.gradle` → Spring Boot 감지
- `requirements.txt` / `pyproject.toml` → Python/FastAPI 감지
- DB 컨테이너 자동 포함 (MySQL, PostgreSQL, MongoDB)

### 건너뛸 때

- 이미 Docker 설정이 있을 때
- 서버리스 배포 (Vercel, Netlify 등)
- 라이브러리/CLI 도구 (배포 환경 불필요)

---

## 보조 도구

메인 파이프라인 외에 끼워 쓸 수 있는 도구들입니다. 세 종류로 나뉩니다.

### 필요할 때 명시적 적용

기본 구현 컨텍스트에는 넣지 않고, 특정 검증이나 참고가 필요할 때 자연어로 요청합니다. 아래 모듈은 모두 source-only이며 카탈로그에서 직접 읽습니다:

| 스킬 | 역할 | 적용 범위 |
|------|------|----------|
| `fullstack-coding-standards` | 4계층 아키텍처, 코딩 규칙 12개 | 사용자가 명시 요청할 때 |
| `code-reviewer` | 기능/책임 단위 분리, DRY, 보안 체크 | 코드 리뷰나 보안 감사를 요청할 때 |
| `vercel-react-best-practices` | Vercel React 규칙 | React 규칙 검토를 요청할 때 |
| `naming-analyzer` | 네이밍 분석·대안 제안 | 네이밍 검토를 요청할 때 |

### 문서화 도구

설계~구현 사이에 끼워 넣어 산출물을 만드는 도구:

| 자연어 요청 | 처리 방식 | 용도 | 끼워 넣는 시점 |
|------|------|------|--------------|
| `PRD 작성해줘` | 네이티브 작성 또는 목적별 source-only 모듈 직접 로드 | PRD (요구사항 정의서) 작성 | 설계 전 또는 설계 중 |
| `API 문서 작성해줘` | 네이티브 작성 또는 source-only `api-handoff` 직접 로드 | API 엔드포인트 문서 생성 | 구현 후 |
| `ERD/시퀀스 다이어그램 만들어줘` | source-only `mermaid-diagrams` 직접 로드 | ERD, 시퀀스, 아키텍처 다이어그램 | 설계 중 또는 구현 후 |
| `DB 스키마 설계해줘` | source-only `database-schema-designer` 직접 로드 | DB 스키마 설계 + ERD (DB-First) | 설계 중 (아키텍처 검토 후) |
| `ADR 작성해줘` | source-only `documentation-and-adrs` 직접 로드 | 결정과 변경 이력 기록 | 설계 결정 후 |
| `기존 문서 업데이트해줘` | 네이티브 문서 작업 | 기존 문서 파일 업데이트 | 구현 후 |

### 리뷰 & 유틸리티

| 자연어 요청 | 처리 방식 | 용도 | 끼워 넣는 시점 |
|------|------|------|--------------|
| `코드 리뷰해줘` | CLI 네이티브 리뷰 + 필요 시 source-only `code-reviewer` 직접 로드 | 코드 리뷰 (품질/보안/성능) | 구현 후, QA 전 |
| `세션 재개 기능 비정합성 점검해줘` | `/consistency-audit 세션 재개` | 기존 진입점의 결과 불일치·규칙 중복과 코드 위치. 대화에서 기능이 정해졌다면 `비정합성점검 해줘`로 호출 | 기존 기능 점검 시, 변경분 없이 실행 |
| `주문 조회 MCP 붙여줘`, `API 점검해줘` | `/iris` | REST API·MCP 명세 작성(새로·코드에서 거꾸로) → 구현 → 명세 대조·실제 호출 점검. MCP는 도구별 정의가 기본이고 큰 API에서만 Code Mode 검토 | 기존 프로그램에 API·MCP만 추가하거나 점검할 때 (제품 전체 설계는 `/zephermine`) |
| `부품 지도 전체 정리해줘` | `/atlas` | TermSnap 부품 지도 작성·보강. [Mnemo 인계에서 확인한 파일](../skills/mnemo/references/component-map.md#아틀라스와-확인-기록-공유)을 재사용하고 미확인·변경 파일을 배정 | 프로젝트에 `codemap/`이 있을 때 초기 작성, 구조 변경, 인계 누락 점검 |
| `보안 점검만 해줘` | `/aegis` (아이기스) | 기존 방어 근거와 미확인 항목, 우선 조치 | 전체·항목별·운영 점검 시 |
| `보안 감사해줘` | source-only `code-reviewer` 보안 감사 계약 직접 로드 | 시크릿·공급망·CI/CD·코드·STRIDE 감사 | 구현 후, 배포 전 |
| `dead code 정리해줘` | `/hestia` | 코드 정리, dead code 탐지 | 구현 후, 리뷰 전 |
| `레거시 폐기 계획 세워줘` | source-only `deprecation-and-migration` 직접 로드 | 레거시 폐기/마이그레이션 계획 | 구현 후, 리뷰 전 |
| `이 코드 설명해줘` | 네이티브 설명 + 필요 시 `/explain` | 코드 설명 | 아무 때나 |
| `커밋해줘` | 네이티브 Git 흐름 + 필요 시 source-only `commit-work` 직접 로드 | Git 커밋 | 각 Phase 완료 시 |
| `핸드오프 준비해줘` | Mnemo 세션 규칙 | 세션 요약 + MEMORY.md 업데이트 | 세션 종료 시 |

리뷰는 미커밋 변경·명시한 브랜치·커밋·현재 작업 중 선택한 범위를 끝까지 유지합니다.
index와 작업 트리의 변경, 새 파일도 해당 범위에 포함합니다.
정본: [리뷰 범위](../skills/code-reviewer/references/review-scope.md).

### 보조 도구를 끼워 넣은 풀 파이프라인

```
/zephermine
  ├─ "PRD 작성해줘" (요구사항 정리가 필요하면)
  ├─ "ERD 만들어줘" (source-only 직접 로드)
  └─ "DB 스키마 설계해줘" (source-only 직접 로드)
     ↓
 "아키텍처를 검토하고 ADR로 기록해줘"
     ↓
 /agent-team
  └─ (파일 패턴별 프로젝트 계약을 현재 CLI의 네이티브 작업자에 배정)
     ↓
 "코드 리뷰와 보안 감사해줘"
     ↓
 /minos
     ↓
 "Docker 배포 환경 만들어줘"
     ↓
 "API 문서 작성하고 기존 문서 업데이트해줘"
     ↓
 "커밋해줘" → "핸드오프 준비해줘"
```

---

## 실전 예시

### 예시 1: 온라인 서점 신규 개발 (풀 코스)

```bash
# 1. 설계
/zephermine "온라인 서점 만들어줘"
# → 인터뷰 20분 → 스펙 + QA + API 명세 + 12개 섹션
# 사용: zephermine 내장 인터뷰, 네이티브 탐색, Tavily, Exa

# 2. 아키텍처
# "아키텍처를 검토하고 ADR로 기록해줘"라고 요청해 @spec.md의 제약과 후보 비교
# → Next.js + Spring Boot + PostgreSQL 결정 근거 보존
# 사용: 네이티브 검토 + source-only documentation-and-adrs, mermaid-diagrams, database-schema-designer 직접 로드

# 3. 구현
/agent-team
# → sections/ 자동 파싱 → Wave 3개 → teammate 10명 병렬
# 사용: 네이티브 구현 작업자, 프로젝트 설정·인접 코드·테스트, 필요 시 Context7

# 4. 검증
/minos
# → qa-scenarios.md 45개 시나리오 → Playwright 실행
# → Healer 2회 수정 → PASS (43/45 즉시 통과, 2개 수정 후 통과)
# 사용: Minos 내장 판정 계약, 프로젝트 테스트 설정, Playwright MCP

# 5. 배포
Docker 배포 환경 만들어줘
# → Dockerfile (Next.js + Spring Boot) + docker-compose (+ PostgreSQL)
# → install.bat/sh 원클릭 설치 스크립트
```

### 예시 2: 기존 앱에 결제 기능 추가

```bash
# 1. 설계 (간소화)
/zephermine "Stripe 결제 기능 추가"
# → 인터뷰 10분 → 스펙 + 3개 섹션

# 2. 구현 (섹션 적으니 수동)
# 직접 코딩 또는 /agent-team
# 프로젝트 build manifest와 기존 경계를 읽는 네이티브 구현

# 3. 검증
/minos --api-only
# → 결제 API 12개 시나리오 → 실행 → PASS
```

### 예시 3: 로그인 버그 수정

```bash
# 설계 건너뜀, 바로 수정
# 버그 수정 후:

/minos
# → 인증 관련 시나리오 자동 생성 → 실행 → PASS

커밋해줘
# → 변경사항 분석 → 커밋
```

---

## 관련 문서

설계 단계에서는 AI가 기존 코드·문서와 도메인 조사 결과를 먼저 검토하고, 근거·권장안·제약을
제시한다. 젭마인의 질문 예산과 기존 답변은 단계·재개 사이에 이어지며, 포세이돈의 자유 모드도
제안 절차에서 같은 원칙을 따른다. 사용자가 모르는 내부 사실은 가정으로 확정하지 않고,
그 사실에 의존하지 않는 승인된 작업은 계속한다.

제우스는 Minos의 최종 등급·탐색 QA·미실행 범위와 기존 수리 예산을 함께 집계한다.
크로노스의 `Complete`는 증명된 완료, `Blocked`는 주차로 인한 미완 종료,
`Exhausted`는 상한 소진이다. 자세한 변경과 검증 범위는
[조사·권장안 우선 보완 기록](research/2026-10-28-olympus-proposal-first-improvements.md)에 남긴다.

| 문서 | 내용 |
|------|------|
| [quickstart.md](quickstart.md) | 설치 및 빠른 시작 |
| [schema-design-workflow.md](schema-design-workflow.md) | 스키마 설계 워크플로우 상세 |
| [AGENTS.md](../AGENTS.md) | 에이전트/스킬 전체 목록 + Recommended Workflows |
| [QUICK-REFERENCE.md](../QUICK-REFERENCE.md) | 외부 리소스 포함 전체 참조 |
| [skills/zeus/](../skills/zeus/) | 제우스 Phase 0~6 전자동 파이프라인 (파싱→설계→구현→감리→Docker→테스트→증거 보고) |
| [skills/zephermine/](../skills/zephermine/) | 젭마인 설계 스킬 |
| [skills/agent-team/](../skills/agent-team/) | 5-CLI 네이티브 역할 기반 병렬 실행 |
| [skills/minos/](../skills/minos/) | QA 자동 테스트 + Healer |
| [skills/docker-deploy/](../skills/docker-deploy/) | Docker 배포 환경 생성 |


## GS 인증 사전점검 (선택 실행)

`GS 인증 1등급 사전점검해줘` 또는 `GS 인증 2등급 검사해줘`라고 요청한다.
[gs-certification](../skills/gs-certification/SKILL.md)은 source-only이며 기본 slash 등록을 추가하지 않는다.
일반 개발·리뷰에서는 실행하지 않는다. 등급을 생략하면 먼저 확인한다.

선택 등급·기관 기준 확정 → 제품/문서/시험 추적표 → 필요한 리뷰·API/QA 시험 → 결함·회귀 → 준비도 보고.
1등급 품질평가와 2등급 품질/업무적합성을 별도 프로필·결과로 관리한다. 기본은 점검과 보고이며,
`--check-only`는 응답만, `--fix`는 승인된 범위의 보완과 회귀까지 수행한다.
기준이나 실제 실행 근거가 없으면 INCOMPLETE로 남기고 인증 합격을 주장하지 않는다.
산출물은 제품 프로젝트 `docs/gs-certification/grade-{1|2}/{run-id}/`에 저장한다.

GS 실제 실행은 [E1~E6 프로토콜](../skills/gs-certification/references/execution-protocol.md)을 따른다.
검토한 프로젝트 assertion을 plan.json에 연결하고 Python 실행기로 execution.json을 수집한다.
자동 EVIDENCE_COMPLETE 뒤에도 Clio 문서 검토·Argos 기준/증거 감리가 필요하다.
재현 가능한 실행기 검증: `python skills/gs-certification/tests/test-evaluation.py`.
이 샘플 검증은 실제 HTTP의 입력/인가/저장 효과와 집계 게이트 검증이며 전체 GS 품질 영역의 인증 시험이 아니다.

## Mnemo 프로젝트 스킬 개선

Mnemo의 핸드오프는 이번 세션의 교훈에서 프로젝트 스킬 개선 후보를 판별한다.
전용 내부 모듈은 `project-skill-improvement`이며 별도 slash 등록은 하지 않는다.
공용 `skill-evolve`는 Aphrodite 등의 기존 호출을 위해 유지한다.

공용 [autoresearch](../skills/autoresearch/SKILL.md)의 scan은 조사 후보를 정한다. 실제 실패나
측정된 비용 문제가 없으면 규칙을 더하지 않는다. 최종 채택은 별도 평가·필수 회귀에 근거하며,
평가 피드백을 보고 수정했다면 새로운 평가셋이 필요하다.

승인된 개선 작업은 Mnemo 전용 `project-skill-evaluation`으로 기준점·별도 평가·회귀·비용을 비교하고,
채택·기각·보류 결과를 프로젝트 기억에 연결한다. 현재 CLI의 LLM을 사용하며 Jev API는 필요 없다.
스킬이 설치된 전역 경로와 개선할 프로젝트 로컬 스킬의 경로를 구분한다.

Mnemo 및 세 어댑터의 단독 설치와 공통 동기화는 공용 `memory-distill`, `skill-evolve`, `autoresearch`를
찾거나 복사하지 않고 전용 정제·개선·검증 절차를 포함한다. 계약 정본은 [자기개선 진입점](../skills/mnemo/references/self-improvement.md)이다.
프로젝트 지침 관리 블록 자동 초기화와 닥터의 개선 후보 진단은 아직 후속 작업이다.
