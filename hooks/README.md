# Claude Code Hooks

Claude Code 훅 스크립트 모음입니다.

## 파일 보호 훅 등록

통합 설치기를 쓰면 등록된 항목을 다시 추가할 필요가 없습니다. 아래는 저장소 루트에서 실행하는 프로젝트의 Claude 설정 예입니다. 명령은 표준 입력으로 JSON을 받습니다.

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "bash hooks/protect-files.sh" }
        ]
      }
    ]
  }
}
```

Bash 버전에는 `jq`가 필요합니다. Windows PowerShell에서는 같은 항목의 명령을 `powershell -NoProfile -ExecutionPolicy Bypass -File hooks/protect-files.ps1`로 바꿉니다. [Claude](https://code.claude.com/docs/en/hooks#exit-code-2)와 [Grok](https://docs.grok.com/build/features/hooks)에서 보호 대상은 종료 코드 2와 stderr로 거부합니다. 이 검사는 등록한 편집 도구의 대상 경로에 적용됩니다. 셸 명령 전체를 통제하지 않습니다.

## 훅 목록

| 파일 | 용도 | 이벤트 |
|------|------|--------|
| save-conversation | 사용자 입력 저장 | UserPromptSubmit |
| save-response | Assistant 응답 저장 (코드 블록 제거, 2000자) | Stop |
| loop-stop | Chronos 강제 루프 가드 (Claude 전용) | Stop |
| orchestrator-detector.js | Zeus·Agent Team 실행 요청에만(다이달로스·workpm은 Agent Team으로) 정본 경로 안내. 설명·거절·다른 명령·시스템 알림은 제외 | UserPromptSubmit |
| protect-files | 중요 파일 보호 | PreToolUse (Write/Edit) |
| check-new-file | 새 파일 생성 검토 | PreToolUse (Write) |
| validate-code | 코드 품질 검사 | PostToolUse (Write/Edit) |
| validate-api | API 파일 검증 | PostToolUse (Write/Edit) |
| validate-docs | 문서 AI 패턴 검출 | PostToolUse (Write) |
| format-code | 자동 코드 포맷팅 (Python/TS/JS/Java/CSS) | PostToolUse (Write/Edit) |
| impeccable-detect.mjs | UI 파일 디자인 안티패턴 검출 (impeccable 59규칙, `npx impeccable detect`) — Node 단일 파일, 항상 exit 0, 발견은 `additionalContext` JSON으로 모델에 주입 | PostToolUse (Edit/Write/MultiEdit) |

## Codex 브리지

[Codex 네이티브 훅](https://learn.chatgpt.com/docs/hooks)에는 `PreToolUse` 등 도구 실행 전후 이벤트가 있습니다. 이 저장소의 Codex 브리지는 `notify -> save-turn` 경로에서 턴이 끝난 뒤 session JSONL로 변경 파일을 확인하고 아래 훅을 실행합니다. 이 경로의 `protect-files`는 사후 진단이며 쓰기를 미리 차단할 수 없습니다.

- `check-new-file`
- `protect-files`
- `format-code`
- `validate-code`
- `validate-docs`
- `validate-api`

`orchestrator-detector`는 같은 턴 사전 개입이 필요하므로 Codex에서는 `AGENTS.md` explicit invocation 규칙으로 대체합니다.

## 예시 설정 파일

| 환경 | 파일 |
|------|------|
| Bash (Git 있음) | `settings.example.json` |
| PowerShell (Git 없음) | `settings.example.powershell.json` |

## 주의사항

1. **줄바꿈**: `.sh` 파일은 반드시 LF (Unix) 줄바꿈이어야 합니다.
   - `.gitattributes`에서 자동 관리됨
   - Windows에서 CRLF로 저장하면 오류 발생

2. **PowerShell 실행 정책**: `-ExecutionPolicy Bypass` 플래그 필요

3. **의존성**:
   - `.sh` 파일: Git Bash 또는 WSL 필요
   - `.ps1` 파일: PowerShell 5.1+ (Windows 기본 포함)
   - `jq`: JSON 파싱용 (bash 스크립트에서 사용)

## 환경 확인 방법

```cmd
REM Git Bash 설치 여부 확인
where bash
```

결과가 나오면 → `.sh` 사용 가능
오류 발생 → `.ps1` 사용
