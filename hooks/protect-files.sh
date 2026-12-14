#!/bin/bash
# .claude/hooks/protect-files.sh
# 중요 파일 수정 방지 (PreToolUse 훅)

set -e

# Claude와 Grok의 편집 대상 경로만 검사한다.
FILE_PATH=$(jq -j '(.tool_input // .toolInput) | (.file_path // .path) | strings')

# 파일 경로가 없으면 통과
if [ -z "$FILE_PATH" ]; then
    exit 0
fi
FILE_PATH=${FILE_PATH//\\//}

# 보호할 파일/패턴 목록
PROTECTED_PATTERNS=(
    "*.env"
    "*.env.local"
    "*.env.production"
    "*.pyc"
    "credentials.json"
    "secrets.yaml"
    "*.key"
    "*.pem"
    "*.p12"
)

# 보호할 디렉토리 목록
PROTECTED_DIRS=(
    ".git"
    "node_modules"
    "__pycache__"
    ".venv"
    "venv"
)

# 파일명 추출
FILENAME=${FILE_PATH##*/}

# Claude와 Grok의 PreToolUse는 종료 코드 2와 stderr로 거부 사유를 전달한다.
for pattern in "${PROTECTED_PATTERNS[@]}"; do
    if [[ "$FILENAME" == $pattern ]]; then
        printf '[Hook] BLOCKED: Cannot modify protected file: %s\n' "$FILE_PATH" >&2
        exit 2
    fi
done

# 디렉토리 검사
for dir in "${PROTECTED_DIRS[@]}"; do
    if [[ "/$FILE_PATH" == *"/$dir/"* ]]; then
        printf '[Hook] BLOCKED: Cannot modify files in protected directory: %s\n' "$dir" >&2
        exit 2
    fi
done

# 민감 정보 포함 여부 경고 (차단하지는 않음)
if [[ "$FILENAME" == *"secret"* ]] || [[ "$FILENAME" == *"credential"* ]] || [[ "$FILENAME" == *"password"* ]]; then
    echo "[Hook] WARNING: Modifying potentially sensitive file: $FILE_PATH"
    echo "Please ensure no secrets are being committed."
fi

exit 0
