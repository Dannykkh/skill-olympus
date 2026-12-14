---
name: zeus
description: >
  Zero-interaction full pipeline skill. 사용자가 /zeus 또는 제우스로 제품·기능의 전자동 진행을 명시하면
  설계(zephermine) → 구현(agent-team) → 감리(argos) → Docker 구성 → 테스트(minos) 전체를 자동 완료.
  인터랙티브 질문 도구 절대 호출 금지. /zeus로 실행. 제우스.
---

# Zeus (제우스) — Zero-Interaction Full Pipeline

> "이런 프로그램 만들어줘" 한 줄이면 설계부터 구현, 테스트까지 전부 자동으로.

**시작·재개 시 먼저 확인할 완료 조건**

- Phase 6에서 성공을 보고하기 **전**, 재개한 실행도 [보고 준비 검사](#phase-6-final-report)를 실행한다. 빠진 ID와 잘못된 연결은 원래 근거를 확인해 보완하고, 바꾼 뒤 같은 검사를 다시 실행한다.
- 원문에서 제한이 걸리는 대상과 적용 시점을 찾는다. 모호한 수량은 집합 크기와 원소 크기를 서로 반대로 바꾼 두 입력으로 구분한다. 변환 전 제한은 변환 후 정상처럼 보이는 반례를 포함한다.
- 실행 환경별 제약은 실제 진입점마다 검증한다. 구현이 사용하는 환경 변수·실행 인자로 다른 환경의 경로를 선택해도 되는지 원문에서 확인한다. 외부 노출이 금지되면 격리한 상태에서 실제 수신 주소를 관찰한다. 포트 매핑과 기본 설정만으로 직접 실행의 제한을 증명할 수 없다.
- 위 반례는 해당할 때 기존 AC·QA ID에 연결한다. 기대값은 구현과 독립적으로 원문에서 정하고 현재 버전의 입력·관찰값·실행 근거를 남긴다. 자체 테스트가 모두 통과했어도 반례 실패는 수리 후 재검증하고 필수 미확인은 SUCCESS를 막는다.

---

## Pipeline Overview

```
/zeus "쇼핑몰 만들어줘. React+Spring Boot"
    │
    ▼
Phase 0: Description Parsing ─── 산업군, 기술스택, 기능 추출
    │
    ▼
Phase 1: Planning (zephermine) ─ 합성 인터뷰 → 26단계 설계 자동 완료
    │
    ▼
Phase 2: Implementation ─ 포세이돈 병렬 구현 또는 workpm 순차 구현
    │
    ▼
Phase 3: Verification (argos) ─ 설계 대비 준공검사
    │
    ▼
Phase 4: Docker Setup (docker-deploy) ─ Docker 환경 구성 + 포트 충돌 해결
    │
    ▼
Phase 5: Testing (minos) ─ 범위에 맞는 QA + Healer 루프
    │
    ▼
Phase 6: Final Report ─────────── docs/zeus/zeus-report.md 생성
```

---

## CRITICAL RULES

0. **메타 요청 구분** — 사용자가 Zeus 자체를 점검/수정/설명하라고 한 경우에는 제품 파이프라인을 시작하지 말고 이 SKILL.md와 관련 런타임만 점검한다. 제품/기능을 "제우스로 진행"하라는 요청일 때만 Phase 0~6을 실행한다.
1. **NEVER call interactive question tools** — 자동선택 가능한 결정만 `Recommended` 또는 자동 응답 테이블로 처리한다. 사용자만 아는 사실과 필수 승인이 없으면 의존 작업을 보류한다.
2. **실행 가능한 작업을 계속한다** — 실패·차단 사유를 기록하고 독립 작업을 진행한다.
3. **전환 조건 충족 시 다음 Phase 시작** — 각 단계의 입력과 증거를 대조한 뒤 별도 진행 확인 없이 이어간다.
4. **[ZEUS-AUTO] 태그 + 결정 장부(Decision Ledger)** — 위임받은 선택은 사후 검토할 수 있도록 기록한다.
   자동 결정에는 태그와 분류를 표시:
   - `[ZEUS-AUTO:mechanical]` — 정답이 하나인 결정 (기본값 선택, 폴백 등). 기록만.
   - `[ZEUS-AUTO:taste]` — 합리적인 사람이 다르게 판단할 수 있는 결정 (디자인 톤, 기능 우선순위 등).
     **결정 장부 형식으로 기록**: 결정 + 근거 + 기각한 대안 + **되돌리는 법**.
     Phase 6 리포트의 Decision Ledger 섹션에 모아서 표시 — 사용자가 사후 결재(검토 후 뒤집기)할 수 있게 유지.
     가능하면 되돌리기 쉬운(reversible) 기본값을 우선 선택한다.
   - 예: `[ZEUS-AUTO:taste] 인증 JWT 선택 | 근거: SPA 표준, 무상태 확장 | 대안: 세션(서버 상태 필요) | 되돌리기: auth 모듈 교체, API 계약 변경 없음`
5. **재개 지원** — 대상 프로젝트 루트의 `docs/zeus/zeus-state.json`을 먼저 확인하고 중단 지점부터 재개. 재개를 새 실행으로 처리해 산출물이나 예산을 초기화하지 않는다.
6. **모든 Phase 강제 실행** — 현재 실행에서 Phase 0~6 모두 최소 1회 실행 시도 필수. 재개할 때는 같은 실행의 유효한 증거로 확인한 단계는 반복하지 않는다. 물리적 불가이면 가능한 폴백을 실행하며, 상태 충돌·필수 전제 부재·예산 소진으로 실행할 수 없는 범위는 [비성공 종결 보고](references/final-report-format.md#phase-6-진입-조건-필수-체크)에 실제 사유를 남긴다.
7. **완료 전 최종 응답 금지** — Phase 0~5 실행 증거가 없으면 "다음 구현 순서"를 사용자에게 넘기지 않는다. 실행 가능한 다음 작업은 즉시 수행한다. 더 진행할 수 없으면 비성공 종결 보고와 재개 조건을 남기며, 충돌하거나 읽을 수 없는 기존 상태는 덮어쓰지 않는다.
8. **스코프 게이트 (pass/reduce/hold)** — zero-interaction에는 스코프 확장을 승인해줄 사용자가 없으므로, `plan.md`/`sections/` 확정 이후 계획에 없던 태스크·기능·신규 의존성을 추가하기 전에 자문 3개를 통과시킨다:
   - 사용자의 한 줄 목표에 직접 기여하는가? / 지금 필요하게 만든 관찰된 근거(실패한 테스트, 감리 지적, 명시 요청)가 있는가? / 기존 산출물 재사용이나 더 작은 변경으로 같은 결과가 나오는가?
   - 판정은 셋 중 하나로 결정 장부에 기록: `pass`(최소 범위로 진행) / `reduce`(축소 후 진행) / `hold`(실행 보류 — Phase 6 리포트 Decision Ledger에 Deferred로 표시, 사용자가 사후 승격)
   - **과적용 금지**: 계획된 섹션 구현·버그 수정·Phase 폴백 실행은 게이트 대상이 아니다 (폴백은 스코프 축소이지 확장이 아님). 게이트가 규칙 6(모든 Phase 강제 실행)을 약화시키지 않는다.
   - 예: `[ZEUS-AUTO:taste] 스코프 게이트 hold: 관리자 통계 차트 | 근거: 한 줄 요구·섹션에 없음, 감리 지적 아님 | 되돌리기: Deferred에서 승격 후 재실행`

## Source-only internal module resolution (mandatory)

`docker-deploy`와 조건부 `orchestrator`는 Zeus가 내부에서 읽는 source-only 모듈입니다.
등록된 스킬이나 slash command로 호출하지 않습니다.

각 모듈을 다음 순서로 해석하고 처음 확인된 exact `SKILL.md` 파일 하나를 읽습니다.

1. 현재 프로젝트의 `skills/{name}/SKILL.md`가 실제로 있으면 그 exact 파일.
2. 없으면 현재 런타임 active root의 exact 파일: Claude/Grok은
   `~/.claude/skills/{name}/SKILL.md`, Codex는 `~/.codex/skills/{name}/SKILL.md`, Antigravity는
   `~/.gemini/antigravity-cli/skills/{name}/SKILL.md` (명시 opt-in 설치 지원).
3. 둘 다 없으면 현재 런타임 전역 카탈로그(Claude/Grok
   `~/.claude/SKILLS-CATALOG.md`, Codex `~/.codex/SKILLS-CATALOG.md`, Antigravity
   `~/.gemini/antigravity-cli/skills/.olympus/SKILLS-CATALOG.md`)에서 모듈명과 정확히 일치하는 행을 찾습니다. 행이 정확히
   하나일 때만 `읽을 경로`의 절대 `SKILL.md`를 그대로 읽고, 누락·중복 행은 fail-closed입니다.
   기본 경로가 보통 `.olympus/source-skills` 아래여도 직접 조합하거나 추측하지 않습니다.
4. `module_root`는 그 `SKILL.md`의 부모입니다. 모듈의 `references/`, `scripts/`,
   `commands/`는 모두 이 루트를 기준으로 해석합니다.
5. Phase 4에 도달했을 때만 `docker_deploy_root`를 만듭니다. Phase 2에서 workpm 경로를
   선택하면 `orchestrator_root`를 만들고 필수 공통 계약 `${orchestrator_root}/commands/workpm.md`를 읽습니다.
   hard lock·외부 ledger·크로스-CLI 혼합이 필요해 MCP 분기를 선택한 경우에만
   `${orchestrator_root}/commands/workpm-mcp.md`를 추가로 읽습니다. 선택하지 않은 계약은 로드하지 않습니다.

이 exact 파일 읽기는 내부 모듈 로드입니다. 런타임 Skill 목록/레지스트리를 가용성 근거로
호출하거나 모듈 이름을 slash command로 실행하지 않습니다.

Phase 4의 `docker-deploy` 계약은 필수입니다. 카탈로그 행이나 `읽을 경로`, 필요한 reference를
읽지 못하면 `docs/zeus/zeus-log.md`에 `BLOCKED: docker-deploy source module unavailable`을
기록하고 dev-server 폴백을 실행합니다. 이 경우 Phase 4 증거는 `weak`이며 전체 결과를
SUCCESS로 표시하지 않습니다. MCP 분기가 선택됐지만 `orchestrator`를 읽지 못하면 동시 편집을
직렬화할 수 있는 경우에만 메인 순차 경로로 축소하고 `MCP: NOT RUN`을 기록합니다. hard lock
자체가 필수이면 Phase 2를 `BLOCKED`로 남깁니다. 어느 경우도 모듈 미발견을 PASS로 기록하지 않습니다.
workpm 경로의 공통 `commands/workpm.md` 자체를 읽지 못하면 `BLOCKED: workpm source contract unavailable`이며, 메인 순차 폴백으로 필수 계약 누락을 우회하지 않습니다.

### CLI Auto-Continue Contract

Zeus는 `zephermine → agent-team/workpm → argos → docker-deploy → minos → report`를 하나의 긴 작업으로 밀어붙이는 스킬입니다. 모델 지시만으로는 중간 보고 후 멈출 수 있으므로, 제품 파이프라인 요청으로 Zeus를 실행할 때는 Phase 0 전에 Chronos 자동 재개 가드를 부트스트랩합니다.

**네이티브 /goal과의 관계:** Claude/Codex/Antigravity에는 네이티브 `/goal`이 있고, 크로노스는 이를 1순위 지속성 엔진으로 씁니다. 그러나 `/goal`은 사용자 입력으로만 켜지므로(스킬이 자동 호출 불가), zero-interaction이 원칙인 Zeus는 **사용자 입력이 필요 없는 훅 자동 재개를 기본 엔진으로 유지**합니다. 단:
- 사용자가 `/zeus` 실행 전에 `/goal`을 이미 설정했다고 밝힌 경우 → goal이 지속성을 담당하므로 **setup-loop 부트스트랩을 생략**합니다 (goal + 훅 이중 Stop 게이트 방지 — 크로노스 `--goal-mode`와 동일한 충돌 방지 원칙)
- 파이프라인을 멈추고 `/goal` 설정을 요청하지 않습니다 (zero-interaction 위반)

CLI별 재개 방식:
- Claude Code: `.claude/loop-state.md` + Claude stop lifecycle hook
- Codex: `.codex/loop-state.md` + notify `save-turn -> continue-loop -> codex exec resume <thread-id>` (상태 소유 UUID와 알림의 스레드가 일치할 때만)
- Antigravity: `.chronos/loop-state.md` + Stop 훅
- Grok은 setup-loop를 호출하지 않고 현재 턴에서 직접 진행한다. 지원 CLI에서도 해당 훅을 쓸 수 없거나 세션 확인·초기화에 실패하면 같은 방식으로 진행하고 자동 재개를 보장하지 않는다.

**부트스트랩 조건:**
- 사용자 요청이 Zeus 자체 점검/문서 수정이 아니라 제품/기능 구현 파이프라인일 것
- `auto-continue-loop/scripts/setup-loop.ps1` 또는 `.sh`를 찾을 수 있을 것. 현재 프로젝트의 `skills/auto-continue-loop/`를 먼저 쓰고, 없으면 현재 CLI의 글로벌 스킬 경로를 사용한다.
- 이미 현재 CLI의 상태 파일(Claude: `.claude/loop-state.md`, Codex: `.codex/loop-state.md`, Antigravity: `.chronos/loop-state.md`)이 활성 상태면 새로 만들지 말고 기존 루프를 존중할 것. 다른 CLI의 오래된 상태 파일은 현재 CLI의 Zeus 부트스트랩을 막지 않는다.
- 기존 로그와 부트스트랩 실행 결과로 새로 시작한 가드와 재사용한 엔진을 구분한다. 현재 실행의 `zeus-log.md`에 엔진·CLI·세션/실행 식별자·시작 시각·setup 결과를 기록하고 재개 시 이어받는다. 상태 충돌 확인은 부트스트랩보다 먼저 하며, 충돌이면 새 가드를 만들지 않는다. 소유 근거 없이 기존 루프를 Zeus 소유로 간주하지 않는다.

프로젝트 루트에서 아래 `{runtime}`을 현재 CLI의 `claude`, `codex`, `antigravity` 중 하나로 바꾸고, 스크립트 경로는 위에서 찾은 실경로로 바꾼다. 하위 스킬에서 지속성 엔진을 추가로 시작하지 않는다.

**Windows PowerShell:**
```powershell
pwsh -NoLogo -NoProfile -ExecutionPolicy Bypass -File skills/auto-continue-loop/scripts/setup-loop.ps1 `
  --runtime {runtime} --max-iterations 20 `
  --completion-promise "Zeus Phase 0-6 complete" `
  "Zeus pipeline: {사용자 원문}. Run zephermine through minos and final report. Execute missing Phase 0-6 from docs/zeus/zeus-state.json; do not stop at next steps."
```

**Linux/macOS:**
```bash
bash skills/auto-continue-loop/scripts/setup-loop.sh \
  --runtime {runtime} --max-iterations 20 \
  --completion-promise "Zeus Phase 0-6 complete" \
  "Zeus pipeline: {사용자 원문}. Run zephermine through minos and final report. Execute missing Phase 0-6 from docs/zeus/zeus-state.json; do not stop at next steps."
```

이번 실행이 시작한 가드에는 Phase 6 최종 결과가 `SUCCESS`이고 모든 Phase 증거가 `proved`일 때만 아래 문구를 마지막 독립 줄(태그가 있으면 그 앞)에 출력합니다. `PARTIAL`/`BLOCKED`/`FAILED` 보고서 생성은 완료 promise의 근거가 아닙니다:

```text
<promise>Zeus Phase 0-6 complete</promise>
```

중간에 컨텍스트가 부족하면 `docs/zeus/zeus-state.json`의 `currentPhase`를 다음 누락 phase로 저장하고 핸드오프를 생성한 뒤 종료합니다. 이 경우 완료 promise를 출력하지 않습니다.

### 비성공 종료와 자동 재개 해제

최종 결과가 `PARTIAL`/`BLOCKED`/`FAILED`이고, 남은 범위에서 **독립적으로 진행 가능한 작업과 사용 가능한 원래 예산이 더 없을 때** [종결 보고 규칙](references/final-report-format.md#phase-6-진입-조건-필수-체크)을 적용한다. 단순 컨텍스트 부족이나 아직 실행 가능한 다른 Phase가 있으면 종료 신호를 보내지 않고 이어간다.

- 기존 로그와 현재 재개 경로로 **이번 Zeus 실행이 새로 시작한 훅 폴백**임이 확인될 때만 최종 응답 첫 줄에 `Chronos Blocked`를 출력한다. 기존 Chronos 엔진이 현재 CLI의 폴백을 비성공 종료로 처리한다. 이어서 Zeus의 실제 결과, 소진/차단 사유, 미해결 이슈/AC와 기존 예산, 재개 조건을 보고한다. 이 헤더는 엔진 종료 신호이며 Zeus 등급이나 AC 증거 상태를 바꾸지 않는다.
- 재사용한 사용자 루프·네이티브 goal이거나 소유를 확인할 수 없으면 이 종료 신호를 보내지 않는다. 미완료 결과를 보고하고 원래 엔진의 차단·상한 정책을 따른다. goal 상태를 임의로 완료/중단 처리하지 않는다.
- `cancel-loop`는 3개 CLI 상태를 모두 삭제하므로 이 경로에서 호출하지 않는다. `loop-state.md`를 직접 수정·삭제하지 않으며, 성공 promise도 출력하지 않는다.

### 실행 보장 게이트 (Phase 6 시작 전 필수)

Phase 6 전에는 [Phase별 필수 증거와 누락 처리](references/final-report-format.md#phase-6-진입-조건-필수-체크)를 적용한다.
Phase 2는 실제 구현 경로(agent-team 계열 또는 workpm)의 장부를 인정하고 Phase 5는 해당 계획의 QA ID와 Minos Step 7 결과를 대조한다.

누락 증거가 있어도 독립적으로 진행 가능한 작업과 원래 예산이 남아 있으면 해당 phase를 먼저 실행한다. 초기 상태 충돌이나 필수 전제 부재 등으로 더 진행할 수 없는 경우에는 [비성공 종결 보고 규칙](references/final-report-format.md#phase-6-진입-조건-필수-체크)을 따른다.
컨텍스트가 부족하여 누락 phase 실행이 불가능하면: `zeus-state.json`의 `currentPhase`를 누락 phase로 설정하고 핸드오프.

### 완료 계약 (Completion Contract) — Phase별 증거 채점

> Loop Library 028 기반. "실행됨"이 아니라 "증명됨"을 완료 기준으로 삼아, 부분 파이프라인이 완료로 둔갑하는 것을 막는다.

실행 보장 게이트의 각 Phase 증거를 단순 존재 여부가 아니라 **4상태로 채점**해 `zeus-log.md`에 기록한다:

| 상태 | 의미 |
|------|------|
| `proved` | 증거가 현재 산출물에서 재현됨 (예: minos 최종 PASS와 필수 범위 검증, argos PASS) |
| `weak` | 실행은 됐으나 증거가 불충분 (예: 통과율 일부, 정적 분석만) |
| `missing` | 해당 Phase 증거 없음 |
| `contradicted` | 증거가 실패를 가리킴 (예: 빌드 실패, 테스트 레드) |

- Phase 6 리포트의 SUCCESS 판정은 **5개 Phase 증거가 모두 `proved`일 때만** 허용된다.
  하나라도 `weak`/`missing`/`contradicted`면 결과를 `PARTIAL` 또는 `BLOCKED`로 표기하고, 리포트에 미증명 항목을 명시한다.
- **마지막 허용 회차에도 완료 조건을 충족하지 못한 `--max-iterations`(20) 소진이나 컨텍스트 부족은 `exhausted`(미완)이며 success가 아니다.** 이 경우 거짓 완료 promise 대신 핸드오프를 남긴다.
- 채점 결과는 Phase 6 리포트의 **요구사항→증거 표**(Decision Ledger 옆)에 모아 표시한다.

### 컨텍스트 보전 규칙

- Phase 2 완료 후 컨텍스트가 80% 이상 사용되었다면, **Phase 3~6을 다음 세션으로 위임**:
  1. `docs/zeus/zeus-state.json`에 `currentPhase: "verification"` 저장
  2. 핸드오프 파일 생성
  3. 사용자에게 "`/zeus`를 다시 실행하면 Phase 3(감리)부터 재개됩니다" 안내
- **Phase 6(리포트)만 먼저 작성하고 Phase 3~5를 건너뛰는 것은 금지**

---

## Phase 0: Description Parsing

사용자 한 줄 설명에서 구조화된 데이터 추출.

**절차:**
1. 사용자 입력 원문 저장
2. **산업군 매칭**: 키워드 테이블로 산업군 판별 (쇼핑몰→ecommerce, 병원→healthcare 등)
3. **기술스택 추출**: 정규식으로 frontend/backend/db/mobile 추출
4. **DB 추론**: 미명시 시 백엔드에서 추론 (Spring Boot→PostgreSQL 등)
5. **기능 목록 생성**: 산업별 기본 기능 세트 + 설명에서 명시된 기능
6. **프로젝트 타입 판별**: fullstack-web / api-only / static-site / cli / mobile / library
7. **프로젝트명 추론**: 핵심 명사 → kebab-case

**상세 파싱 규칙**: [references/description-parser.md](references/description-parser.md)

파싱 결과 예시:
```
입력: "쇼핑몰 만들어줘. React+Spring Boot"
→ industry: "ecommerce"
→ techStack: { frontend: "React", backend: "Spring Boot", db: "PostgreSQL" }
→ features: ["상품관리", "장바구니", "결제", "주문", "회원", "검색", "리뷰"]
→ projectType: "fullstack-web"
→ projectName: "shopping-mall"
```

**실행 위치**: 대상 프로젝트의 절대 `project_root`를 고정합니다. 이 문서의 `docs/zeus/...`는 항상 그 루트 기준이며, 설계 산출물의 `planning_dir`나 현재 셸 디렉터리에 따라 바뀌지 않습니다. Phase 0 전에 아래 재개 규칙으로 기존 실행을 확인합니다.

**이전 실행 아카이브**: 재개가 아니라 새 실행으로 판정된 경우에만 이전 Zeus 소유 산출물을 타임스탬프 디렉토리로 이동합니다.
[상세 아카이브 절차 → references/archive-procedure.md](references/archive-procedure.md)

파싱 완료 시 `docs/zeus/zeus-state.json` 생성 (재개 지원용).
**상세 스키마**: [references/phase-transitions.md](references/phase-transitions.md)

---

## Phase 1: Planning (zephermine 26단계)

zephermine의 `SKILL.md`와 단계별 참조를 읽고 보조 단계까지 순서대로 적용한다. 재개 시에는 같은 실행의
`planning_dir`와 Step 3 재개 규칙으로 누락·무효 범위만 처리한다. **질문 도구와 본문 질문 모두 생략**한다.
사용자만 아는 사실이나 필수 승인은 자동선택으로 대신하지 않는다. 해당 결정과 의존 작업만 보류하고 기록한다.

**질문 자동선택 규칙 (Recommended First):**
1. 질문 옵션에 `(Recommended)` 라벨이 있으면 해당 옵션을 자동 선택
2. 다중 선택 질문이면 `(Recommended)` 옵션을 모두 선택
3. `(Recommended)` 옵션이 없으면 아래 자동 응답 테이블의 단계별 기본값 사용
4. 모든 자동 선택 결과는 `[ZEUS-AUTO]` 태그로 로그 기록

**자동 응답 테이블 (Fallback)**

- zephermine Step 4~5A는 현재 명세·코드·위험에 따라 조사 범위를 정한다. Step 6~7에서 아래 합성 인터뷰를 저장하고 Step 9는 UI가 있을 때 페르소나와 여정맵을 작성한다.
- Step 11 도메인 결정과 Step 12 전략 비교를 거친다. Step 13은 Zeus 기본값으로 젭마인 `references/external-review.md`의 셀프 리뷰 절차를 적용해 `reviews/runtime-self-review.md`에 남긴다. Step 14~15에서 피드백을 선별·통합하고 역산 점검한다.
- Step 21 운영 시나리오 → Step 22 QA 시나리오 → Step 22A 완료 기준 집계 → Step 23 최종 대조를 수행한다. Step 25는 후보만 추천하고 설치하지 않는다.
- argos: 최종 등급을 유지하고 후속 단계 진행 / agent-team: Wave Plan 즉시 실행, 실패 섹션은 원래 남은 예산 안에서 재개
- agent-team·workpm 트립와이어(plan.md `### 트립와이어`의 `구현 중` 지표): 수정 임계점·중단 검토 조건에 닿아도 멈추지 않고 `[ZEUS-AUTO:taste]`로 지표·값·단계·되돌리는 법(plan.md 행동 표의 할 일)을 결정 장부에 기록한 뒤 계속한다 — 절차 정본: 젭마인 `references/tripwire-guide.md`의 `## 구현 중 판정`
- minos: 전체 시나리오, docker-compose 우선, 없으면 dev server 자동 실행

**Step 6 합성 인터뷰 생성**: 사용자 원문과 확인된 조사 결과를 우선하고, 빈 부분만 Phase 0 파싱 결과와 산업별 프리셋으로 추론한다. CPS Phase C/P/S + Gate 1/2/3 구조로 작성한다.
[생성 로직 → references/auto-interview-generator.md](references/auto-interview-generator.md)
[산업별 프리셋 → references/autopilot-defaults.md](references/autopilot-defaults.md)

**Phase 1 완료 조건:**
- [Phase 1 → Phase 2 전환 조건](references/phase-transitions.md)에 따라 현재 계획의 `SECTION_MANIFEST` 전체와 도면·운영·QA·AC를 대조한다.
- [상태 파일의 산출물 경로 규칙](references/phase-transitions.md#산출물-경로)에 따라 계획과 QA 원본을 다음 단계에 전달
- 단일 섹션도 구현 전에 위 대조를 마치고 `zeus-state.json`에 계획 경로와 `currentPhase: implementation`을 저장한다. 구현 후 작성한 계획으로 사전 검토를 증명하지 않는다.

---

## Phase 2: Implementation (포세이돈 / workpm 배정 → 메인 순차 폴백)

구현 도구를 자동 선택합니다:

```
Phase 1 전환 조건 확인
    ▼
독립 섹션 + 네이티브 위임 도구 + 병렬 이득이 있는가?
  ├── 예 → 포세이돈(agent-team / Codex: agent-team-codex) — 섹션 기반 병렬 구현
  └── 아니오 → workpm — 한 작업자 또는 순차 배정; 위임 불가·실패 시 메인 순차 폴백
```

**판별 방법**: Phase 2 시작 시 섹션별 파일 범위가 독립적인지와 현재 CLI의 네이티브 위임 기능을 함께 확인합니다. 같은 파일을 순서대로 고쳐야 하면 workpm에서 한 작업자에게 묶거나 순차 배정합니다. 메인 직접 구현은 위임 불가·실패 시 폴백에 한정합니다.

| 의미 역할 | Claude | Codex | Antigravity | Grok |
|-----------|--------|-------|--------|------|
| 읽기 전용 탐색 | `Explore` | `explorer` | `research` | `explore` |
| 파일 수정·명령 실행 | `general-purpose` / named teammate | `worker` | 메인 또는 쓰기 도구를 명시한 사용자 정의 서브에이전트 | `general-purpose` |

읽기 전용 역할에는 파일 쓰기를 지시하지 않습니다. 메인 컨텍스트가 `zeus-log.md`, Wave ledger, 공유 활동 로그와 완료 판정을 단독 소유하고, 작업자는 고유 파일 범위 또는 반환값만 담당합니다.

**경로 A — 포세이돈** (병렬 팀/서브에이전트 사용 가능):
- Claude·Antigravity·Grok은 `skills/agent-team/SKILL.md`, Codex는 `skills/agent-team-codex/SKILL.md`를 읽는다.
- 현재 계획의 절대경로와 실행 ID를 전달한다. 선택한 어댑터의 Pre-Step부터 실행·장부를 대조하고 그 어댑터의 순서대로 섹션 검토, Wave 실행, 코드 리뷰, 통합 게이트와 결과 보고를 수행한다.

**경로 B — workpm 순차 배정 또는 폴백** (병렬 이득 없음 또는 위임 불가·실패):
- 활성 `workpm` 하네스의 5단계 계약 중 Phase 2부터 따릅니다. 위임이 가능하면 작업자가 구현·관련 테스트를 담당하고, 불가·실패 시 메인 컨텍스트에서 순차 실행합니다.
  젭마인 산출물이 있으므로 Phase 1 리서치는 다시 하지 않습니다. 위 resolver로 `orchestrator`의 공통
  `commands/workpm.md`를 읽고, hard lock·외부 task ledger·혼합 CLI가 실제로 필요할 때만 MCP 계약을 추가로 읽습니다.

**공통 규칙:**
- 정상 배정에서는 Lead가 업무 분장·조정·검증과 통합을 맡고, 명시된 메인 순차 폴백에서만 실행자 역할도 소유
- zeus-log.md에 실제 구현 경로(A/B, 전환 시 둘 다)와 구현 활동 로그·`checklist-status.md` 경로, proved 비율과 남은 AC ID, 도면 매칭률 기록
- 구현 중 섹션에 없는 작업이 필요해 보이면 스코프 게이트(CRITICAL RULES 8) 판정 후 진행 — 무단 스코프 확장 금지

**실패 시 폴백 (Phase 2는 skip 금지):**
- 계획·섹션 누락은 [Phase 1 → Phase 2 복구 규칙](references/phase-transitions.md)을 따른다. 전제가 복구되지 않은 작업은 차단 사유를 보존하고 독립 작업을 계속한다.
- 포세이돈 작업자가 모두 실패 → 같은 섹션을 workpm 메인 순차 경로로 자동 전환
- 순차 경로도 실패 → 실패한 단일 섹션만 최소 구현 단위로 축소해 재검증

---

## Phase 3: Verification (argos — 감리)

시공 완료 후 설계 대비 준공검사.

1. Phase 1의 `<planning_dir>`를 전달하고 위 경로 규칙으로 `argos/SKILL.md`를 직접 읽는다.
   정본을 읽지 못하면 Phase 3을 `NOT RUN`으로 남기고 독립적으로 가능한 작업은 계속한다.
2. argos Phase 0~8 실행 → `verify-report.md` 생성. 각 Phase의 적용 조건은 argos 정본을 따른다.
3. argos의 최종 등급, 통과/미통과 수치, 미해결 이슈·AC ID, 미실행 범위와 수리 이력 경로를 zeus-log.md에 기록한다. 무중단 진행은 결과 승인과 다르며, 자식의 FAIL/CONDITIONAL을 PASS로 바꾸지 않는다 (→ references/final-report-format.md 판정 기준).

**교차모델 수렴 게이트 (034, 위험 트리거 시에만):**

argos의 1차 감리는 결정론적이다 — 정적 분석·빌드·테스트 수치가 PASS/FAIL을 가른다. 다른 모델은 여기서 부르지 않는다(느리고 새 신호가 없다).
아래 **위험 신호가 있는 변경에 한해**, 종료 직전 1회 교차모델 리뷰를 추가한다:

- 위험 신호: 인증/결제/보안 경로, DB 마이그레이션, 공개 API 변경, 동시성/트랜잭션, 테스트가 없는 영역, 큰 diff.
- 방식: Claude 구현분을 다른 패밀리(Antigravity의 Gemini 모델 또는 Codex `/review`)가 1패스 리뷰 → 블로커만 수정. 정말 중요한 소수는 양쪽이 동일 버전을 승인할 때까지 최대 2라운드.
- zero-interaction 유지: 리뷰는 백그라운드로 띄워 Phase 4와 병렬 진행한다. 한쪽 패밀리만 가용하면 single-model review로 라벨하고 consensus를 주장하지 않는다.
- 결과(적용 여부·사유·승인 커밋)를 Decision Ledger에 `[ZEUS-AUTO:taste]`로 기록한다.

**Workflow 검증 fan-out (ultracode 세션 한정, Claude 전용):**

> 정책: 스킬은 Workflow를 자동 호출하지 않는다 (과금 옵트인 전제). 이 분기는 시스템 리마인더가
> **ultracode ON을 확인해준 세션에서만** 활성 — 그 외에는 존재하지 않는 것처럼 취급하고,
> 파이프라인을 멈추고 ultracode를 켜달라고 요청하지도 않는다 (zero-interaction 유지).

- 조건 3개 모두 충족 시: Claude 세션 + ultracode ON 확인됨 + Workflow 도구 가용
- 동작: argos 1차 감리의 검증 항목(정적 분석·AC 대조·경계면 정합)을 Workflow로 fan-out —
  차원별 finder 병렬 → 발견별 적대적 검증(반박 시도, 과반 생존만 채택) → 수치 집계
- 산출은 동일: `verify-report.md` + zeus-log.md 통과 수치. **판정 기준·완료 계약 불변** — 엔진만 바뀌고 증거 형식은 같다
- 교차모델 수렴 게이트(034)와의 관계: 위험 트리거 시 교차모델 리뷰는 그대로 유지 — Workflow fan-out은 argos 내부 검증의 병렬화이지 타 모델 리뷰의 대체가 아니다
- ultracode OFF 또는 비-Claude CLI: 현행 argos 스킬 체이닝 그대로
- Decision Ledger 기록: `[ZEUS-AUTO:mechanical] Phase 3 엔진: Workflow fan-out (ultracode ON 세션)`

**폴백 조건 (Phase 3은 skip 금지):**
- 설계 산출물이 없어도 **정적 분석(코드 품질/보안)은 항상 실행**
- 빌드 실패 → 보고서에 기록하고 Phase 4로 진행

---

## Phase 4: Docker Setup (docker-deploy)

[로컬 QA 실행과 인계 절차](references/docker-setup.md)를 적용합니다. 공개 배포를 실행하지 않습니다.

1. 위 resolver로 `docker-deploy`의 정확한 `SKILL.md`와 필요한 `${docker_deploy_root}/references/*`를 읽습니다.
2. 프로젝트와 Docker 환경을 확인합니다. 재개 시 같은 실행의 대상 버전과 헬스체크가 유효하면 재사용합니다.
3. 신규 Compose는 실제 `compose_file`과 실행 전용 `compose_project`를 고정합니다. 포트가 충돌하면
   기존 점유자를 보존하고 루프백의 빈 포트나 동적 매핑을 사용합니다.
4. 실행 결과와 `owner`·실제 `baseURL`을 Minos에 전달합니다. QA·재검증 후 또는 실패·중단 시
   Zeus가 직접 시작한 자원만 소유권을 다시 확인해 정리합니다.

Zero-interaction 규칙 때문에 모듈의 질문 단계는 Phase 0 파싱 결과와 자동 응답 테이블로 채웁니다.
등록된 `docker-deploy` 호출을 시도하지 않습니다. 모듈 로드 실패와 Docker 런타임 부재를 구분해
기록하고, 전자는 Phase 4 `weak`, 후자는 계약을 읽은 뒤 실행 환경 폴백으로 판정합니다.
모듈 계약 수행 또는 생성된 Compose 실행이 실패한 경우도 Phase 4 `weak`이며 SUCCESS 근거로
승격하지 않습니다.

---

## Phase 5: Testing (minos)

구현 완료 후 시나리오별 QA와 Healer를 수행합니다.

1. [산출물 경로 규칙](references/phase-transitions.md#산출물-경로)으로 현재 실행의 `artifacts.qaScenarios`를 해석한다.
   Minos Step 1에 해당 문서의 정확한 경로를 명시하고 원래 QA ID와 `관련 AC`를 결과까지 유지한다.
2. 프로젝트 실제 파일 → 현재 CLI 활성 루트 → 카탈로그의 정확한 경로에서 `minos/SKILL.md`를 읽고
   Step 2의 하네스 선택 기준을 적용한다. 관련 API·워커 하네스만 사용하는 범위에는 Playwright를
   강제하지 않으며, 브라우저를 사용하는 검사에 필요한 브라우저가 미설치된 경우에만 `npx playwright install`로 준비한다.
   정본을 읽지 못하면 Phase 5를 `NOT RUN`으로 보고하고 필수 검증 완료를 주장하지 않는다.
3. minos Step 1~7 실행:
   - Step 3: 선택한 하네스에 필요한 서버·환경만 준비. Phase 4에서 필요한 서버가 이미 실행 중이면 헬스체크만
   - Step 5: UI가 검증 범위에 있으면 브라우저 탐색 QA와 발견 이슈 회수. UI 없음은 해당 없음으로 남기며, 혼합 UI·API/워커 범위의 UI 검증은 유지
   - Step 6: 기존 Healer 이슈 ID·이력·할당 예산·사용 횟수를 이어서 수리. 새 실행의 기본값은 minos 정본을 따르고 더 작은 사용자 상한을 유지한다.
   - Step 7: 최종 등급과 미해결·미실행 범위 보고, minos가 시작한 서버만 정리
4. `zeus-log.md`에 minos **최종 등급(PASS/CONDITIONAL/FAIL)**, 자동 테스트 통과/전체 수치, 탐색 QA 결과, 미해결 이슈·AC ID와 심각도, `exhausted`/`blocked`/`NOT RUN`/`UNVERIFIED` 범위, 결과·Healer 이력 경로를 함께 기록한다. 기존 결과 파일을 참조하며 별도 수리 장부를 만들지 않는다.
5. Healer가 코드를 바꿨다면 [최종 증거 재대조](references/final-report-format.md#phase-6-진입-조건-필수-체크)를 적용한다. 통과율 100%여도 탐색 QA 실패나 필수 미검증이 남으면 SUCCESS가 아니다. 최종 등급을 그대로 유지하고 Phase 증거는 [결과 판정 기준](references/final-report-format.md)에 따라 채점한다.

**폴백 조건 (Phase 5는 skip 금지):**
- 서버 시작 불가 → 실행 가능한 API 경로가 있을 때 `--api-only` 모드로 minos 실행. 서버가 필요한 미실행 검사와 필수 UI는 `NOT RUN`으로 남기며 대체 검사 통과로 전체 성공을 주장하지 않는다.
- 설계 시 QA 원본이 없었다고 확인한 경우에만 Minos Step 1로 현장 생성한다. 기존 원본 소실은 위 경로 규칙을 따른다.
- 필요한 Playwright 브라우저 설치 실패 → 실패 원인·미실행 범위·재실행 명령을 minos Step 7에서 보고. 독립 실행 가능한 API·워커 검사는 계속하되 실행하지 못한 테스트의 통과율을 0%나 100%로 만들어내지 않는다.

---

## Phase 6: Final Report

[리포트 형식 및 결과 판정 기준 → references/final-report-format.md](references/final-report-format.md)

SUCCESS 후보라면 Phase 1~5의 상태와 근거를 저장하고 `node "<module_root>/scripts/check-run.js" --pre-report "<project_root>"`를 실행한다. `READY_FOR_REPORT`는 보고 준비만 뜻한다. `UNVERIFIED`이면 [지적 사항별 보완 절차](references/final-report-format.md#최종-상태와-호출자-확인)에 따라 원래 ID와 실측 근거를 대조한다. 바뀐 파일을 저장한 뒤 재검사하고 최초 결과·수정 근거·마지막 판정을 기존 로그에 남긴다. 해결되지 않은 항목은 비성공 보고에 포함한다. Node를 쓸 수 없거나 구형 형식이면 위 진입 조건을 직접 대조하고 확인하지 못한 부분은 미검증으로 남긴다.

`docs/zeus/zeus-report.md`에 저장. 진입은 위 실행 보장 게이트와 연결된 비성공 종결 보고 규칙을 따른다.

보고서를 쓴 뒤 [최종 상태와 호출자 확인](references/final-report-format.md#최종-상태와-호출자-확인)에 따라 `outcome`, 감리·QA의 `result.grade`, 각 단계의 `status`와 `evidence`를 상태·로그와 일치시킨다. 비대화식 호출자는 프로세스 종료 후 [실행 검사기](scripts/check-run.js)로 권한 취소와 외부 검사 결과를 대조할 수 있다. 실행 중인 모델이 호출자의 종료 정보나 독립 검사 결과를 대신 만들지 않는다.

중단 검토 조건에 닿은 트립와이어가 있으면 리포트 맨 위(판정 위)에 지표·값과 그 뒤에 지은 Wave를 먼저 적는다 — 멈추지 않고 진행했으므로 사용자가 가장 먼저 결재해야 할 항목이다. 리포트에는 Decision Ledger와 함께 **완료 계약 요구사항→증거 표**(Phase별 `proved`/`weak`/`missing`/`contradicted`)를 포함한다. 5개 Phase가 모두 `proved`가 아니면 SUCCESS로 표기하지 않는다(완료 계약 규칙).

---

## Error Handling Policy

**실패를 기록하고 실행 가능한 독립 작업을 계속한다.**

| 등급 | 예시 | 대응 |
|------|------|------|
| FATAL | 디스크 쓰기 불가 | 즉시 중단 + 메시지 |
| PHASE_FALLBACK | plan 미생성, 서버 시작 불가 | phase 폴백 경로 실행 + 로그 |
| STEP_RETRY | 개별 task 실패, 테스트 실패 | 자식의 남은 예산 안에서만 재개; 아래 예산 보존 규칙 적용 |
| RECOVERABLE | 네트워크 타임아웃 | 1회 재시도 후 폴백 |

모든 에러는 `docs/zeus/zeus-log.md`에 타임스탬프와 함께 기록.

**자식 수리 예산 보존:** agent-team/workpm·argos·minos의 기존 이슈/AC ID, 할당 예산, 사용 횟수와 수리 이력 경로를 전달한다. 재개·작업자 교체·Phase 이동·같은 결함의 새 ID 발급으로 횟수를 초기화하지 않는다. `exhausted`이거나 수리 권한/전제가 없는 항목은 추가 수리 없이 미해결로 보고하고 가능한 다른 작업을 진행한다. 기존 예산이 확인되지 않으면 남은 횟수를 추측하지 않고 `UNVERIFIED`로 남긴다. 자식 수리와 무관한 일시적 실행 오류만 1회 재시도할 수 있으며, 이를 코드 수정 기회로 사용하지 않는다.

---

## Resume Support (재개)

`/zeus` 재실행 시:
1. 대상 `project_root`를 고정하고 `<project_root>/docs/zeus/zeus-state.json`을 확인한다.
2. [상태 해석·재개 규칙](references/phase-transitions.md#재개-로직)으로 실행 식별, 구경로, 충돌을 확인한다. 원래 Phase 증거·자식 수리 이력과 예산을 복원한 뒤 재개한다.
3. 유효한 기존 실행이 없고 구경로 확인에도 문제가 없을 때만 새 Phase 0을 시작한다. 모호하거나 읽을 수 없는 상태는 원본을 보존하고 `BLOCKED: resume state unresolved`로 보고하며, 새 실행으로 덮어쓰지 않는다.

**상세 전환 규칙**: [references/phase-transitions.md](references/phase-transitions.md)

---

## Quick Start

```
# 기본 사용
/zeus "할일 관리 앱 만들어줘. React+Express"

# 기술스택 상세 지정
/zeus "병원 예약 시스템. Next.js+FastAPI+PostgreSQL"

# 간단한 요청
/zeus "블로그 만들어줘"
```

---

## Related Files

**Zeus references/**
- [description-parser.md](references/description-parser.md) — 파싱 규칙
- [autopilot-defaults.md](references/autopilot-defaults.md) — 산업별 프리셋
- [auto-interview-generator.md](references/auto-interview-generator.md) — 합성 인터뷰
- [phase-transitions.md](references/phase-transitions.md) — 상태 전환/재개
- [archive-procedure.md](references/archive-procedure.md) — Phase 0 아카이브
- [docker-setup.md](references/docker-setup.md) — Phase 4 Docker 상세
- [final-report-format.md](references/final-report-format.md) — Phase 6 리포트 형식

**외부 하네스와 내부 모듈 (Phase별)**
- Phase 1: `skills/zephermine/SKILL.md`
- Phase 2 경로 A: `skills/agent-team/SKILL.md` / `skills/agent-team-codex/SKILL.md`
- Phase 2 경로 B: 활성 `workpm` 하네스; MCP를 선택한 경우에만
  `${orchestrator_root}/commands/workpm-mcp.md`
- Phase 4: 전역 카탈로그 `docker-deploy` 행의 `읽을 경로` + `${docker_deploy_root}/references/*`
- Phase 5: `skills/minos/SKILL.md`

---

## Output Artifacts

- Phase 0: `docs/zeus/zeus-state.json` (재개용), `docs/zeus/zeus-log.md` (실행 로그), `docs/zeus/archive/{timestamp}/` (이전 실행 아카이브)
- Phase 1: `interview.md`, `plan.md`, `sections/`, `qa-scenarios.md`
- Phase 6: `docs/zeus/zeus-report.md` (최종 보고서)
