# Chronos 검증, 로그와 보고 형식

### 점수형 완료 조건 (예: "90점 이상") — 반드시 promise로

품질 점수(ui-ux-auditor 총점, argos 판정, skill-judge 점수 등)는 검증 게이트 자동 감지(0-2)에 **잡히지 않습니다.**
promise에 넣지 않으면 종료 조건 1("할 게 없으면 종료")이 도구 신호(테스트/린트/타입체크) 초록 기준으로 발동해,
점수가 목표 미달이어도 **정당하게** 종료합니다 — "루프가 중간에 멈췄다"의 흔한 원인입니다.

점수 게이트는 3요소를 갖춰야 유효합니다 (goal 목표문·heartbeat 재진입 프롬프트에 그대로 주입):

1. **측정 가능한 임계값** — "ui-ux-auditor 총점 90 이상"
2. **측정 방법** — 어떤 내부 모듈/명령이 점수를 내는지: "매 사이클 종료 시 ui-ux-auditor 계약 수행"
3. **결과를 대화에 출력** — Claude `/goal` 평가자는 명령을 실행하지 않고 **대화 출력만** 봅니다. 점수를 출력하지 않으면 판정 불가

등록된 점수 게이트는 [완료 계약](../SKILL.md#완료-계약-completion-contract--거짓-완료-방지)의 요구사항이 되어,
점수 미달은 `missing`/`weak`로 남아 "할 게 없음" 종료를 막고 다음 사이클 FIND("점수 갭 원인")로 승격됩니다.

---

### 검증 게이트가 없는 산출물 — 교차모델 수렴 (034, 선별적)

대부분의 사이클은 검증 게이트(테스트 명령)가 결정론적으로 PASS/FAIL을 가른다 — 이 경우 다른 모델을 부르지 않는다(느리고 새 신호가 없다).
그러나 산출물이 **스펙·설계·문서처럼 실행 테스트로 판정할 수 없는** 경우에 한해, VERIFY를 Loop Library 034(multi-LLM convergence)로 대체한다:

- 서로 다른 두 모델 패밀리(예: Claude + Codex 또는 Antigravity의 Gemini 모델)가 **동일 버전**을 변경 없이 승인할 때까지 bounded 반복(기본 N=2라운드).
- 한 라운드에서 수정이 생기면 양쪽이 새 버전을 다시 본다. **옛 버전의 깨끗한 리뷰를 새 버전 승인으로 간주하지 않는다.**
- 반복 불일치(oscillation)·라운드 한도 도달·한쪽 패밀리 부재는 합의가 아니라 **stall**로 보고하고, 해당 이슈를 주차(PARK)한다.
- 한 패밀리만 가용하면 single-model review로 라벨하고 consensus를 주장하지 않는다.

**비용 규율:** 교차모델은 테스트 불가 산출물에만, 사이클 종료 직전 1회만 적용한다. **코드+테스트가 있는 사이클의 구현 게이트(VERIFY)에는 적용하지 않는다** — 그 자리는 테스트 명령이 결정론적으로 판정한다.

### 주차(PARK) — 막힌 이슈는 루프를 멈추지 못한다

이슈 하나가 막혔다고 루프 전체가 서면 안 된다. 아래 사유에 해당하면 그 이슈를 주차하고 즉시 다음 이슈로 넘어간다:

| 주차 사유 | 예 |
|----------|---|
| 검증 실패 | 근거 있는 재시도 후에도 실패하거나, 새 근거/남은 재시도 예산이 없음 |
| 권한 경계 | 부여받지 않은 권한 필요 — 푸시/머지/배포/파괴적 변경/scope 밖 수정 |
| 외부 접근 부재 | 자격증명, 실계정, 외부 서비스, 수동 조작 필요 |
| 제품 결정 | 코드만으로 정해지지 않는 방향 선택 — 합리적인 사람이 다르게 고를 수 있는 문제 |

주차 규칙:

- **주차 전에 갈 수 있는 데까지 간다.** 재현, 원인 분석, 권한 안에서 가능한 수정과 테스트까지 끝내고,
  정확히 무엇이 막혔는지를 남긴다. 날것의 이슈를 그대로 주차하는 것은 금지.
- 주차는 로그에 `Parked:` 항목으로 기록하고, 이후 FIND는 주차된 이슈를 다시 선택하지 않는다.
- "막혔다"는 선언은 위 표의 사유 중 하나를 명시해야 유효하다. **사유 없는 주차는 회피로 간주한다.**
- 검증 실패 주차에는 [재시도와 재평가](../SKILL.md#재시도와-재평가--새-근거가-있을-때만-다음-시도)의 근거와 사용/남은 예산을 남긴다. 모델 상향이나 동일 재실행을 형식적으로 요구하지 않는다.
- 남은 이슈가 전부 주차 상태면 루프를 끝낼 수 있다 — 단, 최종 보고에서 주차 이슈마다
  [Owner Decision Brief](#owner-decision-brief--주차-이슈-보고-규격)를 작성해야 한다.

### 로그 기록

```bash
# 첫 사이클 전 초기화 (Gate/Promise까지 기록 — heartbeat 재진입 발화가 컨텍스트 없이 복원하는 기준)
mkdir -p docs/chronos
echo '# Chronos Log' > docs/chronos/chronos-log.md
echo "Started: $(date -Iseconds)" >> docs/chronos/chronos-log.md
echo 'Engine: {네이티브 /goal | /loop 심장박동 | 훅·notify | 직접}' >> docs/chronos/chronos-log.md
echo 'Scope: {스코프}' >> docs/chronos/chronos-log.md
echo 'Gate: {검증 게이트 명령}' >> docs/chronos/chronos-log.md
echo 'Promise: {완료 조건 — 없으면 "작업 소진 시 종료"}' >> docs/chronos/chronos-log.md
echo 'Tripwires: {plan.md의 구현 중 지표 ID — 없으면 "NOT APPLICABLE"}' >> docs/chronos/chronos-log.md

# 매 사이클
echo '── Cycle N ──────────────────────────' >> docs/chronos/chronos-log.md
echo 'Issue: ...' >> docs/chronos/chronos-log.md
echo 'Fix:   ...' >> docs/chronos/chronos-log.md
echo 'Verify: ... → PASS' >> docs/chronos/chronos-log.md
echo 'Tripwire: {지표}={값} → {계속|초기 신호|수정|중단 검토}' >> docs/chronos/chronos-log.md  # 트립와이어가 있을 때만
echo '────────────────────────────────────────' >> docs/chronos/chronos-log.md

# 주차 발생 시 (사유는 주차 표의 4가지 중 하나)
echo 'Parked: {이슈} — 사유: {검증 실패|권한 경계|외부 접근 부재|제품 결정} — 진행 상태: {어디까지 갔는지}' >> docs/chronos/chronos-log.md
```

## Phase 2: 최종 보고

```
══ Chronos {Complete | Blocked | Exhausted} ══
Result: {complete | blocked | exhausted} — {완료 근거 또는 중단 사유}
Engine: {네이티브 /goal | /loop 심장박동 | 훅·notify | 직접}
Total cycles: {N}
Iterations: {N} (엔진 재투입 횟수)
Fixed: {N}건
Parked: {N}건
Remaining: {N}건
Tripwires: {마지막 판정 — 지표별 단계 | NOT APPLICABLE}

Fixed Issues:
  ✅ {이슈} ({파일})

Parked Issues: (항목마다 아래 Owner Decision Brief 규격으로 작성)
  ⚠️ {이슈} — 사유: {주차 표의 4가지 중 하나}

Remaining:
  ℹ️ {이슈} — 사유: {왜}

Requirement → Evidence (완료 계약 마감):
  {요구사항} — {proved|weak|missing|contradicted} — 증거: {실제 테스트 출력/관찰}
═══════════════════════════════════════
```

### Owner Decision Brief — 주차 이슈 보고 규격

주차된 이슈를 한 줄 사유로 끝내지 않는다. 결정을 요청하려면 먼저 그 일을 결재 가능한 상태까지 끌고 와야 한다.
항목마다 아래 6개 필드를 채운다:

| 필드 | 내용 |
|------|------|
| 무엇 | 파일/이슈 위치 + 쉬운 말 설명 — 무엇이 바뀌고 누가 영향을 받는지 |
| 왜 지금 | 이 결정이 지금 필요한 이유 |
| 증거 | 어디까지 끌고 갔는지 — 재현 결과, 시도한 수정, 실제 테스트 출력. 검증 실패 주차면 가설·재평가 결과와 사용/남은 재시도 예산 포함 |
| 트레이드오프 | 선택지별 득실과 남은 리스크 |
| 추천 | 크로노스의 추천과 근거. **추천은 의무다 — 기술 분석을 사용자에게 떠넘기지 않는다** |
| 선택지 | 사용자가 할 수 있는 정확한 행동 — 예: 권한 부여, 추천대로 진행 승인, 이슈 폐기 |

사용자의 일은 4지선다다: 추천대로 승인 / 반려 / 정확히 하나의 접근 권한 부여 / 문서화된 대안 중 택일.
날것의 이슈를 들고 와서 "이거 어떻게 할까요?"라고 묻는 것은 규칙 위반이다.
