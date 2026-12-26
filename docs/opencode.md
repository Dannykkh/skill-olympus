# OpenCode 1.x 설치와 로컬 모델 실행

인수 없이 설치하거나 `--all`을 주면 Claude Code, Codex CLI, Antigravity CLI, Grok Build, OpenCode를 함께 준비한다. OpenCode만 선택할 때는 다음 중 하나를 실행한다.

```powershell
.\install.bat --llm opencode
```

```bash
bash install.sh --llm opencode
```

설치기는 모델이나 CLI를 내려받지 않는다. 기존 `opencode.json`과 `opencode.jsonc`를 수정하지 않는다. 실행 중인 OpenCode는 새로 시작한다.

| 항목 | 위치와 역할 |
|---|---|
| 공유 스킬 | `~/.claude/skills`의 공통 스킬 21개와 `agent-team`, `mnemo`, `grok-mnemo`가 보인다. Grok 전용 훅을 OpenCode에서 실행하지 않는다. |
| 내부 모듈 | `~/.claude/SKILLS-CATALOG.md`에서 정확한 경로를 찾아 읽는다. `--include-source-only-skills`는 Claude와 Grok의 공유 목록도 변경한다. |
| 전역 규칙 | `~/.config/opencode/AGENTS.md`의 `OPENCODE-MNEMO` 블록 |
| 전용 플러그인 | `plugins/opencode-mnemo.js`는 완료된 답변을 저장한다. `plugins/olympus-commands.js`는 명령 23개와 별칭 7개를 등록하고 동명 사용자 명령을 우선한다. |
| 선택 MCP | `--register-mcp`를 줄 때만 `plugins/olympus-mcp.js`가 Playwright와 Orchestrator를 연결한다. [검증과 제거](../mcp-configs/README.md)를 참고한다. |

설치 경로는 `OPENCODE_CONFIG_DIR`, `$XDG_CONFIG_HOME/opencode`, `~/.config/opencode` 순서로 정한다.
별도 경로를 지정하면 실행할 때도 같은 환경을 사용한다. [Claude 호환 탐색](https://opencode.ai/docs/skills/)을 끈 환경이나 동명 프로젝트 스킬이 있는 환경에서는 `opencode debug skill`의 실제 경로를 확인한다.
OpenCode만 설치해도 Claude 공유 스킬을 갱신한다. Claude의 훅과 설정은 설치하지 않는다.

## Ollama

Windows에서 전역 플러그인 충돌을 피하려면 설치 후 아래 명령으로 별도 프로필을 시작한다. 모델명은 `ollama list`에서 고른다.

```powershell
.\scripts\opencode-local.ps1 'gemma4:12b-it-q4_K_M' -Light
.\scripts\opencode-local.ps1 'gemma4:12b-it-q4_K_M' -Light run '한 문장으로 답해 줘.'
```

이 실행기는 현재 작업 폴더에서 OpenCode를 연다. 실행 중에만 `XDG_CONFIG_HOME`을 `~/.olympus/opencode-local`로 바꾸고, 전역 설치본에서 Mnemo와 명령 플러그인, 규칙을 불러온다. 기본 프로필의 개인 설정·플러그인·MCP는 이 실행에 적용되지 않는다. 프로젝트 설정과 CLI 자체 권한은 유지한다. 하위 작업자를 사용하려면 `-Light`를 뺀다.

기존에 설정한 모델은 그대로 사용할 수 있다. 다음 예시는 Ollama가 `127.0.0.1:11434`에서 실행 중인 PC에서 현재 셸에만 [OpenCode 1.x 설정](https://github.com/anomalyco/opencode/blob/v1.1.11/packages/opencode/src/config/config.ts)을 추가한다. `ollama list`에 나온 로컬 모델 이름을 사용한다.

```powershell
$profileJson = node scripts/opencode-ollama.js 'qwen3.5:9b-q4_K_M'
if ($LASTEXITCODE -eq 0) {
    $env:OPENCODE_CONFIG_CONTENT = $profileJson
    opencode run --command ko-en-translator '새 프로젝트를 시작합니다.'
}
```

```bash
profile_json=$(node scripts/opencode-ollama.js 'qwen3.5:9b-q4_K_M' --light) &&
  OPENCODE_CONFIG_CONTENT="$profile_json" opencode run '작업 계획을 요약해 줘.'
```

이 도구는 [Ollama 모델 정보](https://docs.ollama.com/api/show)에서 도구 지원과 문맥 길이를 읽는다. 주 모델과 보조 모델을 함께 지정한다. 임베딩 전용 모델과 원격 모델을 거부한다. 문맥 상한은 32,768토큰이다. `--light`에서는 출력 상한을 4,096에서 2,048토큰으로 낮추고 작업 위임과 자동 요약을 끈다. 긴 대화는 새 세션으로 나눠 진행한다. 모델이 제공하는 한도가 더 작으면 그 값을 사용한다. 도구를 지원하지 않는 모델은 일반 문답에 사용한다. 모델과 플러그인 구성이 달라지면 실행 결과도 달라진다. 이 설정은 외부 플러그인이나 MCP의 통신을 차단하지 않는다.

## 자동 저장과 진단

[OpenCode 플러그인](https://github.com/anomalyco/opencode/blob/v1.19.6/packages/opencode/src/plugin/index.ts)이 `message.updated`에서 완료된 루트 응답과 부모 메시지를 ID로 조회한다. 사용자와 답변의 본문이 모두 있을 때만 [공통 저널](../skills/mnemo/references/record-storage.md)에 보낸다. 하위 세션, 도구 출력, 추론, 중단된 답변, 압축용 요약은 제외한다. 명령은 OpenCode가 확장한 템플릿으로 기록될 수 있다.

- 저장 위치는 Git 또는 `.mnemo-root` 프로젝트의 `conversations/YYYY-MM-DD-opencode.md`이다. 홈이나 OS 임시 폴더에는 저장하지 않는다.
- `<private>…</private>`는 Mnemo 사본에서 가린다. OpenCode 자체 세션 원본은 별도다. `MNEMO_DISABLE=1`로 Mnemo 기록을 끌 수 있다.
- `node scripts/install-opencode.js --check`는 파일과 규칙을 확인한다. 통합 설치의 저장 검사는 모의 SDK를 쓴다. 실제 검증은 새 세션에서 짧은 문답을 주고받고 해당 프로젝트의 대화 파일을 확인한다.
- 플러그인 설치 전이거나 저장에 실패한 대화는 `node hooks/opencode-recover.cjs`로 찾는다. 인수가 없으면 모든 프로젝트의 빠진 턴을 세기만 하고, `--project-root <경로> --dry-run`으로 한 프로젝트를 확인한 뒤 `--dry-run`을 빼면 원래 답한 날짜의 대화 파일에 쓴다. 설치본은 `~/.config/opencode/olympus/opencode-recover.cjs`다.
  플러그인과 같은 판별·표식을 써서 다시 실행해도 중복되지 않는다. 관찰 로그에는 넣지 않는다. OpenCode 1.1.11의 `~/.local/share/opencode/storage` JSON 파일에서 확인했으며, 이 폴더가 없으면 오류로 끝난다.
- `opencode debug skill`이 `fn3 is not a function`으로 종료되면 먼저 로그의 플러그인을 확인한다. OpenCode 1.1.11과 `oh-my-opencode` 5.1.120 조합에서 발생했다. CLI와 플러그인의 호환 버전을 맞추기 전 개인 설정을 백업한다.
- `node scripts/install-opencode.js --uninstall`은 관리 명령·Mnemo 플러그인과 규칙을 제거한다. 선택 MCP는 `node install-mcp-opencode.js --uninstall`로 제거한다. 개인 수정본과 프로젝트 기록은 보존한다. [설치 백업 복원](global-agent-rules.md)으로 이전 상태를 확인할 수 있다.

Windows의 OpenCode 1.1.11과 1.19.6에서 로컬 모의 응답과 MCP 두 서버 연결을 확인했다. 1.1.11에서는 별도 프로필로 Ollama Gemma 4의 경량 문답 저장을 확인했다. 1.19.6에서는 Ollama Qwen 3.5의 번역 스킬 호출과 Gemma 4의 `explore` 위임을 확인했다. macOS와 Linux의 실제 모델 실행, 모든 스킬의 전체 워크플로우는 검증하지 않았다.
