# Wave Executor

Wave별 teammate 조율 및 실행 프로토콜.

## Wave 실행 사이클

```
Wave 1: [section-01, section-02, section-03] ──→ 병렬 실행
                                                    │
                                              실행 결과 검증·소비 의존성 확인
                                                    │
Wave 2: [section-04, section-05] ──────────────→ 병렬 실행
                                                    │
                                              실행 결과 검증·소비 의존성 확인
                                                    │
Wave 3: [section-06] ─────────────────────────→ 순차 실행
```

## 실행 절차

### 1. Wave 시작 전 검증

```
for each task in wave:
  - blockedBy 대상이 실제 존재하고, 해당 결과와 후속 소비 계약이 검증됐는지 확인
  - 누락·미완료·검증 실패 → 해당 소비자만 BLOCKED로 남기고 독립 작업은 계속
  - 완료 표시만으로 의존성을 해소하지 않음; verification-protocol.md의 후속 Wave 소비 경계 확인 적용
```

### 2. Teammate 생성 및 지시

각 Task에 대해 teammate에게 자연어로 지시:

선행 계약이 확인되어 실행 가능한 Task만 배정한다. BLOCKED Task에는 작업자를 만들지 않는다.

```
"Section NN: {name}을 구현해줘.

먼저 Task #{taskId}를 TaskGet으로 읽어서 상세 내용을 확인해.
description의 섹션·참조 절대경로를 직접 읽고 AC·필수 제약을 확인해.
파일 접근이 불가능하면 누락 입력을 Lead에게 반환해.

담당 파일:
- src/core/foundation.ts
- src/core/types.ts
- tests/core/foundation.test.ts

📐 프로세스 도면: {diagram_path} (노드: {node_ids})
  - 해당 .mmd 파일을 Read로 읽고, 담당 노드의 로직을 구현해.
  - 분기(decision) 노드는 모든 경로(Yes/No/에러)를 빠짐없이 구현해.
  (도면이 없는 섹션이면 이 블록 생략)

⚠️ 규칙:
1. 위 파일만 생성/수정할 것
2. 다른 teammate의 파일은 절대 수정 금지
3. 기능별 검증에 따라 새 분기·예외 발견 시 테스트 계획부터 갱신하고 테스트를 함께 보완. 기능 완료 시 관련 검사·영향 회귀의 증거를 Lead에게 반환. Task 상태 갱신과 완료 판정은 Lead가 담당
4. 문제가 있으면 Lead에게 메시지로 보고 (SendMessage 사용 시 반드시 summary 파라미터 포함)
5. 완료 시 Lead에게 다음만 반환할 것
   - 변경 파일
   - 실행한 테스트와 결과
   - 담당 AC별 ID | 증거(계획에 추가한 조건·검사와 미실행 사유 포함) | 상태 제안
   - 계획 이탈과 이유
   - 남은 위험

Lead만 conversations/{YYYY-MM-DD}-team-poseidon.md에 activity log를 기록한다.
여러 작업자가 같은 로그 파일을 동시에 수정하지 않는다.

선행 섹션 결과:
{선행 섹션에서 생성된 파일 목록 + 주요 인터페이스/타입 요약}
"
```

### 3. Teammate 수 관리

- Lead가 독립적으로 완료·검증할 작업 묶음을 정하고, 현재 런타임의 가용 슬롯과 기존 시간·비용 예산 안에서 작업자 수를 정합니다.
- 관련 섹션은 같은 작업자가 이어받고, 작업이 하나뿐이면 한 작업자에게 배정합니다. 섹션별 AC·파일 소유권·선행 의존성과 Wave 검증은 그대로 유지합니다.
- 병렬 이득이 없거나 슬롯이 부족하면 순차 배정 또는 sub-wave로 실행합니다. 작업자는 추가 작업자를 만들지 않고 분할이 필요하면 Lead에게 요청합니다.

### 4. 모니터링 루프

```
while (실행 중 Task가 있거나, 선행 계약이 확인된 미배정 Task가 있음):
  1. 현재 런타임의 task/agent 상태 확인
  2. 각 Task 상태 확인:
     - in_progress: 새 출력이나 상태 전이가 있으면 계속 대기
     - 완료 보고 수신: 반환 보고와 실제 파일·AC별 테스트 증거를 대조한 뒤 Lead가 Task 상태 갱신
     - BLOCKED: 원인과 해제 조건을 장부에 유지하고 대기 대상에서 제외
     - 장시간 상태 변화 없음:
       a. 담당 파일과 실행 로그에서 부분 진행 여부 확인
       b. 작업자에게 상태 요청 또는 현재 interrupt 기능으로 중단
       c. 범위를 줄여 새 작업자에게 1회 재위임
  3. permission mode나 sandbox를 자동 완화하지 않음
  4. 결과 검증 후 준비된 독립 Task를 배정; Wave 번호만으로 실행을 막지 않음
실행 가능한 Task가 더 없으면 루프 종료. 남은 BLOCKED는 완료로 바꾸지 않고 미완료 보고.
```

### 5. Wave 결과 처리

작업자 결과를 수집하면:

1. **결과 수집**: 각 섹션에서 생성/수정된 파일 목록 확인
2. **Wave 게이트**: [verification-protocol.md](verification-protocol.md)의 후속 Wave 소비 경계 확인과 [SKILL.md](../SKILL.md) Step 5A 트립와이어 판정을 수행. 의존성이 풀린 작업만 배정하고, 최종 전체 코드 리뷰는 모든 Wave 이후 Step 5에서 한 번 수행합니다.
3. **선행 컨텍스트 준비**: 다음 Wave의 teammate에게 전달할 정보 구성
   - 이번 Wave에서 생성된 파일 경로
   - 소비자가 사용할 export/interface/type의 실제 계약과 관련 검증 증거
4. **로그 출력**:
   ```
   Wave {N} 결과: {M}개 섹션 성공, {B}개 BLOCKED
   생성된 파일: {file_count}개
   다음 Wave: {next_wave_sections}
   ```
5. **컨텍스트 체크 (Wave 전환 시 필수)**:
   - 남은 Wave 수 대비 현재 대화 길이를 판단
   - Wave 전환·수정 재시도·압축 전에는 같은 activity log의 실행 식별, task/worker 상태, 검증 증거 위치, 남은 재시도와 다음 행동을 갱신
   - 압축 후에는 [verification-protocol.md](verification-protocol.md)의 재개 절차로 현재 런타임 작업을 이어감. 압축됐다는 이유만으로 작업자를 종료하거나 완료 작업을 재생성하지 않음
   - 실제 새 세션 인계가 필요하면 진행 중 작업을 정상 중단하고 같은 로그의 절대경로와 실행 ID를 핸드오프에 연결. 제우스가 관리 중인 경우에만 기존 `zeus-state.json`도 갱신
   - 여유가 있고 Wave 게이트의 계속 조건을 만족하면 다음 Wave로 진행

## 선행 섹션 컨텍스트 전달

Wave 2+ 실행 시, 선행 섹션의 결과를 teammate에게 전달:

```markdown
## 선행 섹션 결과

### section-01-foundation (완료)
생성된 파일:
- src/core/foundation.ts — BaseModule class, init() function
- src/core/types.ts — AppConfig interface, ModuleStatus enum

### section-02-config (완료)
생성된 파일:
- src/config/index.ts — loadConfig(), validateConfig()
- src/config/defaults.ts — DEFAULT_CONFIG object
```

**핵심**: 전체 파일 내용이 아닌 **파일 경로 + 주요 export 요약**만 전달 (컨텍스트 효율)

## 실패 처리

Lead는 실패 명령·출력·부분 변경을 확인해 구현 결함과 환경·실행 방식 문제를 구분한다.
문맥·작업 분할·도구 순서의 변경이 필요하면 젭마인 `references/execution-adjustment.md`를 읽는다. 아래 재위임도 같은 태스크의
기존 재시도 상한에 포함하며, 작업자 교체·범위 축소로 횟수를 초기화하지 않는다.

| 상황 | 대응 |
|------|------|
| teammate의 진행·완료 보고가 멈춤 | 담당 파일·테스트·상태 전이 확인 → 상태 요청 또는 interrupt → 필요하면 범위를 줄여 1회 재위임 |
| teammate 에러 발생 | 에러와 부분 변경 확인 → 같은 담당자에게 후속 수정 배정. 역할·컨텍스트 문제로 교체가 필요하면 같은 소유 범위로 1회 재위임 |
| 재시도 후에도 실패 | 남은 동일 실패 예산이 있으면 메인 순차 실행, 소진했으면 추가 실행 없이 미완료 보고 |
| 파일 충돌 감지 | Lead가 소유권 기준점 대비 변경 목록(verification-protocol.md 3단계)으로 확인 → merge 또는 사용자 판단 요청 |
| Wave 전체 실패 | 실패 결과에 의존하는 작업은 BLOCKED. 다른 준비된 독립 작업은 계속; 실행 가능한 작업이 없거나 공통 안전 조건이 깨졌으면 정상 중단 후 미완료 보고 |
| 작업 완료 또는 중단 | 실행 중 작업자만 정상 종료/interrupt하고 런타임 상태 디렉터리는 수동 삭제하지 않음 |

## CLI별 실행 형식

위 사이클은 Claude(Agent Teams) 기준. 다른 CLI는 같은 사이클을 아래 도구로 수행한다:

| CLI | 읽기 전용 역할 | 구현 역할 | 모니터링·정리 |
|-----|----------------|-----------|----------------|
| **Claude** | `Explore` | `general-purpose`; Agent Teams 활성 시 named background `Agent` | shared task list/`SendMessage`; 실행 중 teammate만 shutdown, implicit team은 자동 정리 |
| **Codex** | `explorer` | `worker` (`default` 폴백) | 현재 `wait_agent`·`send_message`·`interrupt_agent` 계열 도구 |
| **Antigravity** | `research` | 메인 또는 쓰기 도구를 명시한 사용자 정의 서브에이전트 | 호출 반환을 검증; 별도 팀 정리 없음 |
| **Grok** | `explore` | `general-purpose` | 호출 반환을 검증; 별도 팀 정리 없음 |

**Antigravity/Grok 공통 주의:**
- 중간 개입 채널이 없다 (fire-and-return). 지시 프롬프트에 완료 기준·담당 파일·소유권 규칙을 빠짐없이 담을 것.
- 반환 요약을 그대로 믿지 말 것 — 담당 파일 실존(Glob/Read)과 Acceptance Criteria 대조로 교차 검증.
- 실패 시 재위임 1회 → 그래도 실패면 Lead가 직접 서브태스크 분해 또는 사용자 보고.

## Lead 전용 조율

Lead는 다음 경계를 지킵니다.

```
Lead 역할:
  ✅ Task 생성/관리
  ✅ teammate 지시/모니터링
  ✅ Wave 전환 결정
  ✅ 결과 검증
  ❌ 정상 위임 경로에서 작업자 대신 구현하거나 같은 파일을 동시에 수정

Teammate 역할:
  ✅ 코드 작성
  ✅ 파일 생성/수정
  ✅ 변경 파일·AC별 검증 증거·남은 문제 반환
  ❌ 다른 teammate 파일 수정
```

위 역할 구분은 정상 위임 경로에 적용합니다. 위임 불가·실패 시 상위 SKILL.md에 명시된
메인 순차 폴백은 예외이며, 같은 소유권·검증·남은 재시도 상한을 지킵니다.
