---
name: zeus
description: >
  Zero-interaction full pipeline. 한 줄 설명으로 설계→구현→감리→Docker→테스트 전자동 완료.
  "쇼핑몰 만들어줘. React+Spring Boot" 같은 입력만으로 전체 파이프라인 실행.
  제우스.
allowed-tools: Read, Write, Edit, Bash, Glob, Grep, Task, WebSearch, WebFetch
---

# /zeus — Zero-Interaction Full Pipeline

사용자가 제공한 한 줄 설명으로 설계부터 구현, 감리, 테스트까지 전부 자동 완료합니다.

## 사용법

```
/zeus "할일 관리 앱 만들어줘. React+Express"
/zeus "쇼핑몰 만들어줘. React+Spring Boot"
/zeus "병원 예약 시스템. Next.js+FastAPI"
```

## 실행 절차

**Read `skills/zeus/SKILL.md` and follow the complete workflow.**

### 핵심 원칙

0. **메타 요청 구분** — Zeus 자체를 점검/수정/설명하라는 요청이면 제품 파이프라인을 시작하지 말고 스킬과 런타임만 점검합니다.
1. **질문 없이 진행** — 위임받은 선택은 SKILL.md의 자동선택 규칙으로 처리
2. **오류 기록** — `docs/zeus/zeus-log.md`에 원인을 남기고 독립 작업을 계속 진행
3. **[ZEUS-AUTO] 태그** — 자동 결정에는 반드시 태그 표시
4. **모든 Phase 강제 실행** — 현재 실행에서 Phase 0~6 모두 최소 1회 실행 시도 필수. 재개할 때는 유효한 완료 증거를 재사용합니다. 실행 불가 범위의 폴백·비성공 종결은 SKILL.md의 실행 보장 게이트를 따릅니다.
5. **완료 전 최종 응답 금지** — Phase 0~5 실행 증거가 없으면 "다음 구현 순서"를 사용자에게 넘기지 말고, 가능한 다음 작업을 즉시 수행합니다.

### CLI 자동 재개

제품·기능 요청에서만 Phase 0 전에 [CLI Auto-Continue Contract](../SKILL.md#cli-auto-continue-contract)를 적용합니다. 현재 실행과 기존 goal·가드의 소유권을 먼저 대조합니다. 새 훅을 시작할 때는 정본의 명령에 실제 CLI의 `--runtime`을 지정합니다. Grok과 훅을 쓸 수 없는 환경에서는 현재 턴에서 직접 진행합니다.

이번 실행이 시작한 가드의 완료 문구는 Phase 6의 모든 필수 증거가 `proved`이고 결과가 `SUCCESS`일 때만 정본 형식으로 출력합니다.
더 진행할 작업·원래 예산이 없을 때의 폴백 해제는 [SKILL.md의 비성공 종료 규칙](../SKILL.md#비성공-종료와-자동-재개-해제)을 따릅니다. 재사용한 사용자 루프나 goal을 임의로 종료하지 않습니다.

### Phase 순서 — 자동 루프

아래는 정상 경로입니다. [단계별 전환 조건](../references/phase-transitions.md)을 확인하고 재개할 때는 첫 미완료 작업부터 진행합니다. 차단된 단계는 보존하고 독립 작업을 계속합니다.

```
LOOP:
  Phase 0 → 완료 → 즉시 Phase 1 시작
  Phase 1 → 완료 → 즉시 Phase 2 시작
  Phase 2 → 완료 → 즉시 Phase 3 시작
  Phase 3 → 완료 → 즉시 Phase 4 시작
  Phase 4 → 완료 → 즉시 Phase 5 시작
  Phase 5 → 완료 → 즉시 Phase 6 시작
  Phase 6 → 완료 → 종료
```

0. **Description Parsing** — 산업군, 기술스택, 기능 추출
1. **Planning** — zephermine 정본의 필수 단계와 적용 대상 보조 단계 실행 (인터뷰는 CPS Gate 구조로 합성 생성)
2. **Implementation** — agent-team 계열 병렬 구현 또는 workpm(다이달로스) 순차 구현
3. **Verification** — argos(아르고스) 감리: 설계 대비 준공검사
4. **Docker Setup** — Docker 환경 구성 + 컨테이너 실행 (미설치 시 dev server fallback)
5. **Testing** — minos Step 1~7: 자동 테스트·탐색 QA·기존 예산 내 Healer·최종 등급 보고
6. **Report** — docs/zeus/zeus-report.md 최종 보고서

Phase 전환 자체에 대한 확인은 요청하지 않습니다. 사용자만 아는 사실이나 필수 승인에 의존하는 작업은 근거와 재개 조건을 기록합니다.

### 실행 완료 체크리스트 (Phase 6 진입 전 필수 확인)

[Phase 1~5의 필수 증거와 종결 규칙](../references/final-report-format.md#phase-6-진입-조건-필수-체크)을 적용합니다.
실제 구현 경로의 장부와 해당 계획의 QA 원본·Minos Step 7 결과를 대조하고, 원래 예산 안에서 미완료 작업만 이어갑니다.

### 재개

Phase 0 아카이브 전에 SKILL.md와 `references/phase-transitions.md`의 재개 규칙으로 대상 프로젝트 루트의 `docs/zeus/zeus-state.json`을 확인합니다. 기존 이슈·증거·사용 예산을 이어받고, 구경로와 정본이 충돌하면 파일을 보존한 채 BLOCKED로 보고합니다. 무중단 진행을 이유로 자식 FAIL/CONDITIONAL을 성공으로 바꾸거나 소진된 수리를 다시 시작하지 않습니다.

먼저 [Zeus 실행 규칙](../SKILL.md)을 읽고 재개 지점을 확인합니다. 새 실행은 Phase 0부터, 재개는 확인된 누락 단계부터 진행합니다.
