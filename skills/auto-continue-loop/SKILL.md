---
name: auto-continue-loop
description: >
  /chronos(크로노스)로 실행. 이슈를 하나씩 찾아 수정하고 실제 테스트로 검증하는 작업을 완료 조건까지 반복합니다.
  막힌 이슈는 주차하고 로그에서 재개합니다. /goal은 목표문만 제시하며 자동 호출하지 않습니다.
  Claude의 /loop는 --heartbeat에 쓰는 별도 명령으로 크로노스 별칭이 아닙니다.
  --max-iterations로 횟수를 제한하고 점수 목표는 --completion-promise에 명시합니다.
---

# Chronos (크로노스)

기본 진입점은 `/chronos` (크로노스)입니다. 한 사이클에 한 이슈를 고치고 실행 증거로 완료를 판정합니다.

중지와 실행 예시는 [사용법](references/engines.md#사용법)을 따릅니다.

## 지속성 엔진 선택 (4계층 폴백)

| 우선순위 | 엔진 | 조건 | 크로노스의 연동 방식 |
|----------|------|------|----------------------|
| **1순위** | 네이티브 `/goal` | Claude/Codex/Antigravity에서 사용자가 목표문 설정 | goal 목표문 **생성·제시** → 사용자가 `/goal` 설정 |
| **1.5순위** | 네이티브 `/loop` 심장박동 (Claude 전용) | `--heartbeat` 지정, 또는 사용자가 `/goal` 설정을 원치 않음 | 크로노스가 **Skill 도구로 `/loop`를 직접 호출** (인터벌 재진입 — 사용자 입력 불필요) |
| **2순위** | Stop 훅 / notify 재개 | `/goal` 미지원·미설정 + `/loop` 없음 + 훅 인프라 설치됨 (Claude Stop / Codex notify / Antigravity Stop) | `setup-loop`로 상태 파일 생성 → 훅이 재투입 |
| **3순위** | 직접 루프 | 위 모두 불가 (훅 미설치 환경) | 메인 컨텍스트에서 직접 사이클 반복 |

엔진은 한 번에 하나만 켭니다. Claude의 네이티브 `/loop`는 정기 실행용입니다.

Antigravity의 네이티브 `/schedule`은 반복 모니터링에 씁니다. heartbeat나 완료 게이트를 대체하지 않습니다.
### 3순위 — 직접 루프 폴백

지속성 엔진이 없으면 메인 컨텍스트에서 사이클을 순차 반복합니다. `--max-iterations`까지 또는 검증 게이트 통과까지 진행하되, 컨텍스트 한도에 유의합니다.

별도 커스텀 에이전트는 없습니다. 한 사이클을 격리할 이점이 있을 때만 general-write 역할(Claude `general-purpose`, Codex `worker`, Antigravity 메인 또는 쓰기 도구를 명시한 사용자 정의 서브에이전트, Grok `general-purpose`)에 고유 파일 범위·검증 게이트·현재 로그·주차 목록을 함께 넘깁니다. 큐, 공유 로그, 재시도, 완료 판정과 다음 사이클은 메인 Chronos 하네스가 계속 소유합니다.

### 옵션

| 옵션 | 설명 | 기본값 | 엔진별 적용 |
|------|------|--------|-------------|
| `--max-iterations <N>` | 최대 반복 | 50 | 훅·직접 강제, goal 예산 힌트, heartbeat 재진입 상한 |
| `--completion-promise '<조건>'` | `<promise>`로 확인할 조건 | 없음 | 모든 엔진 공통 |
| `--heartbeat [interval]` | Claude 네이티브 `/loop` | off, 지정 시 10m | 1.5순위 강제 |
| `--flow-verify` | Phase 0.5 도면 생성과 완료 전 대조 | off | 모든 엔진 공통 |

## Source-only internal module resolution (mandatory)

`flow-verifier`, `code-reviewer`, `ui-ux-auditor`는 특정 옵션·스코프·완료 조건이 선택했을
때만 Chronos가 읽는 source-only 내부 모듈입니다. 등록된 스킬이나 slash command로 호출하지 않습니다.

각 선택된 모듈을 다음 순서로 해석하고 처음 확인된 exact `SKILL.md` 파일 하나를 읽습니다.

1. 현재 프로젝트의 `skills/{name}/SKILL.md`가 실제로 있으면 그 exact 파일.
2. 없으면 현재 런타임 active root의 exact 파일: Claude/Grok은
   `~/.claude/skills/{name}/SKILL.md`, Codex는 `~/.codex/skills/{name}/SKILL.md`, Antigravity는
   `~/.gemini/antigravity-cli/skills/{name}/SKILL.md` (명시 opt-in 설치 지원).
3. 둘 다 없으면 현재 런타임 전역 카탈로그(Claude/Grok
   `~/.claude/SKILLS-CATALOG.md`, Codex `~/.codex/SKILLS-CATALOG.md`, Antigravity
   `~/.gemini/antigravity-cli/skills/.olympus/SKILLS-CATALOG.md`)에서 정확한 모듈명 행을 찾습니다. 행이 하나일 때만
   `읽을 경로`의 절대 `SKILL.md`를 읽고, 누락·중복 행은 fail-closed입니다. 기본 경로가
   `.olympus/source-skills` 아래여도 조합하거나 추측하지 않습니다.
4. `module_root`는 읽은 `SKILL.md`의 부모입니다. 해당 모듈의 `references/`, `scripts/`,
   `commands/`는 그 루트에서만 해석합니다.
5. `--flow-verify`일 때만 `flow_verifier_root`, 리뷰/보안 gate를 실제 선택했을 때만
   `code_reviewer_root`, completion promise가 UI 감사 점수를 요구할 때만
   `ui_ux_auditor_root`를 만듭니다. 기본 루프 시작 시 세 모듈을 선로딩하지 않습니다.

이 exact 파일 읽기는 내부 모듈 로드입니다. 런타임 Skill 목록/레지스트리를 근거로 호출하거나
모듈 이름을 slash command로 실행하지 않습니다.

선택된 모듈의 행·경로·필수 reference를 읽지 못하면 로그와 완료 계약에
`NOT RUN: source module unavailable`을 기록합니다. flow/UI처럼 사용자가 명시한 gate는
`missing` 상태를 유지하고 `<promise>`를 출력하지 않습니다. code-reviewer만 현재 CLI의
네이티브 review가 있으면 1회 bounded fallback을 허용하며 `native fallback; policy module NOT RUN`
으로 표기합니다. 어느 fallback도 source module PASS로 둔갑시키지 않습니다.

### 점수형 완료 조건

점수는 자동 감지하지 않습니다. 점수 목표를 완료 조건으로 쓰려면 반드시 `--completion-promise`에 명시합니다.
사용자가 점수 목표를 지정하면 [점수형 완료 조건](references/evidence.md)을 읽고
측정 명령·임계값·결과 출력을 완료 계약과 goal 목표문 또는 heartbeat 재진입 프롬프트에 포함합니다.
미달은 missing/weak으로 기록하고 다음 FIND에서 점수 차이의 원인을 찾습니다.

## Auto-Continuation Contract

남은 추천 작업 중 사용자 범위·우선순위에 맞고 추가 권한·비밀값·수동 조작 없이 가능한 최상위 항목은
다음 사이클로 바로 넘깁니다. 그 범위에서 실행 가능한 일이 없을 때만 사용자에게 인계합니다.


## Phase 0: 스코프 + 엔진 + 목표문

루프 시작 전 스코프를 확정하고, 엔진을 판별하고, (1순위면) goal 목표문을 짭니다.

### 0-1. 스코프 결정

`$ARGUMENTS`가 있으면 해당 경로를 스코프로 사용합니다.

없으면 아래 순서로 자동 감지:
1. 현재 세션에서 이미 작업 중인 디렉토리/파일 패턴
2. `git diff --name-only`로 최근 변경된 파일 영역
3. 프로젝트 루트 전체

### 0-2. 검증 게이트(테스트 프레임워크) 감지

```
package.json → npm test / npx jest / npx vitest
pytest.ini / pyproject.toml → pytest
pom.xml → mvn test
*.csproj → dotnet test
tsconfig.json → npx tsc --noEmit
없음 → "수동 확인 필요" 모드
```

감지된 명령이 곧 **검증 게이트**입니다. 매 사이클 이 명령을 실행해 PASS를 확인해야 완료가 허용됩니다(자가 판단 금지).

### 0-3. 엔진 판별 + (1순위) 목표문 제시 / (폴백) 상태 초기화

[지속성 엔진 선택](#지속성-엔진-선택-4계층-폴백)에 따라 엔진을 정합니다.

[실행 예시와 런타임 연결](references/engines.md)에서 선택한 엔진의 절과 중단 방법을 읽고 시작 보고 형식을 따릅니다.
이 문서의 상대 경로는 현재 읽은 SKILL.md가 있는 디렉터리 기준입니다.

- goal과 heartbeat는 시작 시 `setup-loop --runtime {runtime} --goal-mode`로 현재 CLI의 훅만 해제합니다. 다른 세션 ID의 상태는 보존합니다.
- goal은 사용자가 직접 설정합니다. 자동 호출하거나 목표문을 제시한 것만으로 활성화됐다고 가정하지 않습니다.
  목표문에는 측정 가능한 목표·검증 명령·대화에 실제 결과 출력·불변 제약·시간/턴 상한·주차 규칙을 넣습니다.
  Claude의 평가자는 출력만 봅니다. 사용자가 설정하지 않으면 가용한 폴백을 고릅니다.
- heartbeat는 Claude에서만 고정 간격(기본 10m)으로 네이티브 `/loop`를 직접 호출합니다.
  로그에 규율을 남기고 매 재진입마다 완료·주차 상태부터 확인해 중복 작업을 막습니다.
- 훅 폴백에서만 프로젝트 루트에서 setup-loop.sh 또는 .ps1에 `--runtime {runtime}`을 지정합니다. `{runtime}`은 실제 CLI에 맞춰 `claude`, `codex`, `antigravity`로 바꿉니다. 기존 상태를 덮어쓰지 않습니다.
- Grok, 훅 미지원, 재투입 미확인, 초기화 실패 시 새 상태 파일 없이 현재 턴에서 직접 진행합니다. 기존 실행의 엔진·예산은 보존합니다.
- 첫 사이클 전에 [로그 기록](references/evidence.md#로그-기록)대로 검증 게이트·완료 계약을 기록합니다.
  재진입이면 기존 로그와 예산을 이어받습니다.

### 0-4. 조건부 source module gate

- `--flow-verify`이면 `flow-verifier` 모듈을 위 resolver로 읽고
  `${flow_verifier_root}/SKILL.md`의 `Chronos 통합` 계약을 적용합니다.
- completion promise에 `ui-ux-auditor` 점수/임계값이 있으면 해당 모듈을 읽고, 모듈이 요구하는
  reference와 script를 `ui_ux_auditor_root`에서 해석해 매 사이클 종료 시 측정합니다.
- 사용자가 코드 리뷰·보안 감사를 스코프나 gate로 명시했을 때만 `code-reviewer`를 읽습니다.
  보안 reference가 필요하면 `${code_reviewer_root}/references/security-audit.md`를 사용합니다.
- 모듈 상태(`LOADED`, `NOT RUN`, `native fallback`)를 `docs/chronos/chronos-log.md` 머리에
  기록하고, 재진입 때도 같은 정확한 경로를 복원합니다.

### Phase 0.5: flow-verifier plan (옵션)

`--flow-verify`가 있고 모듈을 성공적으로 읽었을 때만 로드한 plan 계약으로
`docs/flow-diagrams/{feature}.mmd`를 생성합니다. 완료 선언 직전에는 같은 모듈의 verify 계약으로
현재 코드 흐름을 대조하고, 불일치는 다음 FIND 이슈로 승격합니다. 모듈이 없으면 다이어그램이나
PASS stub을 만들지 않고 `NOT RUN`과 Owner Decision Brief를 남깁니다. flow gate가 완료 조건에
포함된 경우 그 상태에서는 promise를 출력할 수 없습니다.

---

## Phase 1: 루프 실행

### 사이클 규칙 (엔진 공통 — 크로노스 규율)

지속성 엔진이 무엇이든, 매 사이클 5단계를 수행합니다:

0. **READ** (재진입 규약): `docs/chronos/chronos-log.md`를 다시 읽어 마지막 사이클 번호, 남은 스코프,
   주차(PARKED) 목록을 복원한다. 컨텍스트 기억과 로그가 어긋나면 **로그가 맞다**.
   새 세션에서 이어받을 때는 검증 게이트를 1회 실행해 현재 상태를 확인한 뒤 FIND로 들어간다
   — 루프의 상태는 모델의 기억이 아니라 로그에 있다. 이 덕분에 세션이 죽어도 `/chronos` 재실행만으로 루프가 이어진다.
1. **FIND**: **도구 신호에서 시작한다(외부 근거 우선)** — 모델 직관으로 이슈를 떠올리기 전에 가용한 정적 신호를 먼저 모은다: 검증 게이트(테스트, VERIFY에서 이미 실행) + `tsc --noEmit`/타입체크 + lint + 빌드 에러(값싼 것은 매 사이클, 보안 스캔 등 무거운 것은 보안 스코프이거나 첫 사이클 1회). 수집된 구체적 실패 중 우선순위 최상위 1개를 고른다. **도구 신호가 0건일 때만** 모델 판단으로 찾는다(도구가 못 잡는 설계 결함·누락 기능). 직전 사이클에서 승격된 next-action이 있으면 그것을 우선. 주차된 이슈는 다시 선택하지 않는다.
   - 리뷰/보안 스코프이면 위에서 로드한 `code-reviewer` 계약을 적용합니다. 모듈이 없으면 네이티브
     review 1회로만 축소하고 `policy module NOT RUN`을 로그에 남기며, 네이티브 도구도 없으면
     해당 감사 gate를 `NOT RUN`으로 유지합니다.
   - `memory/gotchas/`·`memory/learned/`가 있으면 FIND에서 참조 — 같은 실수 반복 방지 + 성공 패턴 재사용 (Chronos 사이클 공통 계약)
   - **드라이("할 게 없음") 판정도 도구로**: lint/typecheck/테스트가 빨간 상태면 "할 게 없음"을 선언하지 않는다 — 정적 신호가 모두 초록일 때만 in-scope 작업 0건이 성립한다(모델 기억이 아니라 도구 출력 기준).
2. **FIX**: 최소 변경 원칙 — 이슈 해결에 필요한 최소한의 코드만 수정
3. **VERIFY**: 검증 게이트 명령 실행. **수정이 통합 경계를 건드렸으면 게이트 전에 경계면 교차비교를 1회**(웹: API 응답 shape↔훅 타입·경로↔href·엔드포인트↔훅 1:1 / 비웹: 해당 경계 / 없으면 skip) — "빌드/테스트 통과 ≠ 정상"(TS 제네릭이 런타임 mismatch를 숨김), 양쪽 파일을 동시에 읽어 계약을 대조한다. 실패 시 [재시도와 재평가](#재시도와-재평가--새-근거가-있을-때만-다음-시도)를 따른다. 이슈별 최대 3회 재시도는 상한이며, 새 근거가 없거나 예산을 소진하면 주차(PARK)한다.
4. **LOG**: `docs/chronos/chronos-log.md`에 append. 스코프의 plan.md에 트립와이어가 있으면 여기서 [트립와이어 판정](#트립와이어-판정--계획이-정한-재검토-조건)을 한다

검증 명령으로 판정할 수 없는 스펙·설계·문서에 한해 VERIFY 직전 [교차모델 수렴](references/evidence.md)을 적용합니다.
서로 다른 두 모델 패밀리가 같은 버전을 승인해야 합니다. 합의 실패·한도 도달·한쪽 부재는 stall로 주차합니다.

### 우선순위

```
Critical(보안) > High(버그/데이터 무결성) > Medium(구조/스코프) > Low(스타일)
```

후보 이슈의 기존 ID에 재현 근거·영향 범위·심각도·관측 빈도·우회 가능성을 연결합니다.
빈도는 관측 수/대상 수와 조건을 쓰며 자료가 없으면 `미확인`입니다. 같은 심각도에서는 빈도와
사용자 영향을 참고하되 빈도×심각도 점수로 보안·데이터 무결성 결함이나 필수 AC 실패를
제외하지 않습니다. 후순위 항목도 기존 로그에 이유를 남기며 별도 점수 장부를 만들지 않습니다.

### 재시도와 재평가 — 새 근거가 있을 때만 다음 시도

검증 실패에서는 원래 증상·요구사항과 관측값을 대조하고, 다음 시도가 무엇을 확인할지 먼저 정한다.
같은 출력을 얻기 위해 횟수를 채우지 않는다. 일시적 실패를 의심할 근거가 있을 때만 같은 검사를 재실행한다.

- 이슈별 재시도 상한은 **최대 3회**이며 더 작은 호출자·사용자 상한이 우선한다. 실행 ID·이슈 ID·이미 쓴 횟수를 로그에서 복원한다. 새 사이클·세션·작업자·모델로 바꾸어도 횟수와 전체 시간/턴 상한을 초기화하지 않는다.
- 근거가 부족하면 기존 예산 안에서 원인 분석이나 focused review로 접근을 재검토한다. 환경과 현재 권한이 허용하는 추론·모델 선택은 선택지이며 필수 통과 의식이 아니다.
- 다른 접근으로 수리·검증을 실행하면 같은 이슈의 남은 재시도를 사용한다. 소진된 항목에 검토·모델 전환을 이유로 추가 수리 횟수를 주지 않는다.
- 새 근거가 없거나 필요한 접근·예산이 없으면 시도한 내용, 차단 원인, 다음 판별 검사와 추천안을 [Owner Decision Brief](references/evidence.md#owner-decision-brief--주차-이슈-보고-규격)에 남기고 주차한다.

### 주차(PARK)

재현·원인 분석·허용된 수정과 테스트를 마친 뒤에도 진행할 수 없을 때만 로그에 `Parked:`를 남깁니다.
[주차 사유](references/evidence.md#주차park--막힌-이슈는-루프를-멈추지-못한다)는 검증 실패, 권한 경계, 외부 접근 부재, 제품 결정 중 하나입니다. 검증 실패라면 재시도 근거와 사용·잔여 예산도 적습니다.
주차한 이슈는 건너뛰고 다음 이슈로 갑니다. 전부 주차됐으면 이슈별 Brief로 보고합니다.

### 트립와이어 판정 — 계획이 정한 재검토 조건

스코프(또는 인자로 받은 planning_dir)의 `plan.md`에 `### 트립와이어`가 있으면, 매 사이클 LOG 단계에서 `구간`이 `구현 중`인
지표를 판정한다. 이슈를 하나씩 고치는 루프는 방향이 틀어져도 초록 테스트를 계속 쌓을 수 있다 — 계획 단계에서 정한 조건을
루프가 보지 않으면 막을 장치가 없다. 판정 절차·행동의 정본은 젭마인 `references/tripwire-guide.md`의 `## 구현 중 판정`이다.
plan.md에 트립와이어가 없으면 이 단계는 없다(지킬 전략 결정이 없으므로 루프가 새로 짓지 않는다).

- 지표 값은 계측 위치(`checklist-status.md`, `chronos-log.md`의 재시도·주차 기록, 위험 가정 섹션의 테스트·평가 출력)에서 읽는다.
- **계속 조건** → 다음 사이클. **초기 신호** → 계속하되 원인을 다음 FIND 후보로 올린다. 데이터가 모자라면 단계를 매기지 않고 `데이터 없음`으로 남긴다.
  루프가 단계를 낮추거나("다음 사이클에 고치면 오를 것") 결과를 본 뒤 조건 표의 선을 옮기지 않는다 — 재보정 값은 판정자(사람)가 확정한다.
- **수정 임계점·중단 검토 조건** → 남은 in-scope 이슈를 모두 `제품 결정` 사유로 주차한다(사유에 지표·값·단계를 적음).
  주차만 남았으므로 종료 조건 1로 최종 보고하고, Owner Decision Brief에 plan.md 행동 표의 할 일(다시 채점할 후보·범위 조정안 또는 `/athena --mode kill`)을 담는다.
  루프의 종료 방법을 새로 만들지 않는다.
- 초기 신호 이상이면 로그의 `Tripwire:` 줄과 함께 plan.md `#### 발동 기록`에 한 줄 덧붙인다. 그 절 밖은 고치지 않는다.

### 종료 조건 (검증 게이트)

**AI가 루프를 끝내는 방법은 딱 2가지:**

1. **진행할 수 있는 이슈가 없으면**: 모든 요구사항이 `proved`이고 정의된 검증 게이트가 PASS이면 `Chronos Complete`. 미증명 요구사항이 주차 상태로 남으면 `Chronos Blocked`와 이슈별 Owner Decision Brief를 출력한다. 주차는 성공이 아니므로 `<promise>`를 출력하지 않는다.
2. **완료 조건 달성** → 모든 요구사항의 `proved`와 검증 게이트 PASS 확인 후 `Chronos Complete` 및 설정된 `<promise>조건</promise>` 출력

보고 첫 줄에 해당 결과 하나만 쓴다. `Chronos Blocked`는 실행 종료 사유이며 AC 상태에 추가하지 않는다.
상한 소진은 엔진의 `exhausted`이며 미완 보고다. 네이티브 goal은 자체 차단·상한 정책을 따르므로 이 마커만으로 정지했다고 보장하지 않는다.

- 네이티브 goal은 자체 판정에 따라 이어갑니다. heartbeat는 검증된 완료 또는 전부 주차를 확인하고 보고한 뒤 중단합니다.
- 훅에서 완료 조건을 설정했으면 마지막 독립 줄(태그 앞)에 정확한 `<promise>조건</promise>`를 출력합니다. 조건이 없으면 첫 비어 있지 않은 줄에 `Chronos Complete`만 씁니다. `Chronos Blocked`는 첫 줄에서 미완 종료로 우선합니다. 미감지 시 재투입하며 반복 상한과 stale 2시간을 적용합니다.

### 금지 사항

- 훅·notify 전용 `loop-state.md`는 어떤 경로에서도 직접 읽기·수정·삭제하지 않습니다.
- 검증을 생략하거나 임의로 루프를 끝내지 않습니다. 수동 중단은 사용자가 goal 해제 또는 cancel-loop로 처리합니다.
- 대화형 질문, 주차 사유 생략, 전체 이슈 나열, 사이클 사이 대기, 추천만 남기고 중단하기를 금지합니다.
- 한 번에 한 이슈만 다루고 무관한 리팩터링이나 범위 밖 변경을 하지 않습니다.
- `docs/chronos/` 외의 상태/로그 파일 조작 금지 (예외: 완료 계약의 `checklist-status.md`, 트립와이어 판정의 plan.md `#### 발동 기록` 한 줄)

---

## 완료 계약 (Completion Contract) — 거짓 완료 방지

> Loop Library 028(completion-contract)에서 가져온 규율. `--completion-promise`가 "무엇으로 멈출지"라면,
> 완료 계약은 "완료를 어떻게 증명할지"를 착수 전에 고정해 부분 완료가 완료로 둔갑하는 것을 막는다.

### 착수 시 — 요구사항·증거 등록

루프 시작 시(Phase 0) `--completion-promise`를 **요구사항 목록 + 각각의 합격 증거**로 분해해 로그 상단에 등록한다.
각 요구사항에는 그것을 증명할 실행 가능한 증거(테스트 명령·관찰·산출물)를 1:1로 붙인다.
모르는 증거 방법은 발명하지 않고 "증거 방법 미정"으로 두되, 미정 항목이 남아 있으면 완료를 선언할 수 없다.

**설계 산출물에 완료 기준 계약이 있으면 그것을 쓴다.** 스코프(또는 인자로 받은 planning_dir)에 젭마인
섹션 AC 또는 `checklist.md`가 있으면 가이드의 `시작·재개·완료 전 대조`에 따라 현재 manifest와 집계본을 확인합니다. 누락된 유효 AC는 `missing`으로 복원하고 승인된 삭제는 집계에서 제외합니다. 상태는
`checklist-status.md` 장부에 기록한다(있으면 이어서 씀). 포세이돈·다이달로스와 같은 장부이므로 다른 하네스가
남긴 진행을 이어받을 수 있다. 형식·증거 규칙은 젭마인 `references/acceptance-checklist-guide.md`이고,
상태 어휘는 아래 4상태와 같다. 사이클의 FIND는 `contradicted` → `missing` → `weak` 순으로 AC를 고른다.

### 사이클마다 — 4상태 채점

매 사이클 종료 시 각 요구사항을 4상태 중 하나로 채점해 로그에 갱신한다:

| 상태 | 의미 |
|------|------|
| `proved` | 합격 증거가 현재 버전에서 재현됨 |
| `weak` | 증거가 있으나 불충분/오래됨 — 재확인 필요 |
| `missing` | 아직 증거 없음 |
| `contradicted` | 증거가 오히려 요구사항을 반증함 (최우선 FIND 대상) |

### 완료 판정

- **모든 요구사항이 `proved`일 때만** `<promise>` 출력 / `Chronos Complete` 선언이 허용된다.
- `weak`·`missing`·`contradicted`가 하나라도 남으면 완료가 아니다 — 해당 항목을 다음 사이클 FIND로 승격하거나, 막혔으면 주차(PARK)한다.
- **`--max-iterations` 소진은 `exhausted`(미완)로 보고하며 절대 success가 아니다.** 예산이 끝나도 미증명 요구사항이 있으면 거짓 promise를 출력하지 않고 최종 보고로 넘긴다.

---

## Phase 2: 최종 보고

[최종 보고와 Owner Decision Brief](references/evidence.md#phase-2-최종-보고)의 형식을 따릅니다.
Complete / Blocked / Exhausted 중 해당 결과와 근거, 남은 항목과 요구사항별 증거를 기록합니다.
주차한 이슈마다 진행 상황과 근거, 선택지별 손익, 추천과 이유를 남깁니다.
