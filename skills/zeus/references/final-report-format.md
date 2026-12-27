# Final Report Format — Zeus Phase 6

`docs/zeus/zeus-report.md` 생성 형식과 결과 판정 기준.

---

## 리포트 마크다운 형식

```markdown
# Zeus Report
- 보안 판단 — {해당 시 최종 감리·QA에서 확인한 범위와 미해결 ID·상태·조치}
- 입력: "{원본 설명}"
- 총 소요: {duration}
- 결과: SUCCESS / PARTIAL / BLOCKED / FAILED
- 이전 실행 아카이브: {docs/zeus/archive/YYYYMMDD-HHMMSS 또는 "첫 실행"}

## Phase 0: Description Parsing — ✅
- 산업군: {industry}
- 기술스택: {techStack}
- 기능: {features.length}개

## Phase 1: Planning — ✅ / ❌
- 섹션: N개, 에러: N건

## Phase 2: Implementation — ✅ / ❌
- 배정 방식: {agent-team 병렬 / 순차 / 메인 폴백, 전환 시 모두} · {활동 로그 경로}
- 섹션: N개, Wave: {적용 시 N개}
- 완료 기준: {checklist-status.md 경로}, M/N proved (XX%), {남은 AC ID}
- 생성 파일: N개

## Phase 3: Verification (argos) — ✅ / ⚠️
- 최종 등급: PASS / CONDITIONAL / FAIL
- 검증 항목: N개, 통과: N, 미통과: N
- 미해결 이슈/AC·미실행 범위: {ID, 심각도, 상태, 보고서·수리 이력 경로}

## Phase 4: Docker Setup — ✅ / ⚠️ 폴백
- 모드: {Docker / Dev Server}

## Phase 5: Testing — ✅ / ⚠️ 폴백 실행 / ❌
- QA 원본과 Step 7 결과: {실제 경로, 원래 QA ID와 관련 AC별 확인 범위}
- Minos 최종 등급: PASS / CONDITIONAL / FAIL
- 자동 테스트: 통과 N / 전체 N, 통과율 N% (미실행이면 NOT RUN)
- 탐색 QA: {P0/P1 및 P2/P3 미해결, 탐색 결과 경로}
- 미해결·미실행: {이슈/AC ID, 심각도, exhausted/blocked/NOT RUN/UNVERIFIED와 원인}
- 수리 이력: {기존 경로와 이슈별 할당/사용/남은 예산}; 확인 불가이면 UNVERIFIED

## 요구사항 → 증거
| Phase | 요구사항/AC | proved/weak/missing/contradicted | 실행 증거·미해결 범위 |
|-------|-------------|--------------------------------|-----------------------|
| ... | ... | ... | ... |

## Errors & Recovery
| Phase | Step | Error | Recovery |
|-------|------|-------|----------|
| ... | ... | ... | ... |

## Decision Ledger (Taste Decisions — 사후 결재)
> Zeus가 자동 결정했지만 사용자가 다르게 판단할 수 있는 항목들입니다.
> 질문을 사전에 하지 않는 대신 결재를 사후로 미룹니다 — 항목마다 되돌리는 법까지 기록해
> 모든 결정을 검토 가능하고 뒤집기 가능한 상태로 유지합니다.

| # | Phase | 결정 | 선택 | 근거 | 기각한 대안 | 되돌리는 법 |
|---|-------|------|------|------|-------------|-------------|
| 1 | ... | ... | ... | ... | ... | ... |

## Next Steps
- [ ] docs/zeus/zeus-report.md 검토
- [ ] Decision Ledger 검토 — 다르게 판단되는 항목은 "되돌리는 법"을 따라 변경
- [ ] 자동 생성 코드 리뷰
- [ ] git commit && push
- [ ] Phase 4 docker-deploy 내부 모듈 상태와 배포 산출물 검토
```

---

## 결과 판정 기준

> 판정은 자식 하네스의 **최종 등급과 현재 버전의 실행 증거**를 함께 보존한다.
> Phase를 계속 진행하거나 리포트를 작성해도 argos·minos의 실패·미검증은 남는다.

| 조건 | 결과 |
|------|------|
| Phase 1~5 증거 모두 proved + argos PASS + minos 최종 PASS + 필수 빌드·회귀검사 통과 | SUCCESS |
| 자식 CONDITIONAL/FAIL, 또는 일부 weak/missing/contradicted 증거가 남음 | PARTIAL — 최종 등급·실패와 미검증 범위를 각각 명기 |
| 상태 충돌·필수 접근/전제 부재로 남은 작업을 진행할 수 없음 | BLOCKED — 원인·보존한 상태·재개 조건 명기 |
| docker-deploy 카탈로그 행/경로/필수 reference 로드 실패 | PARTIAL 이하 — Phase 4 `weak`, dev-server 폴백과 `BLOCKED` 사유 명기 |
| FATAL 에러로 중단 | FAILED |

**Phase 5 증거 채점:** minos PASS이고 필수 범위의 현재 증거가 있으면 `proved`, CONDITIONAL이면
`weak`, 확인된 실패가 있으면 `contradicted`다. 필수 검증 미완료로 인한 FAIL은 `weak`와
`NOT RUN`/`UNVERIFIED` 원인을 기록한다. 실행 증거 자체가 없으면 `missing`이다. 확인된 실패와
미실행이 함께 있으면 둘 다 기록하고 `contradicted`를 유지한다. 이 채점은 minos의 최종 FAIL을
CONDITIONAL로 바꾸는 규칙이 아니다.

자동 테스트 100%도 탐색 QA 실패, 필수 미실행, 기존 fixme나 소진 이슈를 지우지 못한다.
통과율 임계치를 낮추거나 자식 등급을 자동 승인해 SUCCESS로 올리지 않는다. 통과/전체 수치는
실제로 실행한 결과에서만 가져온다. 완료 promise는 SUCCESS일 때만 출력한다.

---

## Phase 6 진입 조건 (필수 체크)

Phase 6 시작 전 아래를 확인한다. `없으면`의 후속 실행은 원래 자식 예산과 필수 전제가 남아 있는 경우에만 수행한다.

| # | 증거 | 없으면 |
|---|------|--------|
| 1 | 현재 실행의 `artifacts.plan`과 [Phase 1 → 2 전환 조건](phase-transitions.md#phase-1--phase-2-planning--implementation)의 `SECTION_MANIFEST` 전체·Step 23 대조 결과 | 같은 실행의 원본을 복원하고 누락·무효 부분만 보완 |
| 2 | `zeus-log.md`에 agent-team 실행 기록(배정 방식 포함)과 `checklist-status.md`의 proved 비율·남은 AC ID | 기존 활동 로그와 장부에서 복원 후 미완료 AC만 Phase 2 재개 |
| 3 | `zeus-log.md`에 argos 실행 기록(최소 정적 분석) | Phase 3 실행 |
| 4 | `zeus-log.md`에 서버 실행 시도 기록 | Phase 4 실행 |
| 5 | minos 실행 시도와 Step 7 결과: 최종 등급·자동 테스트 수치 또는 NOT RUN·탐색 QA·미해결/미실행 범위 | 남은 예산 안에서 Phase 5 재개; 실행 불가이면 그 결과를 기록 |

원문에서 도출한 반례를 기존 AC·QA별로 대조한다. 제한 단위·변환 시점·실행 환경을 뒤바꾸면 결과가 달라져야 하는데 같은 결과가 나왔거나 관찰하지 못했다면 해당 판정과 근거를 다시 확인한다. 실행된 실패는 `contradicted`, 근거가 없는 필수 검사는 `missing`으로 보존한다.

교차 리뷰나 Minos Healer가 감리 후 구현을 변경하면 기존 PASS의 대상 버전과 최종 변경분을 비교한다. 영향받은 AC·감리 항목·실행 환경·QA ID만 원래 예산 안에서 다시 확인한다. 구현 리더가 장부에 반영하고 해당 단계의 최종 판정과 증거 경로를 갱신한다. 영향 범위를 확정할 수 없거나 재확인하지 못하면 해당 근거를 `UNVERIFIED`로 남기며 SUCCESS를 금지한다.

구현 경로가 바뀌어도 유효한 완료 증거를 재사용한다. 다른 경로의 로그가 없다는 이유로 구현을 반복하지 않는다.
Phase 5는 [같은 계획의 QA 원본](phase-transitions.md#산출물-경로)과 Step 7의 실제 결과를 QA ID·관련 AC별로 대조한다.
필수 또는 P0/P1 항목이 결과에서 빠졌으면 누락분을 확인하고, 검증 불가 시 Minos Step 7의
`FAIL — 검증 미완료` 기준을 적용한다. Minos 자체가 미실행이면 `NOT RUN`이다.
기존 보고서의 PASS와 대조 결과가 다르면 둘 다 남긴다. 누락이 해소되기 전에는 Phase 5를 `proved`로 채점하거나 SUCCESS로 판정하지 않는다.

**누락 증거를 채울 수 있는 독립 작업과 원래 예산이 남아 있으면 먼저 실행한다.** 더 진행할 수
없으면 초기 상태 충돌이나 필수 접근 부재처럼 Phase 0~5가 시작되지 않았어도
`PARTIAL`/`BLOCKED`/`FAILED` 종결 보고를 허용한다. 실행한 범위와 `NOT RUN`/`UNVERIFIED` 범위,
실제 소진/차단 사유, 이슈/AC ID와 할당·사용 예산의 기존 출처, 재개 조건을 적는다. 예산을
확인할 수 없으면 `UNVERIFIED`로 남기며 보고 근거를 만들려고 수리를 재시작하지 않는다.

미실행 Phase의 체크 표시·완료 상태·테스트 수치·자식 최종 등급을 만들어내지 않는다.
Minos Step 7이 실제 최종 FAIL을 반환했으면 그대로 보존하고, Minos 자체가 실행되지 않았으면
등급도 `NOT RUN`이다. 실행 증거 없는 Phase는 `missing`이며 종결 보고가 SUCCESS의 근거가 되지 않는다.
상태 충돌 시 두 원본을 보존하고, 기존 보고서도 안전하게 갱신할 수 없거나 쓰기 권한이 없으면
파일 덮어쓰기 대신 최종 응답으로 동일한 미완료 보고를 전달한다.

자동 재개 해제는 [SKILL.md의 비성공 종료 규칙](../SKILL.md#비성공-종료와-자동-재개-해제)을 따른다.
컨텍스트 부족만으로는 종결하지 않는다. 안전하게 쓸 수 있는 `zeus-state.json`에 실제 다음 누락
Phase를 저장하고 핸드오프하며, 기존 증거·자식 예산을 유지한다.

## 최종 상태와 호출자 확인

보고 전 `--pre-report`는 현재 계획의 필수 파일과 섹션 목록, AC 원본·집계·증거 장부,
Phase 1~5의 증거와 자식 등급을 읽는다. `READY_FOR_REPORT`는 해당 구조의 대조가 끝났다는 뜻이다.
입력·기대 결과·실측값과 원문 의미의 대조는 계속 필요하다. 실패 시 보고 자체를 막지 않고
원인을 기록한다. 실행 결과나 계획을 검사기 형식에 맞춰 임의로 변경하지 않는다.

**보고 전 보완 절차**

1. `UNVERIFIED`의 `issues`가 있으면 `target`(파일·단계·상태 필드), `code`, 해당 시 `ac`를 확인한다.
   먼저 현재 계획과 섹션 목록을 확정한다. 섹션의 `## Acceptance Criteria`가 기준이다.
2. `missing-ac`·`duplicate-ac`·`unknown-ac`는 섹션, 집계, 증거 장부와 QA의 `관련 AC`를 대조한다.
   표와 본문에 같은 연결이 반복되면 양쪽을 확인한다. 실제 시나리오와 원문에 맞는 ID를 복원한다.
   참조를 지우거나 다른 ID를 만들어 검사를 통과시키지 않는다. 집계 변경은 설계의 원래 절차를 따른다.
3. `unproved`나 단계·등급 문제는 같은 버전의 입력·기대값·실측값을 확인한다. 비고가 `재검증 대기:`로 시작하면
   기존 `proved`도 미검증이다. 젭마인 `references/acceptance-checklist-guide.md`의 **구현 중 추가된 검사**를 적용한다. 남은 예산과 권한으로
   필요한 검사만 다시 실행한다. 증거가 없으면 `proved`나 `PASS`를 적지 않는다.
4. 보완을 저장한 뒤 동일한 `--pre-report`를 다시 실행한다. 기존 로그에 지적 사항과 조치·근거,
   재검사 결과를 남긴다. 변화가 없거나 증거·예산이 부족하면 반복을 멈추고 미해결 사유를 보고한다.

검사기는 명시된 ID의 존재와 증거 칸, 도면 인덱스의 파일명을 확인한다. 별도 QA가 없는 AC도 허용한다.
실재하는 다른 ID로 잘못 연결한 경우와 근거 본문이 원문 조건을 실제로 충족하는지는 직접 확인한다.

Zeus는 기존 `zeus-state.json`에 최종 판정 `outcome`을 기록한다. Phase 1~5는 각각 `status`와
`evidence`를 보존하고 감리와 QA의 최종 등급은 `phases.verification.result.grade`와
`phases.testing.result.grade`에 적는다. 결과에 남긴 기존 경로·이력은 유지한다. 보고서 작성이
끝난 경우에만 `phases.report.status`를 `completed`로 바꾼다. 보고서와 로그에 같은 결론을 적는다.

비대화식 호출자는 **해당 호출**의 종료 코드와 표준 오류, 최종 이벤트를 함께 본다.
Antigravity의 `auto-denied`와 Grok의 `permission_cancelled`는 코드 0으로도 끝난다.
취소된 호출은 차단으로 남기고 이후 호출은 별도로 판정한다. 이전 보고서를 재사용하지 않는다.
권한을 일괄 해제하지 말고 허용된 파일 도구와 개별 명령으로 실행 가능한 범위를 확인한다.

호출자가 독립 검사를 수행한 경우 Node.js로 아래 도우미를 실행할 수 있다.

```sh
node "<module_root>/scripts/check-run.js" "<project_root>" < observation.json
```

표준 입력은 호출자가 구성한 JSON 객체다. 원문 로그를 파일로 남길 필요 없이 파이프로도 전달할 수 있다.

| 필드 | 입력 |
|---|---|
| `startedAt`, `exitCode`, `stderr` | 프로세스 시작의 ISO 시각, 숫자 종료 코드, 권한 진단을 포함한 표준 오류 문자열 |
| `events` | 현재 호출의 권한·종료 이벤트 배열. 해당 이벤트가 없는 실행은 빈 배열 |
| `checks` | 호출자가 실행한 필수 독립 검사 전부를 담은 배열. 각 항목의 `name`과 `status`(PASS, FAIL 또는 미검증 사유)를 전달 |
| `files` | 독립 검사에 사용한 원문·구현·테스트·실행 설정의 프로젝트 상대경로를 키로, **검사 때의** SHA-256 소문자 16진 해시를 값으로 갖는 객체 |

스킬 읽기까지 검증하는 호출자는 `check-run.js --require-skill-reads "<project_root>"`를 사용한다.
기존 `checks`에 `skill-read:argos`와 `skill-read:minos`를 각각 넣고 제품 독립 검사도 유지한다.
호출자는 해당 실행의 도구 결과에서 해석된 각 `SKILL.md`의 본문을 성공적으로 읽었는지 확인한다.
이름이나 경로 언급, 읽기 시도, 모델의 자체 보고만으로는 PASS를 주지 않는다. 관측이 불충분하면
`UNVERIFIED`를 전달한다. 검사기는 이 두 판정과 제품 검사 중 하나라도 빠지면 검증 완료를 인정하지 않는다.
기본 모드와 `--pre-report`는 스킬 읽기를 인증하지 않는다.

검사기는 입력·상태·로그·보고서의 시점과 필수 경로, 등급 및 파일 해시를 읽기 전용으로 대조한다.
`VERIFIED`일 때만 종료 코드 0이다. 취소·실패·반례 불일치·근거 부족은 각각
`BLOCKED`, `FAILED`, `CONTRADICTED`, `UNVERIFIED`로 구분한다. 이 결과는 제공한 관찰 범위에
한정된다. 원문 해석, 검사 대상 선정과 실제 실행, 보고서 본문 대조는 호출자가 담당한다.
기존 실행에 필드가 없으면 원래 증거를 직접 확인한다. 검사에 맞추려고 등급이나 실행 이력을 만들지 않는다.
