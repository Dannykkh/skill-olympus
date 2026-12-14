#!/bin/bash
# setup-loop.sh — Chronos 강제 루프 시작
# 상태 파일을 생성하고, Stop 훅(loop-stop.sh)이 세션 종료를 가로채게 함

set -euo pipefail

PROMPT_PARTS=()
MAX_ITERATIONS=50
COMPLETION_PROMISE="null"
GOAL_MODE=false
RUNTIME=""

while [[ $# -gt 0 ]]; do
    case $1 in
        -h|--help)
            cat << 'HELP_EOF'
Chronos Loop — AI가 반복하며 작업을 완성합니다

사용법:
  /chronos 할일 [옵션]

옵션:
  --max-iterations <횟수>         최대 반복 횟수 (기본: 50, 0=무제한)
  --completion-promise '<조건>'   완료 조건 (여러 단어면 따옴표로 감싸세요)
  --runtime <CLI>                claude, codex, antigravity 중 하나
  --goal-mode                    현재 CLI에서 이 세션의 폴백 상태만 정리
  -h, --help                     도움말

예시:
  /chronos TODO API 만들어줘 --completion-promise '모든 테스트 통과' --max-iterations 20
  /chronos --max-iterations 10 인증 버그 고쳐줘
  /chronos 캐시 레이어 리팩토링해줘

중단:
  bash skills/auto-continue-loop/scripts/cancel-loop.sh
  (Windows) pwsh -File skills/auto-continue-loop/scripts/cancel-loop.ps1
HELP_EOF
            exit 0
            ;;
        --max-iterations)
            if [[ -z "${2:-}" ]] || ! [[ "$2" =~ ^[0-9]+$ ]]; then
                echo "max-iterations에는 숫자를 넣어주세요. (예: --max-iterations 20)" >&2
                exit 1
            fi
            MAX_ITERATIONS="$2"
            shift 2
            ;;
        --completion-promise)
            if [[ -z "${2:-}" ]]; then
                echo "completion-promise에 완료 조건을 넣어주세요. (예: --completion-promise '모든 테스트 통과')" >&2
                exit 1
            fi
            COMPLETION_PROMISE="$2"
            shift 2
            ;;
        --goal-mode)
            GOAL_MODE=true
            shift
            ;;
        --runtime)
            case "${2:-}" in
                claude|codex|antigravity) RUNTIME="$2" ;;
                *) echo "runtime은 claude, codex, antigravity 중 하나여야 합니다." >&2; exit 1 ;;
            esac
            shift 2
            ;;
        *)
            PROMPT_PARTS+=("$1")
            shift
            ;;
    esac
done

PROMPT="${PROMPT_PARTS[*]}"

if [[ -z "$RUNTIME" ]]; then
    if [[ -n "${CODEX_THREAD_ID:-}" ]]; then
        RUNTIME=codex
    elif [[ -n "${ANTIGRAVITY_CONVERSATION_ID:-}" && -z "${CLAUDE_CODE_SESSION_ID:-}" ]]; then
        RUNTIME=antigravity
    else
        RUNTIME=claude
    fi
fi
case "$RUNTIME" in
    claude) STATE_DIR=".claude"; CURRENT_SESSION="${CLAUDE_CODE_SESSION_ID:-}" ;;
    codex) STATE_DIR=".codex"; CURRENT_SESSION="${CODEX_THREAD_ID:-}" ;;
    antigravity) STATE_DIR=".chronos"; CURRENT_SESSION="${ANTIGRAVITY_CONVERSATION_ID:-}" ;;
esac
STATE_FILE="$STATE_DIR/loop-state.md"

if [ "$GOAL_MODE" = true ]; then
    echo "Chronos goal 모드: 네이티브 /goal이 Stop 게이트를 담당합니다."
    [[ -f "$STATE_FILE" ]] || exit 0
    # 프롬프트 본문의 session_id는 소유권 근거가 아니다. 불완전한 헤더도 보존한다.
    if ! owner=$(awk '
        { sub(/\r$/, "") }
        NR == 1 { sub(/^\357\273\277/, ""); if ($0 != "---") exit 1; next }
        /^---$/ { closed = 1; exit }
        /^session_id:/ { sub(/^session_id:[ \t]*/, ""); sub(/[ \t]*$/, ""); owner = $0; count++ }
        END { if (!closed || count != 1) exit 1; print owner }
    ' "$STATE_FILE"); then
        echo "소유권을 확인할 수 없어 $STATE_FILE 파일을 보존합니다." >&2
        exit 1
    fi
    if [[ -n "$owner" && "$owner" != "$CURRENT_SESSION" ]]; then
        echo "다른 세션의 루프를 보존합니다."
        exit 0
    fi
    rm -- "$STATE_FILE"
    exit 0
fi

if [[ -z "$PROMPT" ]]; then
    echo "할 일을 알려주세요!" >&2
    echo "" >&2
    echo "  예시: /chronos TODO API 만들어줘 --max-iterations 20" >&2
    echo "  도움말: /chronos --help" >&2
    exit 1
fi

if [[ "$RUNTIME" == codex && ! "$CURRENT_SESSION" =~ ^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$ ]]; then
    echo "유효한 CODEX_THREAD_ID가 없어 자동 재개를 설정하지 않습니다. 현재 세션에서 직접 진행하세요." >&2
    exit 1
fi

mkdir -p "$STATE_DIR"
if [[ -e "$STATE_FILE" || -L "$STATE_FILE" ]]; then
    echo "기존 루프와 반복 예산을 보존합니다. $STATE_FILE 파일을 확인하세요." >&2
    exit 1
fi

# completion_promise YAML 형식
if [[ -n "$COMPLETION_PROMISE" ]] && [[ "$COMPLETION_PROMISE" != "null" ]]; then
    CP_YAML="\"$COMPLETION_PROMISE\""
else
    CP_YAML="null"
fi

# 검사 직후 다른 setup이 먼저 생성한 경우에도 덮어쓰지 않는다.
set -o noclobber
cat > "$STATE_FILE" <<EOF
---
active: true
iteration: 1
session_id: $CURRENT_SESSION
last_turn_id: ""
max_iterations: $MAX_ITERATIONS
completion_promise: $CP_YAML
started_at: "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
---

$PROMPT
EOF

cat <<EOF
Chronos Loop 시작

반복: 1회차
최대 반복: $(if [[ $MAX_ITERATIONS -gt 0 ]]; then echo "${MAX_ITERATIONS}회"; else echo "무제한"; fi)
완료 조건: $(if [[ "$COMPLETION_PROMISE" != "null" ]]; then echo "$COMPLETION_PROMISE"; else echo "없음"; fi)
상태 파일: $STATE_FILE

AI가 작업 → 끝내려 함 → CLI 훅 체인이 같은 프롬프트 재투입
매 반복마다 이전 결과를 보면서 점진적으로 완성도를 높입니다.

중단: bash skills/auto-continue-loop/scripts/cancel-loop.sh (또는 .ps1)

EOF

echo "$PROMPT"

if [[ "$COMPLETION_PROMISE" != "null" ]]; then
    echo ""
    echo "════════════════════════════════════════"
    echo "  완료하려면 이걸 출력하세요:"
    echo "  <promise>$COMPLETION_PROMISE</promise>"
    echo ""
    echo "  진짜 완료됐을 때만 출력하세요!"
    echo "════════════════════════════════════════"
fi
