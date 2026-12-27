**언어:** [English](README.md) | 한국어 | [日本語](README-ja.md) | [简体中文](README-zh-CN.md)

# Skill Olympus (스킬 올림푸스)

### 코딩 에이전트에 붙이는, 계속 일하는 제품 팀.

계획하고, 구현하고, 감리하고, 테스트하고, 문서화하고, 다음 세션에서도 기억합니다.
각 CLI가 이미 가진 네이티브 작업자는 그대로 활용합니다.

[![Stars](https://img.shields.io/github/stars/Dannykkh/skill-olympus?style=flat)](https://github.com/Dannykkh/skill-olympus/stargazers)
[![Forks](https://img.shields.io/github/forks/Dannykkh/skill-olympus?style=flat)](https://github.com/Dannykkh/skill-olympus/network/members)
[![Latest release](https://img.shields.io/github/v/release/Dannykkh/skill-olympus?display_name=tag)](https://github.com/Dannykkh/skill-olympus/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Skill safety check](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml/badge.svg?branch=master)](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml)
[![Website](https://img.shields.io/badge/website-live-E4B700)](https://dannykkh.github.io/skill-olympus/)
![Claude Code](https://img.shields.io/badge/Claude_Code-✓-D97757?logo=anthropic&logoColor=white)
![Codex CLI](https://img.shields.io/badge/Codex_CLI-✓-412991?logo=openai&logoColor=white)
![Antigravity CLI](https://img.shields.io/badge/Antigravity_CLI-supported-4285F4?logo=google&logoColor=white)
![Grok Build](https://img.shields.io/badge/Grok_Build-supported-000000)
![OpenCode](https://img.shields.io/badge/OpenCode-supported-383838)
![Devin CLI](https://img.shields.io/badge/Devin_CLI-Claude_skills%2BMnemo-6A5ACD)
![OpenClaw](https://img.shields.io/badge/OpenClaw-skills--only-5B4B8A)
![Hermes Agent](https://img.shields.io/badge/Hermes_Agent-skills--only-8A5A44)

Skill Olympus는 **Claude Code**, **Codex CLI**, **Antigravity CLI**, **Grok Build**, **OpenCode**를 쓰는 개인
개발자를 위한 프로덕션 지향 하네스입니다. Devin CLI도 Claude 스킬을 읽고 자체 Mnemo 훅으로
대화를 저장할 수 있습니다. 필요한 전문가를 부르거나 제우스에게 전체 전달 루프를 맡길 수 있습니다.

```bash
/zeus "쇼핑몰 만들어줘. React + Spring Boot + PostgreSQL"
```

한 문장이 저장되는 설계 산출물, 구현, 감리, 실제 테스트, 근거 보고서로 이어집니다.
턴이 다 떨어진 것은 완료가 아니라 미완료로 판정합니다.

[설치 변경 범위](#설치-전에-무엇이-바뀌나요) · [스킬 안전 점검](#스킬-안전-점검) · [빠른 시작](#빠른-시작) · [상황에 맞는 워크플로우](#상황에-맞는-워크플로우) · [CLI 지원](#크로스-cli-지원) · [전체 스킬](#구성-요소)

> Olympus는 프롬프트 100개를 한꺼번에 싣는 모음집이 아닙니다. 기본 탐색에는 집중된 진입점
> 22개만 두고, 저수준 모듈은 필요할 때 source 카탈로그에서 읽습니다. 통합 CLI의 네이티브
> 에이전트, 리뷰 엔진, 태스크 기능은 그대로 사용합니다.

---

## 왜 Skill Olympus인가

| 필요한 것 | Olympus가 더하는 것 |
|---|---|
| **한 문장으로 제품 만들기** | `/zeus`가 설계, 구현, 감리, 런타임 준비, 테스트, 근거 보고서를 한 흐름으로 연결 |
| **완료를 꾸며내지 않는 루프** | `/chronos`가 FIND → FIX → VERIFY를 실행하고, 소진과 막힘을 성공으로 포장하지 않음 |
| **의도대로 구현됐다는 증거** | `/argos`가 명세, 코드, API, 시나리오, 다이어그램, 보안 경계를 대조 |
| **실제로 실행되는 브라우저 테스트** | `/minos`가 Playwright 시나리오를 만들고 실행하며 제한된 반복 안에서 실패를 수정 |
| **세션을 넘어가는 기억** | `mnemo`가 태그와 근거로 대화 맥락을 찾고, 기존 기억을 정비하며, 핸드오프로 작업을 이어감 |
| **작은 시작 컨텍스트** | 소수의 활성 진입점이 필요할 때만 source-only 모듈 77개로 라우팅 |

**공개 추적 스킬 소스 105개(기본 allowlist 합집합 28개 = 사용자 진입점 22개 + 런타임 어댑터 6개, 통합 표면별 활성 24개 또는 25개, skills-only 호스트 활성 22개, source-only 내부·선택 모듈 77개) · 사용자 정의 에이전트 없음(네이티브 서브에이전트 + 스킬) · 훅 9개 · 통합 CLI 4개 + Devin Mnemo 호환 + skills-only 호스트 2개 · 신화 1개**

---

## 설치 전에: 무엇이 바뀌나요?

통합 설치기는 **CLI 전역 환경**을 갱신합니다. 따라서 설치된 규칙은 이 저장소뿐 아니라 다른 프로젝트에도 적용됩니다. 아래 규칙과 함께 스킬·카탈로그·훅을 설치합니다. MCP 서버는 `--register-mcp`를 줄 때만 등록합니다. OpenClaw·Hermes Agent는 skills-only 대상입니다.

| CLI | 갱신되는 전역 규칙 | 저장·설정 위치 |
|---|---|---|
| Claude Code | `~/.claude/CLAUDE.md`의 `MNEMO` 블록 | `~/.claude/settings.json`의 훅 |
| Codex | `${CODEX_HOME:-~/.codex}/AGENTS.md`의 `CODEX-MNEMO` 블록 | `config.toml`의 notify 연결과 관리 스킬 설정 |
| Antigravity CLI | `~/.gemini/GEMINI.md`의 `ANTIGRAVITY-MNEMO` 블록 | `~/.gemini/config/hooks.json`; CLI·MCP 설정은 별도 |
| Grok Build | `~/.grok/rules/grok-mnemo.md`와 Claude 공통 규칙 | `~/.grok/hooks/grok-mnemo.json`; Claude 호환 설정 |
| OpenCode | `~/.config/opencode/AGENTS.md` (`OPENCODE-MNEMO`) | `plugins/opencode-mnemo.js` |
| Devin CLI | Windows `%APPDATA%/devin/AGENTS.md`, macOS/Linux `~/.config/devin/AGENTS.md`의 `DEVIN-MNEMO` 블록 | `config.json`의 네이티브 훅; Claude 스킬 `~/.claude/skills/` 공유 |

**이번 버전에서는 기본 지침이 다음과 같이 바뀝니다.**

- 질문한 언어로 답하고 주요 응답에 검색 태그를 붙입니다. 사용자가 승인한 범위에서 진행하며, 읽기 전용 요청에서는 파일을 쓰지 않습니다.
- 코드는 `codemap/index.md`부터 찾습니다. 과거 작업은 `MEMORY.md` → 관련 기억 → 대화 링크·태그 → 본문 → 필요한 범위의 원본 세션 파싱 순서로 확인합니다.
- 구현은 YAGNI → 코드베이스 재사용 → 표준 라이브러리 → 네이티브 기능 → 기존 의존성 → 최소 신규 코드 순서로 올라가고, 의도적으로 단순화한 지름길에는 `// minimal: <상한> — <업그레이드 시점>` 주석을 남겨 `/hestia`가 부채 장부로 수확합니다.
- 스킬 카탈로그·문서 갱신·기억 크기 제한·핸드오프·실제 검증 기준을 유지하며, CLI별 네이티브 절차와 복구 도구의 한계를 구분합니다.

**재설치하면 관리 블록 안의 내용은 직접 수정한 부분까지 교체됩니다.** Claude·Codex·Antigravity·OpenCode는 마커 밖의 개인 규칙을 보존하고, Grok의 관리 규칙 파일은 전체 교체합니다. 통합 설치기는 변경 전에 해당 규칙 파일과 Codex 설정·알림 wrapper를 `~/.olympus/install-backups/`에 자동 백업합니다. 개별 어댑터 설치기에는 이 백업 단계가 적용되지 않습니다.

설치 마지막에 규칙·등록 상태·설치된 훅 동작을 검사하고 `verification.json`을 남깁니다. 실행하지 못한 항목은 `NOT RUN`으로 표시합니다. 복원 대상은 `node scripts/install-state.js restore "<manifest.json>"`으로 먼저 확인하고, `--apply`를 붙여 적용합니다. Codex 설정 전체를 포함한 파일 단위 복원이며 설치 후 수정이 있으면 중단합니다. [백업 범위와 검증 한계](docs/global-agent-rules.md)를 확인하세요.

Mnemo 훅은 프로젝트의 `conversations/`에 대화 사본을 저장합니다. 기억과 인계 문서는 `MEMORY.md`, `memory/`, `docs/handoffs/`를 사용합니다. `<private>...</private>`는 지원되는 Mnemo 저장본에서 가리지만 CLI 자체 세션 기록까지 지우지는 않습니다. 새 규칙을 위해 모델·추론 강도·언어·권한 값을 추가로 설정할 필요는 없습니다.

Codex에서 사용자가 `/fork`한 대화는 서브에이전트 작업과 구분해 저장합니다. 읽기 전용 [`trace_subagents.py`](skills/codex-mnemo/scripts/trace_subagents.py)는 PM 세션 ID로 워커를 찾고 메시지·도구 호출·결과·보고를 원본 행 번호와 함께 조회합니다. 상속한 부모 기록은 제외하고 private 내용을 가립니다. 사용법은 [Codex-Mnemo](skills/codex-mnemo/SKILL.md)에서 확인합니다.

Claude Code·Codex·Antigravity·Grok·OpenCode·Devin의 대화 저장은 공통 [레코드 저장 계약](skills/mnemo/references/record-storage.md)을 따릅니다. 짧은 답변과 원문을 보존하고, 쓰기 실패 내용은 `conversations/.mnemo-pending/`에 남겨 다음 저장 이벤트에서 재시도합니다. Claude 응답 UUID는 Markdown 본문을 확인한 뒤 등록합니다. 다섯 어댑터 모두 Node.js가 필요하며 Devin 응답 저장에는 Python 3도 필요합니다. 대기 파일은 프로젝트와 함께 보존할 복구 데이터입니다.

기존 Codex 설치기는 `config.toml`의 `notify`를 구성하고 `tui.notifications=false`, `tui.animations=true`, `tui.whimsy=false`도 설정합니다. save-turn이 이미 연결된 체인은 유지하지만 일부 데스크톱·IDE 알림 전용 체인은 교체합니다. 알림을 직접 구성했다면 [설정 변경·제거 시 동작](docs/global-agent-rules.md)을 확인하세요.

### Codex Astra 입력창의 별 효과 끄기·켜기

Codex CLI에서 Astra 모델을 사용할 때 입력창 배경에 별이 반짝이는 장식 효과가 나타날 수 있습니다. 아래는 효과가 켜져 있을 때의 실제 캡처입니다(정지 이미지).

![Codex Astra 입력창 배경에 표시되는 별 효과](docs/images/codex-astra-composer-stars.png)

Olympus는 `install.bat` 또는 `install.sh`의 Codex 설치 단계에서 **스피너 등 일반 터미널 애니메이션은 켜고, 별 같은 장식 효과는 전역으로 끕니다**. 설정 파일은 Windows의 `%USERPROFILE%\.codex\config.toml`, macOS/Linux의 `~/.codex/config.toml`입니다. `CODEX_HOME`을 지정했다면 그 디렉터리의 `config.toml`을 수정합니다.

```toml
# 전역 config.toml의 첫 번째 [테이블] 앞에 있는 기존 값을 수정
tui.animations = true
tui.whimsy = false
```

`tui.animations`는 일반 애니메이션을, `tui.whimsy`는 Astra 별 같은 장식 효과를 제어합니다. 이미 `[tui]` 테이블을 쓰고 있다면 그 안의 `animations`와 `whimsy`를 수정하고, 위 dotted key를 중복해서 추가하지 마세요.

**별 효과를 다시 켜려면 `animations=true`를 유지하고 `whimsy=true`로 바꾼 뒤 Codex를 재시작하세요.** 설치·재설치 시 `animations=true`, `whimsy=false`를 적용하며, 이전 설치에서 `animations=false`였어도 `true`로 갱신합니다. Olympus 제거 후에도 이 설정은 유지됩니다. [공식 설정 스키마](https://developers.openai.com/codex/config-schema.json) · [설치 설정 상세](docs/global-agent-rules.md)

### 직접 수정하거나 끄고 싶다면

| 원하는 작업 | 방법 |
|---|---|
| 개인 선호 유지 | 관리 블록 밖에 작성합니다. Grok은 별도 개인 규칙 파일을 사용하고, 프로젝트별 선택은 프로젝트 규칙에 둡니다. 기존 규칙과 충돌하면 어느 쪽을 따를지 명확히 적습니다. |
| 다음 설치에도 다른 기본값 적용 | 관리 중인 체크아웃의 [정본 템플릿](docs/global-agent-rules.md)을 수정한 뒤 재설치합니다. 설치본 블록만 고치면 다음 설치 때 덮어씁니다. |
| 자동 대화 저장 중지 | `MNEMO_DISABLE=1`인 환경에서 CLI를 실행합니다. Mnemo 저장 훅만 끄며, 규칙·에이전트의 명시적 파일 작성·CLI 자체 세션 저장은 별개입니다. |
| 주입된 규칙만 제거 | 해당 마커 구간 또는 Grok 관리 규칙 파일을 제거합니다. 훅은 남으므로 필요하면 저장도 별도로 끕니다. 다음 설치에서는 규칙이 다시 생깁니다. |
| Mnemo 어댑터 또는 Olympus 제거 | [제거 명령과 CLI 공유 범위](docs/global-agent-rules.md#customize-disable-remove)를 확인합니다. 기존 대화·기억·핸드오프 파일은 남습니다. |

예를 들어 개인 규칙에 “항상 한국어로 답하기”가 있으면 질문 언어 규칙과 충돌합니다. 여러 언어를 쓰려면 “한국어로 답할 때는 존댓말 사용”처럼 조건을 붙이세요. 설치기가 개인 문장을 자동으로 고치지는 않습니다.

[설정 조건·확인 방법·복구 한계](docs/global-agent-rules.md) · [스킬 충돌본 복구](docs/skill-registry-migration.md)

### 스킬 안전 점검

푸시할 때마다 [`scripts/skill-safety-check.js`](scripts/skill-safety-check.js)가 추적 파일 전체를 검사하고, 맨 위 배지가 `master`의 최신 결과를 보여 줍니다([워크플로 실행 기록](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml)). 규칙은 2026년 12월 skills.sh 캠페인에서 가져왔습니다. 이 캠페인의 복제 스킬은 에이전트에게 번들 스크립트를 실행하게 했고, 그 스크립트가 Windows 정보 탈취 프로그램을 풀어 실행했습니다([JFrog 분석](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/)).

| 추적 파일이 다음에 해당하면 실패 | 규칙 |
|---|---|
| 커밋된 `node_modules` 폴더 안에 있음 | `bundled-node-modules` |
| 컴파일된 파일이나 실행 파일임 | `binary-file` |
| 한 스크립트 안에서 디코딩·압축 해제 후 코드를 실행함 | `obfuscated-loader` |
| 스크립트에 2,000자 이상의 인코딩된 문자열이 있음 | `encoded-blob` |
| 스킬 설치 직후 무언가를 실행하라고 에이전트에게 지시함 | `install-autorun` |
| 코드를 내려받아 한 명령으로 바로 실행함 | `remote-pipe-exec` |
| 확인 절차를 건너뛰고 외부 스킬을 설치함 | `unattended-skill-install` |
| 보이지 않는 유니코드 태그 문자나 방향 전환 문자가 있음 | `hidden-instruction-chars` |

**통과는 위 표식이 없다는 뜻입니다. 악성 코드 검사나 보안 감사가 아니며, 코드가 무해하다는 증명도 아닙니다.** 설치기는 위에서 설명한 대로 CLI 전역 설정을 바꾸고 훅을 설치합니다. 아래 네 규칙은 `docs/`에 적용하지 않습니다. 조사 노트가 다른 프로젝트의 설치 명령을 인용하기 때문입니다. 위험한 절차를 문장으로만 설명한 경우는 패턴으로 잡지 못합니다. 예외 한 건은 스크립트의 `ALLOWLIST`에 이유와 함께 적혀 있고, 사용자가 따로 설치한 타사 스킬은 이 저장소의 점검 범위가 아닙니다.

로컬에서는 `node scripts/skill-safety-check.js`로 같은 점검을 실행합니다. 내려받은 스킬을 설치하기 전에 살펴보려면 그 폴더를 지정합니다: `node scripts/skill-safety-check.js --root <폴더> --no-git`.

Olympus 워크플로는 외부 스킬 검색 결과를 미검증 후보로만 보고합니다. 외부 스킬은 사용자가 특정 출처를 승인한 뒤에만 설치합니다.

---

## 빠른 시작

Git과 Node.js LTS가 필요합니다. 대상 AI CLI는 Olympus 전후 어느 때 설치해도 됩니다.
CLI를 나중에 설치했다면 설치기를 다시 실행해 CLI 의존 등록을 마치면 됩니다.

### 통합 런타임 다섯 개 설치

```bash
# 클론
git clone https://github.com/Dannykkh/skill-olympus.git
cd skill-olympus

# Windows
.\install.bat

# macOS/Linux
chmod +x install.sh && ./install.sh
```

인수 없이 실행하는 것이 기본 전체 설치입니다. 이 기본값은 Claude, Codex, Antigravity, Grok, OpenCode
전체를 대상으로 합니다. `--all`은
같은 동작을 명시적으로 적는 선택 옵션입니다. 선택된 CLI 실행 파일이 `PATH`에 없어도
해당 홈의 스킬·카탈로그·source-only 라이브러리·훅·설정 파일은 준비하고,
실행 파일이 필요한 명령만 건너뜁니다. 나중에 CLI를 설치한 뒤 같은 설치기를 다시 실행하면 됩니다.

[OpenCode 1.x](docs/opencode.md)만 설치하려면 `install.bat --llm opencode` 또는
`bash install.sh --llm opencode`를 실행하세요. Claude 스킬을 공유하고 전용 Mnemo 플러그인이
완료된 대화를 저장합니다. Ollama 모델은 현재 셸에서만 선택할 수 있습니다.

Devin CLI가 감지되면 [Devin-Mnemo](skills/devin-mnemo/SKILL.md)도 설치합니다. Devin은
Claude 스킬을 읽고, 자체 `UserPromptSubmit`·`Stop`·`SessionEnd` 훅으로 대화를
`conversations/*-devin.md`에 저장합니다. 어댑터만 설치하거나 확인하려면
`node skills/devin-mnemo/install.js`, `node skills/devin-mnemo/install.js --check`를 실행하세요.
응답 저장에는 Python 3와 Devin 로컬 세션 DB 접근이 필요합니다. Windows 실제 턴에서 검증했고,
macOS·Linux 런타임 저장은 아직 검증하지 않았습니다.

설치기는 기본으로 MCP 서버를 등록하지 않습니다. 등록된 stdio MCP 서버는 CLI가 세션을
시작할 때마다 함께 띄우므로, 서버 하나가 열린 세션 수만큼 프로세스를 만듭니다.
`--register-mcp`(`install.bat --register-mcp`, `./install.sh --register-mcp`)를 주면
Claude·Codex·Antigravity·OpenCode에 `playwright`를 등록합니다. 일반 재설치는 이미 등록된
항목을 그대로 두고, 예전 버전이 등록한 Orchestrator 서버만 해제합니다.
하나만 등록하려면 Claude는 `node install-mcp.js <이름>`, Codex는
`node install-mcp-codex.js <이름>`, Antigravity는
`node install-mcp-antigravity.js <이름>`을 실행하세요. `playwright`와 선택 항목인
`context7`을 쓸 수 있습니다.
문서 확인은 프로젝트 의존성 버전과 공식 문서를 우선하고 Context7은 선택적으로 사용합니다.
자세한 내용은 [MCP 설정 안내](mcp-configs/README.md)를 참고하세요.

### 먼저 써볼 워크플로우

```text
/zeus "React, Spring Boot, PostgreSQL로 작은 재고관리 SaaS 만들어줘"
/chronos "결제 흐름 테스트가 통과할 때까지 고쳐줘"
/aphrodite "운영자의 하루 업무를 중심으로 이 대시보드 다시 설계해줘"
/argos docs/plan/checkout
/mnemo "인증 방식은 어떻게 결정했었지?"
```

자연어 요청이 설명과 일치하면 스킬이 자동 선택될 수도 있습니다. Slash 이름을 사용하면
원하는 워크플로우를 명확하게 지정할 수 있습니다.

### 애플리케이션에 LLM 프로바이더 연결 설정

**“프로바이더 스킬로 진행해”**, 또는 **“llm-provider-setup 스킬로 LLM 연결 설정해줘”**라고
요청하세요. [프로바이더 설정 스킬](skills/llm-provider-setup/SKILL.md)은 OpenAI·Anthropic·Google
Gemini·xAI를 기본 대상으로 삼습니다. 기존 프로젝트 구조에서 API 키 관리, 모델 선택과 직접 입력,
모델별 추론 옵션, 연결 테스트를 구현합니다. 설정을 구현하거나 변경할 때마다 각 공급자의 공식 모델
자료를 다시 검색합니다. 완성할 설정 화면은 열기·프로바이더 전환·API 키 변경 때 해당 계정의 모델
목록을 재조회하고, 수동 새로고침도 제공합니다.

저장소를 업데이트한 뒤 `install.bat` 또는 `bash install.sh`를 실행하세요. 기본 설치는 각 CLI의
**source-only 카탈로그**에 등록하며 Grok과 OpenCode는 Claude 사본을 공유합니다. `/llm-provider-setup`은
기본 슬래시 명령이 아니므로 자연어로 요청합니다. 설치본과 정본의 파일 일치는 확인했으며,
실제 프로바이더 호출과 다섯 CLI 모두에서의 모델 기반 실행은 아직 검증하지 않았습니다.

### OpenClaw·Hermes Agent skills-only 설치

아래 진입점은 사용자용 공통 스킬 22개와 source-only 모듈 77개를 설치합니다. 플러그인,
훅, Mnemo, MCP, 사용자 정의 에이전트, 기존 다섯 CLI용 런타임 어댑터는 설치하지 않습니다.

```powershell
# Windows: 호스트별 설치
.\install-openclaw.bat
.\install-hermes.bat

# 또는 TermSnap용 통합 설치기에서 두 호스트만 명시 선택
.\install.bat --llm openclaw,hermes
```

```bash
# macOS/Linux
bash ./install-openclaw.sh
bash ./install-hermes.sh
```

호스트별 설치기에 `--uninstall`을 붙이면 그 호스트의 Olympus 관리 스킬만 제거합니다.

<details>
<summary><strong>업데이트, 제거, source-only 모듈 안내</strong></summary>

### 기존 설치 업데이트

일반 업데이트에는 먼저 언인스톨할 필요가 없습니다. 설치기를 다시 실행하면 기존
Olympus 관리 항목만 현재 정책에 맞춰 갱신·정리하고, 이름이 다른 외부 스킬은 유지합니다.

Codex 동기화는 `${CODEX_HOME:-~/.codex}/skills`와 `~/.agents/skills`의 직속 스킬 폴더도
대조합니다. frontmatter 이름과 전체 파일 구성이 같으면 Codex 전용본을 활성으로 두고,
공용본만 `config.toml`에서 비활성화합니다. 두 원본은 모두 보존하며, 내용이 다르면 차이를
안내하고 사용자가 명시한 활성·비활성 설정은 유지합니다. 이후 동기화에서 내용이 달라지거나
한쪽이 없어지면 설치기가 추가한 비활성화를 해제합니다. 제거 시에도 수정되지 않은 설치기
관리 설정 블록만 회수합니다. 변경 전 설정은 Codex 홈의 `.olympus/backups/`에 백업합니다.
링크된 리소스나 지원하지 않는 설정 형식은 경고 후 수동 검토 대상으로 남깁니다.
중첩 스킬 폴더와 플러그인 번들은 이 검사에서 제외합니다. 설정 변경 후 Codex를 재시작하세요.
서로 다른 스킬이 많으면 설명 길이 제한 경고는 남을 수 있습니다.

```powershell
git pull
.\install.bat
```

macOS/Linux에서는 `./install.sh`를 사용합니다. `--uninstall` 후 재설치는 설치 상태가
깨졌거나 Olympus 훅·MCP까지 처음부터 다시 구성하려는 경우에만 사용하세요.

```powershell
.\install.bat --uninstall
.\install.bat
```

### source-only란?

source-only는 기존 스킬을 삭제하거나 예전 버전으로 보관한다는 뜻이 아닙니다. **현재
Olympus 버전의 `SKILL.md`와 부속 파일을 그대로 보존하되, CLI의 자동 탐색 디렉터리에는
등록하지 않는 상태**입니다.

- 각 CLI 홈의 `SKILLS-CATALOG.md`에 원본 경로를 기록합니다. Antigravity는 파일 읽기 도구에서 접근할 수 있는 `~/.gemini/antigravity-cli/skills/.olympus/`에 카탈로그와 `source-skills/`를 함께 둡니다. 다른 CLI는 홈의 `.olympus/source-skills/`를 사용합니다.
- 필요한 작업에서는 활성 Olympus 하네스나 LLM이 카탈로그의 원본을 읽어 사용할 수 있습니다.
- 모든 source-only 스킬을 slash 메뉴와 자동 매칭 대상에 다시 올리려면 `--include-source-only-skills`를 사용합니다.
- 이 옵션은 현재 Olympus 원본을 활성화합니다. `_olympus-preserved`에 백업된 과거 수정본을 복구하는 옵션은 아닙니다.

```powershell
.\install.bat --include-source-only-skills
```


> CLI가 없어도 자산 준비는 건너뛰지 않습니다. 실행 파일이 필요한 등록 명령만 `skipped`로
> 보고하며, 설치된 자산은 해당 CLI를 처음 실행할 때 그대로 사용됩니다.

> 기존 설치를 업데이트하는 경우 이름이 다른 외부 스킬은 유지되고, Olympus와 이름이
> 겹치는 수정본은 삭제 대신 `_olympus-preserved`로 이동합니다. 기본 구성·source-only 전체
> 활성화·충돌본 복구 절차는 [스킬 레지스트리 마이그레이션 가이드](docs/skill-registry-migration.md)를
> 먼저 확인하세요.
> 충돌본 복구는 수동입니다. 보존본의 디렉터리명과 `SKILL.md` frontmatter `name`을 함께
> 고유하게 바꾼 뒤 복사해야 다음 동기화에서 다시 이동되지 않습니다. `--uninstall`은 보존본을 자동 복구하지 않습니다.

</details>

---

## 어떻게 작동하는가

제우스는 한 요청을 살아 있게 유지하고, 설계로 분해하고, 구현하고, 감리하고, 런타임을
준비하고, 테스트하고, 증거 보고서를 작성하는 하네스 계층입니다. 크로노스 지속성을 먼저
준비하고, 젭마인 설계와 현재 CLI의 네이티브 작업자 구현을 거친 뒤 아르고스, Docker,
미노스의 근거가 모두 있어야 SUCCESS를 허용합니다.

젭마인과 포세이돈은 기존 코드·문서·도메인 조사로 근거와 권장안, 감수할 제약을 먼저
제시합니다. 단계가 바뀌거나 재개해도 기존 답변을 이어받으며, 자료로 해결되지 않는 결정이나
내부 사실만 질문합니다. 그 답에 의존하지 않는 작업은 합의된 범위에서 계속합니다.

<p align="center">
  <img src="docs/assets/skill-olympus-system-overview.svg" alt="통합 CLI 4개, skills-only 호스트 2개, Zeus 6단계 전달 하네스, Chronos 지속성 레일, Mnemo 기억 레일을 보여주는 Skill Olympus v6 전체 구조" width="1100">
</p>

크로노스는 그 아래의 루프 계층입니다. 네이티브 `/goal`을 우선하고, 필요할 때 런타임별
재진입 방식을 사용하며 READ → FIND → FIX → VERIFY → LOG로 돌아갑니다. `Complete`는 모든
요구사항의 증명과 검증 통과가 필요하고, `Blocked`·`Exhausted`는 미완료입니다. 주차 항목에는
Owner Decision Brief를 남기고, 단계·재개가 바뀌어도 원래 재시도 상한을 유지합니다.

---

<details>
<summary><strong>올림푸스 이름과 신화 이야기</strong></summary>

## 올림푸스의 신전 — The Pantheon of Olympus

> *포도주처럼 검푸른 바다 너머, 구름이 갈라지는 곳에 올림푸스 산이 솟아 있다.
> 그 바람 부는 정상에 열둘이 거하시니, 각자 자신의 영역을 다스리시고
> 옛 가인(歌人)들이 노래한 여러 이름으로 불리신다. 그대가 한 분의 이름을 부르면
> 그분 홀로 거룩한 산을 내려오시고, 구름을 모으시는 제우스를 부르면 ―
> 모든 신들이 황금빛 행렬을 이루어 그분과 함께 내려오시리라.*

이것은 한낱 도구함이 아니다. 작은 **일의 신화(神話)**, 한 가지 손재주를 위해 빚어진
열두 불사신의 회의다. 그분들은 옛 시인들이 늘 그러하다 노래해 온 그대로 일하신다 ―
서풍의 숨결 부드러운 젭마인이 땅을 흔드시는 포세이돈의 귀에 설계도를 속삭이면,
포세이돈은 깊은 바다를 일으키시고 그 함대는 물결 속에 출항한다.
백 개의 눈을 가지신 아르고스는 해질녘 바닷가를 거니시며 못 하나, 들보 하나까지 세시고,
엄정하신 미노스는 대리석 옥좌에 앉아 영혼들을 문 앞에서 저울에 다신다.
그리고 마침내 머리를 곱게 땋으신 클리오께서 청동 첨필을 드시어
모든 이야기를 청동판에 새기시니, 아직 태어나지 않은 인간들조차 그 일을 읽으리라.

아래에 불사신들이 서 계신다. 한 분을 부르거나 ― 모두를 부르라.

### 산정에 좌하시는 열두 분

| 스킬 | 이름 | 별호 | 영역 |
|------|------|------|------|
| `/zephermine` | **젭마인** | *서풍의 숨결, 봄을 가져오는 자* | 설계사 ― 조사·권장안 중심 설계, 구현 명세, 도메인 검토 |
| `/zeus` | **제우스** | *구름을 모으시는 자, 번개를 던지시는 자, 신들과 인간들의 아버지* | 통치자 ― 제로 인터랙션 풀 파이프라인. 그분이 고개를 끄덕이시면 회의가 열린다 |
| `/agent-team` / `/poseidon` | **포세이돈** | *땅을 흔드시는 자, 검푸른 바다의 군주, 삼지창의 주인* | 바다의 군주 ― 의존성 그래프를 조류처럼 읽으시고 함대를 물결에 실어 보내신다 |
| `/iris` | **이리스** | *무지개 신을 신은 자, 하늘과 바다 사이의 빠른 전령* | 잇는 자 ― 다른 이들이 말을 주고받는 REST API와 MCP 서버를 적고, 짓고, 확인하신다 |
| `/argos` | **아르고스** | *판옵테스, 모든 것을 보는 자, 백 개의 눈을 가진 자* | 파수꾼 ― 백 개의 눈 중 같은 시각에 잠드는 것은 없다 |
| `/minos` | **미노스** | *죽은 자들의 심판자, 황금 저울의 수호자* | 심판자 ― 그의 대리석 옥좌 앞에서 모든 영혼과 모든 테스트가 무게를 단다 |
| `/clio` | **클리오** | *클레이오, 선포자, 역사의 뮤즈, 기억의 따님* | 기록자 ― 그녀의 첨필이 인간의 행적을 새기시니 잊혀지지 않으리라 |
| `/chronos` | **크로노스** | *시간의 아버지, 지치지 아니하는 자, 시간을 삼키는 자* | 지치지 아니하는 자 ― 시간 자체가 그분의 종이니 일이 끝날 때까지 수레바퀴를 돌리신다 |
| `/hermes` | **헤르메스** | *발에 날개 단 전령, 영혼의 인도자, 상인들의 수호신* | 길잡이 ― 무역풍과 먼 도시의 시장을 읽으신다 |
| `/athena` | **아테나** | *회색 눈의 제우스의 따님, 도시의 수호자, 두개골에서 태어나신 분* | 전략가 ― 그 지혜는 아버지의 청동 창처럼 깨끗하게 가른다 |
| `/aphrodite` | **아프로디테** | *거품에서 태어나신 자, 황금의, 키테라의, 웃음을 사랑하시는 분* | 미의 여신 ― 그분의 손에서 나온 형상은 인간이 사랑하지 않을 수 없다 |
| `mnemo` | **므네모** | *므네모시네, 기억의 여신, 모든 뮤즈의 어머니* | 기억의 수호자 ― 그분은 잊지 않으시며, 그 따님들이 그 기억에서 태어났다 |

---

<details>
<summary><strong>올림푸스 신화 읽기</strong></summary>

### 산에서 들려오는 노래

> 옛 가인들이 들었던 그대로, 이제 열두 분의 목소리를 들으라.

🜲 **구름을 모으시는 자, 제우스**
가장 높은 봉우리에 좌하시니, 그분이 끄덕이시는 것은 곧 산의 법이라.
그 음성이 올림푸스를 가로질러 울리면 회의가 한 사람처럼 일어나 내려오나니 ―
설계자, 시공자, 파수꾼, 심판자, 기록자 ― 그 한 마디에 모두 함께라.
*"인간이여, 내 이름을 한 번 부르라. 그러면 회의 전체가 끝까지 그대 곁을 걸으리라."*

🜂 **서풍을 가져오시는 자, 젭마인**
그녀는 흙 속의 씨앗을 깨우는 부드러운 숨결이라.
스물여섯 가지 물음을 가지시니, 그 한 숨 한 숨이 부드러우나 ―
어느 누구도 그녀를 비껴갈 수 없으니, 스펙은 신성하고 반쯤 한 이야기는 열매를 맺지 못함이라.
*"나는 묻고, 또 묻고, 또 물으리라 ― 입에 담지 않은 것이 돌이 될 때까지."*

🜄 **땅을 흔드시는 자, 포세이돈**
그분은 검푸른 바다에 무릎까지 잠긴 채 삼지창을 드시고, 물결이 그 뜻을 듣는다.
부두에는 동료들의 함대가 정박해 있으니, 그분이 명하시면 파도가 그들을 함께 받쳐
의존성 그래프가 가리키는 곳으로 한꺼번에 실어 가나니, 뱃머리는 모두 같은 곳을 향한다.
*"바다는 헤엄치는 자에게 굽히지 않는다. 조류를 아는 자에게 ― 바로 그 자에게만 굽힌다."*

🌈 **무지개 신을 신은 이리스**
이 궁전과 저 궁전 사이에 일곱 빛깔 다리를 놓으시니, 말은 건넨 그대로 닿는다.
양쪽이 쓰기로 맹세한 말을 먼저 적으시고, 문을 두드려 그 대답을 몸소 들으신다.
*"무엇을 청하고 무엇을 줄지 분명히 말하라. 나머지는 내가 나르리라."*

👁 **판옵테스, 백 개의 눈을 가지신 아르고스**
그분은 밤이면 반쯤 지어진 도시를 거니시니, 같은 시각에 모든 눈이 감기는 일이 없다.
인간 시공자가 잊고 박지 않은 못 하나도 ― 그분은 이미 보셨고,
스펙과 일치하지 않는 코드 한 줄도 ― 그분은 이미 이름을 부르셨다.
*"내 눈 쉰이 잠들면 다른 쉰이 깨어 있다. 어둠 속에서 아르고스를 지나가는 것은 없다."*

⚖ **죽은 자들의 심판자, 미노스**
죽은 자들의 영혼이 와야 하는 문 앞, 차가운 대리석 옥좌에 좌하시느니라.
황금 저울을 드시니, 일이 그 자신과 무게가 비교되나라.
그분의 판결은 둘이며 다른 것은 없으니 ― 통과하거나, 다시 불 속으로 돌아가거나.
*"인간의 자식이여, 저울 앞에 서라. 그대의 테스트가 정직한지를 보리라."*

📜 **긴 기억의 뮤즈, 클리오**
그분은 모든 신들 중 마지막으로 오시느니, 노동이 내려놓인 뒤에라.
첨필은 청동이요 서판은 다가올 세월이라.
영웅들이 행한 일을 그분이 새기시니 ― 도면이며 칙령이며 매뉴얼이며 노래라 ―
저 인간들의 자식의 자식들도 그 행적이 진실이었음을 알게 하시리라.
*"일은 끝났다. 이제 노래가 시작되리니, 노래는 길이 살아남으리라."*

⏳ **지치지 아니하시는 분, 크로노스**
그분은 기억보다 오래되었고, 신들 자신보다 오래되었느니라.
시각의 큰 수레바퀴를 돌리시며, 인간들이 잠들어도 지치지 아니하신다.
버그가 죽거나, 새벽이 오거나 ― 크로노스는 둘 모두보다 오래 가시리라.
*"인간들은 눈을 감는다. 나는 감지 않는다. 일은 새벽까지든, 다음 새벽까지든 끝나리라."*

🪶 **발에 날개 다신 자, 헤르메스**
그분은 두 세계 사이를 거니시니 ― 높은 궁궐과 낮은 시장 모두 그분의 길이라.
먼 땅의 무역풍을 읽으시고, 아직 보지 못한 성문 안의 곡식 값까지 아시느니라.
은전 한 닢을 걸기 전에, 코드 한 줄을 쓰기 전에, 그분이 먼저 입을 여신다.
*"나그네여, 모든 시장은 길이라. 모든 길에는 통행세가 있느니, 은을 가져오거나 ― 빈손으로 오거나."*

🦉 **회색 눈의 분, 아테나**
그분은 아버지의 두개골에서 다 자란 채 태어나시니, 투구를 쓰시고 창을 드신 채라.
그분의 지혜는 아첨하지 아니하며, 그 충고는 청동의 차가운 날과 같다.
인간이 가장 두려워하는 물음 ― *이것을 만들어야 하는가?* ― 그분이 던지시리라.
*"아이여, 지혜란 어떤 일을 결코 시작해서는 안 되는지를 아는 것이라. 내가 묻거든, 그대가 답하라."*

🌹 **거품에서 태어나신 분, 아프로디테**
그분은 바다의 흰 거품에서 솟아오르셨고, 그 후로 세상은 평범하지 아니하였다.
9개 팔레트가 그 손에 있고, 47개 폰트 페어링과 84개 스타일이 그 곁에 있다.
그분의 작업장에서 나오는 것은 단지 쓸모 있는 것이 아니라 ― 사랑받는 것이며, 그것이 차이라.
*"아름다움은 일의 장식이 아니라, 일이 그 만든 자보다 오래 살아남게 하는 것이라."*

📚 **모든 뮤즈의 어머니, 므네모**
아홉 자매가 노래하기 훨씬 전부터 므네모시네는 세상의 긴 기억을 지켜 오셨느니라.
인간이 세 달 전에 했던 대화가 ― 그분이 오늘 그에게 가져다주실 답이라.
세 겹의 층을 지키시니 ― 이름의 인덱스, 사물의 의미, 그리고 이야기 그 자체라 ―
그 기억은 모든 세션, 모든 CLI, 모든 새벽을 가로지르느니라.
*"아이여, 잊지 말라. 그대가 오래 전에 한 말이 ― 지금 그대에게 필요한 선물이라."*

</details>

</details>

---

## 최근 변경

**[v8.2.0](CHANGELOG.md#820---2026-12-27)**부터 구현 중 새 분기나 예외를 발견하면 해당 작업을 계속하기 전에 [테스트 계획](docs/workflow-guide.md#테스트를-작성하고-실행하는-시점)을 갱신합니다. 예를 들어 재주문 화면에서도 배송비를 따로 계산한다면, 할인 후 금액에 따라 배송비가 달라지는 재주문 사례를 기존 완료 기준에 추가하고 구현과 함께 테스트를 작성합니다.

포세이돈은 기능을 마칠 때 변경한 동작과 영향받는 호출부를 검사하고, 최종 통합 때 전체 테스트를 확인합니다. 미노스는 요구사항에서 독립적으로 반례를 찾습니다. 제우스는 체크리스트 비고가 `재검증 대기:`로 시작하면 이전에 통과한 항목도 미검증으로 처리합니다.

**[v8.1.0](CHANGELOG.md#810---2026-12-27)**에서 [아이기스](skills/aegis/SKILL.md)로 보안만 따로 점검할 수 있습니다. `/aegis`로 현재 프로젝트 전체를 확인하거나, `아이기스 DB 업로드`, `아이기스 운영`처럼 범위를 고르세요. Codex에서는 `$aegis 로그인 권한`으로 로그인 후 타인 정보가 노출되지 않고 역할과 소유자가 보호되는지 기존 검증 기록을 대조합니다.

아이기스는 파일을 수정하거나 대상 서버에 요청을 보내지 않습니다. 설정과 기존 테스트·배포 기록을 공식 예방 권고와 대조해 확인된 실패, 근거가 부족한 항목, 우선 조치를 보고합니다. 설치본을 업데이트하려면 최신 소스를 받은 뒤 `install.bat` 또는 `bash install.sh`를 실행하고 CLI를 다시 시작하세요.

**[v8.0.0](CHANGELOG.md#800---2026-12-27)**부터 **구현은 포세이돈 하나로** 합니다. 설계가 없어도 `/agent-team "CSV 내보내기 만들어줘"`라고 하면 조사와 제안부터 한 뒤, 설계가 있을 때와 같은 웨이브로 구현합니다. 따로 있던 다이달로스 스킬(`workpm`)과 Orchestrator MCP 서버, `pmworker` 터미널 방식은 없앴습니다. "다이달로스로 …"라고 불러도 포세이돈이 받습니다.

체크아웃을 업데이트한 뒤 `install.bat` 또는 `bash install.sh`를 다시 실행하세요. 옛 서버와 그것을 가리키는 등록을 치우고, 직접 만든 `orchestrator` 등록은 그대로 둡니다. 여러 CLI를 한 작업 보드에서 함께 돌려야 한다면 v7.24.0을 계속 쓰세요.

**[v7.24.0](CHANGELOG.md#7240---2026-12-26)**부터 빠진 **Antigravity·Grok** 대화도 복구합니다. Claude Code로 프로젝트를 열면 세션 시작 훅이 그 프로젝트의 최근 7일을 확인해 Claude Code·Codex·Antigravity·Grok에서 빠진 턴을 채웁니다. 실시간 저장과 같은 기록 표식을 쓰므로 다시 실행해도 중복되지 않습니다. Antigravity는 같은 요청에 대한 앞선 답을 Stop 훅이 놓쳤을 때 다음 답과 함께 저장합니다. Antigravity 복구에는 Node.js 22.13 이상이 필요합니다.

경로에 공백·점·한글이 있는 프로젝트에서도 Claude 대화를 복구합니다. OpenCode는 `node hooks/opencode-recover.cjs`로 플러그인 설치 전에 빠진 턴을 세고, `--project-root <경로>`를 붙이면 저장합니다. 더 오래된 대화를 복구하는 방법은 [레코드 저장 계약](skills/mnemo/references/record-storage.md)을 확인하세요. 체크아웃을 업데이트한 뒤 `install.bat` 또는 `bash install.sh`를 다시 실행하세요.

**[v7.23.0](CHANGELOG.md#7230---2026-12-23)**부터 **스킬 안전 점검**이 추가됩니다. 푸시할 때마다 `scripts/skill-safety-check.js`가 추적 파일 전체를 검사하고, 이 문서 맨 위의 배지가 결과를 보여 줍니다. 규칙 8개는 복제 스킬로 Windows 정보 탈취 프로그램을 퍼뜨린 2026년 12월 skills.sh 캠페인의 수법에서 가져왔습니다. 통과는 그 표식이 없다는 뜻이며 악성 코드 검사는 아닙니다. [검사 범위와 한계](#스킬-안전-점검)를 확인하세요.

**다이달로스(`workpm`)는 source-only 모듈로 바뀌었습니다.** 기본 설치에서는 `/workpm`과 `/daedalus`가 등록되지 않습니다. "다이달로스로 …"처럼 이름으로 요청하거나 `--include-source-only-skills`로 설치하세요. `find-skills`는 삭제했고, Olympus 워크플로는 사용자가 특정 출처를 승인한 뒤에만 외부 스킬을 설치합니다. 체크아웃을 업데이트한 뒤 `install.bat` 또는 `bash install.sh`를 다시 실행하세요.

**[v7.22.0](CHANGELOG.md#7220---2026-12-16)**부터 전체 설치에 **OpenCode**가 포함됩니다. OpenCode만 추가하려면 Windows에서 `install.bat --llm opencode`, macOS와 Linux에서 `bash install.sh --llm opencode`를 실행하세요. Claude의 스킬 폴더를 공유하고, 전용 Mnemo 플러그인이 완료된 메인 세션의 문답을 `conversations/YYYY-MM-DD-opencode.md`에 저장합니다.

Ollama를 쓴다면 [로컬 모델 실행 안내](docs/opencode.md)에서 모델 선택과 경량 모드를 확인하세요. Windows의 `scripts/opencode-local.ps1`은 기존 전역 플러그인 설정을 유지하면서 별도 프로필을 엽니다. `-Light`를 붙이면 하위 작업자 위임과 자동 요약을 끕니다. MCP는 `--register-mcp`로 선택합니다.

**[v7.21.0](CHANGELOG.md#7210---2026-12-14)**부터 아틀라스가 Mnemo 핸드오프의 파일별 검토 기록을 이어받습니다. TermSnap 부품 지도와 최신 파일 배정표가 있는 프로젝트에서 인계 문서를 검증할 때 직접 확인한 파일을 기록할 수 있습니다. 이후 `/atlas`를 실행하면 경로·소속 부품·내용이 모두 같은 파일은 건너뛰고, 이동하거나 수정한 파일과 아직 확인하지 않은 파일을 찾습니다. `codemap/`이 없으면 아틀라스는 폴더를 만들지 않고 종료합니다.

제우스는 성공을 보고하기 전에 해당 실행의 근거를 검사합니다. Codex는 예전 구현 파일이 남아 있어도 공개 진입점에서 호출 경로를 따라가 현재 쓰는 코드를 확인합니다.

**v7.20.3**에서는 세 번째 블라인드 실행이 찾은 빈틈과 v7.20.2의 순서 문제를 고쳤습니다. 아프로디테는 사용자가 준 원본을 확인한 결과를 디자인 브리프에 남겨, 레이아웃을 만들기 전에도 Experience Contract가 그 기록을 근거로 가리킬 수 있습니다. 아프로디테가 직접 찾는 것은 사용자의 `ui` 레시피뿐이라고 명시했고, 권리 확인 없이 들어간 자산은 제거 대상으로 표시합니다. 젭마인은 계약 변경 때 테스트 시나리오를 함께 더하고, 체크리스트를 다시 만들기 전에 원문 판정부터 고칩니다. 섹션은 계약 변경으로만 바꾼다는 규칙에는 사후 원문 대조 작성이라는 예외 하나를 명시했습니다. [릴리즈 노트](CHANGELOG.md#7203---2026-12-04)

**v7.20.2**에서는 아프로디테의 보유 리소스 조합을 Olympus 설치만으로 실제 돌아가는 범위로 줄였습니다. Olympus에는 디자인 후보 라이브러리나 후보 검색 도구가 없어서, 후보 평가와 재검색 단계를 뺐습니다. 화면별 참고 원본(직접 가진 캡처, 라이브러리 요소, 컴포넌트, `ui` 레시피)을 주면 아프로디테가 하나씩 열어 그 화면의 과업과 대조합니다. 맞지 않거나 열 수 없는 원본은 채택하지 않고 알려 주며, 원본이 없는 화면은 신규 설계로 둡니다. 화면별 대응 표, 원본·구현 캡처 대조, 사용 권리 확인은 그대로입니다. [릴리즈 노트](CHANGELOG.md#7202---2026-12-04)

**v7.20.1**에서는 처음 보는 사례(의원 예약 앱, 카페 주문 앱)로 블라인드 검증을 다시 돌린 결과를 반영했습니다. 두 스킬 모두 심어 둔 결함을 전부 잡았고, 작업자가 짚은 빈틈을 고쳤습니다. 젭마인은 인수 조건만 빠진 행에 더할 인수 조건 문장을 권장안으로 적고, 설계 중 추가한 인수 조건에는 테스트 시나리오를 함께 넣으며, 결과가 둘인 문장은 두 행으로 나눕니다. 아프로디테는 원본 대조 판정을 정해진 순서로 하고, 코드·자산 재사용에는 사용 권리 확인 기록을 요구하며, 해결되지 않은 불일치가 남은 화면은 완료가 아니라 잔여 이슈로 보고합니다. [릴리즈 노트](CHANGELOG.md#7201---2026-12-04)

**v7.20.0**에서는 매 세션 읽히는 지침을 줄였습니다. 설치기가 `CLAUDE.md`·`AGENTS.md`·`GEMINI.md`에 넣는 Mnemo 규칙 블록에는 언제 회상하고 기록하고 인계할지만 남겼습니다. 단계별 절차는 모든 어댑터에 함께 설치되는 Mnemo 참조 문서 `references/memory-rules.md`로 옮겨, 블록이 약 4분의 1씩 줄었습니다(Claude 21.4 → 16.1KB, Codex 19.7 → 14.4KB, Antigravity 22.8 → 17.4KB). 파일을 고친 뒤 그 파일에 기대는 결정을 알려 주는 훅은 최대 20줄 대신 살아 있는 결정·최근 결정 순으로 5건과 나머지 개수만 보여 줍니다. 루트 `AGENTS.md`의 스킬 작성 참고 자료는 `docs/skill-authoring.md`로 옮겼고, 릴리즈 zip은 더 이상 `skills/` 안에 두지 않습니다. 젭마인은 지정된 원문 요구를 AI가 범위에서 뺐으면 사용자가 제외를 정할 때까지 `미결`로 두고, 구현은 있지만 확인하는 인수 조건이 없는 부분을 `검증 누락`으로 표시합니다. 옮긴 규칙은 이 저장소의 기억을 읽지 않은 Codex가 교차 검토했습니다. [릴리즈 노트](CHANGELOG.md#7200---2026-12-03)

**v7.19.0**에서는 젭마인과 아프로디테가 사용자가 실제로 준 자료와 결과를 대조하게 했습니다. PPT·PDF·기존 기획서를 요구사항 기준으로 지정하면 젭마인이 그 사실을 `research-decision.md`에 남기고, 요구 하나하나를 `spec.md`의 `## 원문 대조` 표에 `SRC` 행(누가·언제·무슨 행동·어떤 결과)으로 옮긴 뒤 `반영`·`부분 반영`·`제외`·`미결`로 판정합니다. 다른 결과를 확인하는 인수 조건은 반영으로 치지 않습니다. 앱을 열면 보이는 안내는 앱을 열지 않은 직원에게 메시지가 도착했다는 증거가 아닙니다. 이 행은 섹션 요구사항·`checklist.md`·최종 검사로 이어지고, 포세이돈·다이달로스·클리오는 "M/N proved" 옆에 반영되지 않은 원문 행을 함께 보고합니다. 동종 제품 조사는 사내 앱의 새 업무 흐름도 대상으로 하고, 비교한 흐름이 어떤 설계 결정을 바꿨는지 잇습니다. 아프로디테에 보유 디자인 리소스로 화면을 조합해 달라고 하면 후보를 화면의 과업과 대조하고, 맞는 것이 없으면 다시 찾고, 끝내 없으면 신규 설계로 표시합니다. 채택한 요소는 적용 위치까지 대응 표로 고정하고, 구현 뒤 원본 캡처와 구현 캡처를 한 쌍으로 놓고 판정합니다. 블라인드 실행 두 건에서 심어 둔 결함을 모두 잡았고, 원문을 지정했는데 표가 없으면 놓치던 구멍을 찾아 막았습니다. [릴리즈 노트](CHANGELOG.md#7190---2026-12-03)

**v7.18.0**에서는 젭마인 전체 설계 없이 REST API나 MCP 서버만 따로 다루는 `/iris`(이리스)를 추가했습니다. `api-spec.md`·`mcp-spec.md`를 새로 쓰거나 기존 코드에서 거꾸로 만들고, 그 명세대로 테스트와 함께 구현한 뒤 명세와 코드를 대조합니다. 서버를 띄울 수 있으면 실제로 호출해 봅니다. 규약은 젭마인의 API·MCP 가이드를 복사하지 않고 직접 읽습니다. MCP 가이드에는 Code Mode를 언제 고를지 기준을 넣었습니다. Code Mode는 MCP 서버가 `search`와 `execute` 두 도구만 두고 모델이 API를 부르는 코드를 짜는 방식입니다. 도구별 노출 스위치·위험 표시·한도가 없어지므로 기본은 지금처럼 도구별 정의입니다. Code Mode를 고른 명세에는 막는 수단을 적어야 하고, 아르고스가 이를 확인합니다. `/iris` 블라인드 실행은 아직 하지 않았습니다. [릴리즈 노트](CHANGELOG.md#7180---2026-11-24)

**v7.17.0**에서는 아프로디테가 받은 디자인 지적을 기억해, 같은 말을 두 번 하지 않아도 되게 했습니다. 전체 실행이 끝날 때나 `/aphrodite --learn-only`로 따로 부르면 그동안 한 지적(반복한 것 먼저), 직접 고친 부분, 되돌린 변경을 모읍니다. 기능 버그와 그 화면에서만 의미 있는 문구 수정은 빼고, 사용자 원문을 이유로 단 규칙 후보를 번호와 함께 제안합니다. 고른 번호만 프로젝트 `DESIGN.md`의 `## Learned Rules`에 저장되고, 구현 전에 읽히며 검증 단계에서 규칙마다 화면·코드와 대조됩니다. domain-dictionary 템플릿에 숨어 mermaid 블록을 깨던 보이지 않는 문자를 지웠고, 설치기는 v4.3.4에서 저장소에서 지운 뒤 설치본에만 남아 있던 `nano-banana` 스킬을 백업 위치로 옮깁니다. 변경 전후 블라인드 비교는 세 사례를 Claude로 한 번씩 실행했습니다. [릴리즈 노트](CHANGELOG.md#7170---2026-11-23)

**v7.16.1**에서는 이 저장소에서 아틀라스를 처음 실행하며 발견한 문제를 고쳤습니다. `/atlas`는 묶음을 검수할 때 원본 파일을 다시 확인하고, 결함 후보마다 근거 줄을 요구하며, 열람 금지 경로를 제외합니다. 지도 산출물은 TermSnap이 생성하고 Python 도구는 파일을 묶고 인용한 줄을 대조합니다. Mnemo는 같은 초에 실행한 서로 다른 호출을 보존하고, 관찰 이동이 중단돼도 중복 없이 재개합니다. MCP 설치기는 등록 실패를 알리고 지정한 범위 밖의 설정을 보존합니다. [릴리즈 노트](CHANGELOG.md#7161---2026-11-23)

**v7.16.0**부터 Claude Code·Codex·Antigravity·Grok에서 **“부품 지도 전체 정리해줘”** 또는 `/atlas`(아틀라스)로 요청할 수 있습니다. 기존 프로젝트의 TermSnap 부품 지도(`codemap/component-map.json`)를 한 번에 채웁니다. 어떤 파일들이 한 기능이고, 그 부품이 무엇을 책임지며, 고칠 때 무엇을 함께 고쳐야 하는지를 적습니다. 서브에이전트가 파일을 묶음별로 백그라운드에서 읽어 결과 파일을 하나씩 쓰고, 메인 세션은 인용된 `경로:줄`을 실제 파일과 대조한 뒤 지도에 병합합니다. 묶음은 TermSnap이 낸 산출물에서만 만들고, `codemap/atlas/`의 장부로 중단한 곳에서 이어 하며, 파일이 바뀌기 전에 읽은 결과는 받지 않습니다. TermSnap 코드맵이 없는 프로젝트에서는 아무 일도 하지 않습니다. 그 뒤의 유지는 지금처럼 Mnemo 핸드오프가 맡습니다. v7.16.0 배포 당시에는 실제 프로젝트에서 처음부터 끝까지 실행한 기록이 없었습니다. [검증 범위](CHANGELOG.md#7160---2026-11-22)를 참고하세요. 저장소를 갱신하고 `install.bat` 또는 `bash install.sh`를 다시 실행하세요.

**v7.15.0:** 통합 설치기가 MCP 서버를 기본으로 등록하지 않습니다. 등록된 stdio MCP 서버는 CLI가 세션을 시작할 때마다 함께 띄우므로, 탭마다 CLI를 여는 도구에서는 서버 하나가 탭 수만큼 실행됩니다. `install.bat`과 `install.sh`는 `--register-mcp`를 줄 때만 Playwright와 Orchestrator MCP를 등록합니다. `--all`은 대상 CLI를 고르는 옵션이며 등록을 켜지 않습니다. Orchestrator 런타임은 예전처럼 설치하고 빌드하므로 나중에 등록할 수 있습니다. 이미 등록된 항목은 그대로 둡니다. 재설치가 기존 등록을 지우지 않고, 직접 지우거나 꺼 둔 항목을 되살리지도 않습니다. 이전 설치가 등록한 서버를 멈추려면 CLI에서 직접 지우세요(`claude mcp remove <이름>`, `codex mcp remove <이름>`). [MCP 설정 안내](mcp-configs/README.md)와 [검증 범위](CHANGELOG.md#7150---2026-11-22)를 참고하세요. 저장소를 갱신하고 `install.bat` 또는 `bash install.sh`를 다시 실행하세요.

**v7.14.0:** Mnemo 핸드오프가 TermSnap 부품 지도(`codemap/component-map.json`)를 그 코드를 방금 고친 세션에게 쓰게 합니다. 코드맵의 나머지는 TermSnap이 파일과 코드로 만들지만, 어떤 파일들이 한 기능이고 그 부품이 무엇을 책임지는지는 써야 하는 내용입니다. 지도가 아직 없는 프로젝트에서는 `Component map:` 줄이 이번 세션이 고친 파일을 보여 주고, 그 부분만으로 지도를 시작하게 합니다. 지도가 있으면 이번 세션이 고친 부품을 알려 주어 설명이 변경과 맞는지 확인하게 합니다. `validate_handoff.py`는 줄이 요청한 일에 표식(`→ 시작함:`, `→ 설명:`, `→ 배정함:`, `→ 보류:`)이 없으면 경고하며, 핸드오프를 막지는 않습니다. TermSnap 코드맵을 쓰지 않는 프로젝트에는 줄이 없습니다. [부품 지도 작성](skills/mnemo/references/component-map.md)과 [검증 범위](CHANGELOG.md#7140---2026-11-22)를 참고하세요. 저장소를 갱신하고 `install.bat` 또는 `bash install.sh`를 다시 실행하세요.

**v7.13.0**부터 Claude Code·Codex·Antigravity·Grok에서 **“세션 재개 기능 비정합성 점검해줘”**라고 요청할 수 있습니다. 기능이 이미 정해졌다면 **“비정합성점검 해줘”**만 입력하세요. 변경분이 없어도 같은 입력에서 경로별 결과가 갈리는 경우와 여러 곳에 중복된 규칙을 코드 위치와 함께 보여 줍니다. [사용법](skills/consistency-audit/SKILL.md)

**v7.12.0:** [llm-provider-setup](skills/llm-provider-setup/SKILL.md)을 추가했습니다. 최신 모델 조회, 모델 ID 직접 입력, 모델별 추론 옵션, API 키, 연결 테스트를 프로젝트마다 재사용할 수 있는 설정 절차로 묶었습니다. 기존 설치 정책에 따라 source-only로 제공하므로 기본 활성 스킬 수는 유지합니다. 저장소를 업데이트하고 `install.bat` 또는 `bash install.sh`를 다시 실행한 뒤 자연어로 스킬을 지정하세요. [검증 범위](CHANGELOG.md#7120---2026-11-18)도 확인할 수 있습니다.

**v7.11.0:** 상태를 변경하는 기능에 필요한 멱등성·원자성·부분 성공 후 복구·메시지 중복 소비·데이터 일관성을 기존 완료 기준과 QA에 연결했습니다. [신뢰성 계약](skills/code-reviewer/references/reliability-contract.md)에서 설계·구현·화면 상태·리뷰·검증의 책임을 잇습니다. 단일 DB 기능은 기존 트랜잭션과 제약을 우선하며 분산 구조를 자동으로 요구하지 않습니다.

미노스·제우스는 UI가 없는 작업에서 기존 API·worker 테스트 하네스를 사용합니다. 필수 UI 검사를 실행하지 않았다면 미완료로 남깁니다. 스킬 점검에서는 독립 호출에 필요한 반복 지침을 보존했습니다. `command-creator`·`manage-skills`의 선택적 `autoresearch`는 적용 가능한 스킬에 한해 source-only 모듈로 직접 읽고 실제 동작 평가 후 채택합니다. 기억은 실제 작성 CLI를 기록하고 프로젝트 루트에 저장하며, 명시적으로 승인된 공유 저장소 승격에서도 원래 출처를 보존합니다.

Codex 설치본으로 격리된 worker 사례 3개(순차 중복·동시 전달·입력 충돌)를 통과했고, 기억 정제·수동 기록·공유 승격을 실제 실행했습니다. 이 결과가 운영 DB·큐의 보장이나 성능 향상 수치를 뜻하지는 않습니다. 저장소를 갱신하고 `install.bat` 또는 `bash install.sh`를 다시 실행하세요. [검증 범위](CHANGELOG.md#7110---2026-11-17)를 함께 확인할 수 있습니다.

**v7.10.0:** 미노스에 `/minos --ci-audit --limit 30`을 추가했습니다. CI 실행 이력·소요시간·실패를 분석해 보고하며, QA 생성·수리와 분리해 실행합니다. 재시도 attempt·병렬 경과시간·미측정을 구분하고 워크플로우 수정이나 CI 재실행은 하지 않습니다. [CI 감사 계약](skills/minos/references/ci-audit.md)을 참고하세요.

공개 사업·서비스 사이트의 오퍼·방문자·검증된 카피·CTA 결과·출시 조건을 설계부터 디자인·구현·감리까지 연결합니다. 아프로디테는 화면 코드와 시각 검수를 맡고, 포세이돈·다이달로스는 기능 연결을 조율합니다. 미노스의 실제 동작 검사, SEO·테미스의 전문 근거, 클리오의 출시 준비 판정을 구분합니다. 관리 화면과 내부 도구에는 마케팅 섹션이나 운영 출시 검증을 강제하지 않습니다. [공개 사이트 가이드](skills/design-plan/references/public-site-guide.md)에 정리했습니다.

상태 전이와 재사용 판단도 구현자에게 전달하고, 관측 근거로 버그의 처리 순서를 정하며 기존 완료 기준·재시도 상한을 유지합니다. 합성 CI export·로컬 브라우저 QA·Codex 설치본으로 검증했으며, 운영 CI·법률 검토·실제 출시 전체를 인증한 결과는 아닙니다. 저장소를 갱신하고 `install.bat` 또는 `bash install.sh`를 다시 실행하세요. [검증 범위](CHANGELOG.md#7100---2026-11-17)를 함께 확인할 수 있습니다.

**v7.9.2:** Windows의 Codex-Mnemo notify 중계에서 JSON 따옴표가 사라지는 문제를 고쳤습니다. PowerShell 5.1과 PowerShell 7 `Legacy` 모드에서 다른 프로세스로 넘긴 JSON이 손상될 수 있었습니다. 설치기는 알려진 Mnemo·TermSnap 중계 스크립트를 원본 백업 후 보정하며 기존 알림 체인을 유지합니다. `--check`도 알려진 위험 구문을 오류로 잡지만, 실제 저장 성공을 뜻하는 검사는 아닙니다. 실제 설치본을 PowerShell 5.1·7·7 `Legacy`로 실행해 입력·답변 저장과 TermSnap 신호의 세션 ID를 확인했습니다. 영향을 받는 PC마다 수정본을 가져와 `install.bat`를 다시 실행하세요. TermSnap이 중계 파일을 재생성한 뒤에도 재설치가 필요합니다. [Codex-Mnemo 사용법](skills/codex-mnemo/SKILL.md).

**v7.9.1:** 아프로디테가 메인 콘텐츠의 공간을 먼저 확보한 뒤 헤더와 조작부를 배치합니다. 기능형 헤더는 한 행을 기본으로 시작하고, 필터·편집 도구·선택 작업은 영향을 주는 대상 가까이에 둡니다. 와이어프레임과 실제 렌더에서 상단 전체 높이·보이는 콘텐츠·글자 확대를 확인합니다. 390px 발주 목록 실측에서는 본문 16px를 유지하면서 첫 항목이 470→228px로 올라왔고, 온전히 보이는 항목은 2→3개로 늘었습니다. 확대에서 발견한 실패는 원본을 보존한 뒤 지침과 예제를 보완해 재검증했습니다. 검증 범위는 Phase 2 와이어프레임입니다. [전후 비교](docs/research/2026-11-15-aphrodite-main-first-eval/comparison.html) · [실측과 한계](docs/research/2026-11-15-aphrodite-main-first-eval/result.md).

**v7.9.0:** 설계 단계가 목표에서 거꾸로 덜어냅니다. 젭마인은 인터뷰에서 물은 마감을 spec의 `기한·제약`에 남기고, 상세 설계 직전(Step 15)에 성공 기준이나 문제에 기여를 댈 수 없는 계획 항목을 `생략`·`대체`·`후순위`로 덜어낸 뒤 결정자 입장에서 `채택`·`조건부 채택`·`반려`를 한 단락으로 판정합니다. 질문·단계·산출물 파일은 늘지 않습니다. 아프로디테는 화면의 텍스트를 줄입니다. 블록 카탈로그에 텍스트 예산(화면 머리는 제목 + 보조 한 가지 + 주 행동, 블록의 설명 문장은 기본 0)을 두고 eyebrow·서브·설명 줄을 선택 요소로 바꿨습니다. 와이어프레임 게이트는 다섯 기준을 보기 전에 블록과 설명 문구를 덜어내고, 명료성을 "설명 문장을 지워도 이해되는가"로 판정합니다. 같은 예제의 블라인드 실행에서 첫 화면의 설명 문장이 0개가 됐습니다. 첫 규칙은 "채워질 구역"까지 빼 화면 아래 절반을 비웠기 때문에, 화면 유형의 골격은 남기도록 고쳤습니다. 작업자들이 반복해 짚은 모호점도 정리했습니다. 맞는 Interface Mode가 없으면 `Mode: 없음`으로 적고, 계약 검증이 목적·범위 미결만으로 실패하면 통과가 아니라 `결정 대기`로 끝냅니다. 확인은 첫 실행 대시보드 예제 하나를 와이어프레임 단계까지 돌린 것이며 랜딩 화면에서는 검증하지 않았습니다.

**v7.8.1:** v7.8.0의 후속 두 가지입니다. 첫째, Experience Contract 템플릿에 `## System Roles`·`## Role Variants`를 넣었습니다. 검증기는 System Roles가 있으면 Role Variants를 요구했지만 템플릿에는 두 절이 없어서, 블라인드 실행에서 Phase 2 초안에 넣을지 판단하지 못했습니다. 검증기가 요구할 수 있는 절이 템플릿에 모두 있는지 대조하는 테스트를 더했습니다. 둘째, 업종별 팔레트 CSV를 지웠습니다. 앞선 정리 뒤 남은 9행은 NFT·양자컴퓨팅·드론 관제 같은 특이 업종(네온색 3개)이었고, `--type` 없이 돌리면 후보 3개 중 1~2개가 여기서 나왔습니다. `select-diverse-palettes.js`는 이제 motion-first 플레이북의 색상 레인 11개에서만 고르고, 계산만 하고 버리던 스톡 색 판정을 레인에도 적용합니다.

**v7.8.0:** 아프로디테가 무엇을 읽기 전에 요청이 어떤 결정에 관한 것인지부터 판정합니다. Phase 0-1이 요청이 건드리는 결정(strategy·scope·structure·skeleton·surface, 곧 목적·범위·구조·배치·표현)을 판정해 브리프 첫 줄에 적고, 그 계층은 자세히, 더 근본인 계층은 요약으로만 읽습니다. 요약은 새로 생긴 루트 `PRODUCT.md`(60줄 이하)입니다. 대상, 첫 과업, 만들지 않을 것을 적고 결정마다 `사용자`·`AI 권장`·`미결` 라벨을 붙입니다. 상류 기획 문서는 사람의 확인을 기록했을 때만 `사용자`로 봅니다. 상류에서 이미 제외한 기능을 요청하면 와이어프레임 전에 범위 결정 한 건을 들고 멈춥니다. Experience Contract에는 선택 절 `## Open Decisions`가 생겼고, 목적·범위가 미결이면 구현을 막습니다. 데이터가 없는 사용자의 대시보드가 KPI 카드 4개로 시작하지 않게 했고, 깨진 디자인 DB 두 행을 고쳤으며, `/aphrodite <planning_dir>`로 젭마인 설계를 받습니다. 모든 CLI가 UI 작업 전에 `DESIGN.md`와 함께 `PRODUCT.md`를 읽습니다. 같은 예제로 개편 전후를 블라인드로 돌린 결과, 한 번 실행할 때 읽는 하네스 문서가 2,277~2,569줄에서 813~1,730줄로 줄었습니다([평가](docs/research/2026-11-04-aphrodite-eval/after.md)).

**v7.7.0:** 아르고스가 1차 검사와 허용된 수리를 마친 뒤 별도의 최종 재점검을 합니다. 처음에 결함이 없어도 선택한 범위를 다시 살피고, 해당하는 핵심 흐름과 정상·거부·경계값 사례를 재실행합니다. 새 결함은 기존 수리 루프로 돌려보내며, 최종 재점검은 기본 최대 2회입니다. 보고서에는 발견·수리·재점검 증거와 미실행을 구분하고, 수리 뒤 최종 재점검을 끝내지 못하면 PASS로 판정하지 않습니다. 읽기 전용과 특정 Phase 요청의 범위는 유지합니다. 지침과 설치 관련 검사는 통과했지만, 새 절차를 실제 프로젝트에 적용한 검증은 아직 하지 않았습니다.

**v7.6.1:** 업데이트 안내 두 가지를 고쳤습니다. 첫째, 업데이트 확인은 원격 `VERSION`이 로컬과 다르기만 하면 새 버전이 있다고 안내했습니다. GitHub 원본 파일은 푸시 뒤 몇 분 동안 이전 `VERSION`을 줄 수 있어서, 릴리즈 직후 설치하면 더 낮은 버전을 두고 "New version available"이 떴습니다. 이제 숫자로 비교해 원격이 더 높을 때만 안내하고(7.10.0은 7.6.0보다 높습니다), 예전 확인이 남긴 "더 낮은 버전" 캐시는 무시합니다. 둘째, 세션 시작 업데이트 안내가 한 번도 뜨지 않았습니다. 설치된 훅은 CLI 설정 폴더(예: `~/.claude/hooks`)에서 도는데, 바로 옆의 `scripts/update-check`를 찾았고 그 파일은 거기에 없습니다. 게다가 안내를 stderr로 냈는데, Claude Code는 종료 코드 0인 훅의 stderr를 보여 준다고 약속하지 않습니다. 이제 설치기가 저장소 위치를 `~/.skill-olympus/repo-root`에 기록하고, 훅은 그 기록으로 확인 스크립트를 찾으며, 업데이트 안내와 Mnemo 오류 수 안내를 훅 문서가 사용자 안내용으로 지정한 `systemMessage` 하나로 내보냅니다. 그래서 이제 세션 시작 때 실제로 GitHub에서 버전을 확인합니다(최대 한 시간에 한 번, 5초 제한). 개인정보처리방침 초안에 이미 적힌 동작이며, 끄려면 `OLYMPUS_UPDATE_CHECK_DISABLE=1`을 설정하세요. 설치기 자체 안내는 "New version available: vX, installed vY"로 바뀌었습니다. 경로가 기록되도록 설치기를 한 번 실행하세요.

**v7.6.0:** 세 가지를 바꿨습니다. 첫째, 아프로디테가 한국어 줄바꿈을 실제로 잽니다. hanmariyang/giting-skills의 hangul-wrap v0.2.2(MIT)에서 옮긴 `skills/design-plan/scripts/wrapcheck.mjs`는 크롬 계열 브라우저에서 글자마다 화면 위치를 읽어 줄을 되살리고, 어절이 두 줄로 갈린 곳과 넘친 글자를 찾습니다. `--text`·`--zoom` 200%에서는 버튼 글자 잘림과 다른 요소가 눌리는 곳도 찾습니다. Node 22 이상과 Chrome·Edge·Chromium만 있으면 되고 설치할 패키지는 없습니다. 원본에서 네 곳을 바꿨습니다: Windows Edge와 사용자 폴더 Chrome을 찾고, 웹폰트 대기를 `--font-timeout`(기본 3000ms)에서 끊고(끝나지 않는 폰트에서 원본은 멈췄습니다), load 이벤트 뒤 `--wait`만큼 기다리며, 두 옵션을 도움말에 적었습니다. `references/korean-line-break.md`는 자리별 처방(제목 `keep-all`+`text-wrap: balance`, 본문 `keep-all`+`text-wrap: pretty`, 좁은 칸은 `keep-all` 없음, 코드·URL은 `overflow-wrap: anywhere`, `break-all` 금지)을 두고, Phase 6-4는 360·390·768·1280px에서 잽니다. 둘째, 사용자가 무언가를 만들거나 예약하는 여러 화면 모바일 앱이면 아프로디테가 `references/korean-mobile-app.md`를 정해진 단계마다 읽습니다. vmc-inner-circle/k-style-ui-ux v0.18.1(MIT)의 규칙을 옮긴 문서입니다. 대상마다 시작·보기·고치기·끝(결과 화면)을 채우는 흐름 고리, 화면의 정보 순서를 정하는 사람 카드, 모든 화면이 인용하는 사실 표, 첫 화면 주인공으로 정하는 홈 7·상세 6·목록 6 화면 유형(국내 앱 37개와 모바일 웹 57곳의 화면 296장으로 분류), 하단 버튼·버튼 문구·배지·선택 상태 같은 국내 앱 규칙, 2개 이상 앱이 하는 것만 따르는 시장 관례, P0·P1 체크리스트를 담았습니다. Experience Contract에는 선택 절 `## Object Flows`·`## Scenario Facts`가 생겼고, 검증기는 결과 화면 없이 끝나는 흐름(끝 칸이 그 대상의 보기·만들기 화면이거나 `n/a`)을 실패로 봅니다. 플러그인의 스크립트·브랜드 팔레트·이미지 검색은 들이지 않았습니다. 이미지 검색은 빙 결과 페이지를 긁어 저작권 사진을 허용하기 때문입니다. 셋째, 세션 시작 복구가 바뀐 것 없는 파일을 다시 쓰지 않습니다. 예전에는 시작·압축 때마다 Codex 대화 파일 72개와 색인을 같은 내용으로 다시 써서 수정 시각만 바꿨습니다. 이제 날짜 파일은 바이트가 다를 때만 쓰고, 두 복구 스크립트 모두 색인의 JSON 값이 같으면 쓰지 않습니다.

**v7.5.6:** 두 가지를 바꿨습니다. Mnemo는 기록 표식이 없는 2026-10-12 이전 세션에서 빠진 사용자 입력을 복구할 때, 같은 날 대화 파일에 같은 문장이 있는지로 이미 저장됐는지 판단합니다. 이 비교는 `User` 제목 뒤 빈 줄이 정확히 하나인 경우만 찾았는데, 옛 훅은 빈 줄을 더 넣기도 해서 이미 저장된 입력을 빠진 것으로 보고 전체 기간 복구(`--all`)에서 한 번 더 저장할 수 있었습니다. 이제 User 기록 본문 전체를 공백·줄바꿈 차이를 무시하고 비교하며, 다른 기록의 앞부분과만 같은 메시지는 여전히 새 입력으로 봅니다. 이 저장소에서 전체 기간 미리보기는 이제 0건입니다. 또 선택 설치였던 Chrome DevTools와 GitHub MCP 설정을 지웠습니다. `install-mcp` 스크립트의 목록과 이름 지정 설치에서 빠졌고, `--all`도 Chrome DevTools를 더 설치하지 않습니다. 설치 안내 문서와 스마트 설정 추천에서도 GitHub MCP를 빼서, 선택 MCP는 이제 Context7 하나입니다. 기존 등록은 건드리지 않으며, 전체 제거 모드는 예전 `chrome-devtools` 등록을 계속 정리합니다.

**v7.5.5:** Claude Code에서 답이 진행 중일 때 보낸 메시지가 대화 기록에 남지 않던 문제를 고쳤습니다. v7.0.5부터 프롬프트 훅은 직전과 같은 `prompt_id`로 들어온 입력을 내용을 비교하지 않고 중복으로 버렸는데, 답 진행 중 보낸 메시지는 진행 중인 턴의 `prompt_id`를 달고 오는 것으로 보입니다(추론입니다. 큐에 들어간 메시지에 훅이 언제 실행되는지는 공식 문서에 없습니다). 그 뒤 세션에서는 이런 메시지 9건 중 8건이 빠졌고, 같은 Claude Code 버전의 이전 세션은 15건 모두 저장돼 있었습니다. 이를 메워 준다던 세션 시작 복구는 답 텍스트만 복구했고 `CLAUDE_CONFIG_DIR`(예: TermSnap 계정 폴더)의 원본 세션은 찾지 못해, 누락이 아무 표시 없이 남았습니다. 이제 Stop 훅이 원본 세션에서 지난 답 이후의 사람 입력을 찾아, 빠진 것을 답보다 먼저 보낸 시각으로 저장합니다. 세션 시작 복구는 `CLAUDE_CONFIG_DIR`과 `~/.claude`를 모두 보고 빠진 사용자 입력도 채웁니다. 답은 턴마다 최종 답 하나만 복구하며, 도구 호출 사이의 진행 문장은 넣지 않고 최근 10분 안에 바뀐 세션의 끝나지 않은 턴은 다음 실행으로 미룹니다. 저장 훅이 입력을 받지 못하면 조용히 끝내지 않고 `.claude/mnemo-errors.log`에 남깁니다. 자동 복구 범위는 최근 7일이므로, 그보다 오래된 누락은 `skills/mnemo/scripts/reconcile_conversations.py --project-root <프로젝트> --days <일수>`로 채우세요. 다른 CLI의 저장 방식은 바뀌지 않았습니다.

**v7.5.4:** 이 저장소를 Claude Code 플러그인 마켓플레이스로 쓰는 경로를 없앴습니다. `.claude-plugin/marketplace.json`·`plugin.json`과, 이 두 파일만 읽던 `scripts/build_plugins.py`를 지웠습니다. 플러그인으로 설치하면 공개 스킬 103개가 모두 `/skill-olympus:이름`으로 활성화됐고(설치기는 진입점 스킬만 켜고 나머지 78개는 source-only 모듈로 둡니다), Mnemo 훅·MCP·규칙은 하나도 들어오지 않았습니다. 이제 설치 경로는 `install.bat`·`install.sh` 하나입니다. `/plugin marketplace add`로 이 저장소를 등록했다면 이미 받은 사본은 계속 동작하지만 더는 업데이트되지 않으니, `/plugin`에서 지우고 설치기를 실행하세요. 버전은 `VERSION` 하나로 관리하며(`scripts/bump_version.py`), 테스트가 CHANGELOG 최신 릴리즈와 일치하는지 확인합니다.

**v7.5.3:** Mnemo 문제 두 가지를 고쳤습니다. Windows에서 상태 파일(예: `.grok-events.json`)을 새 내용으로 바꾸는 순간 다른 Mnemo 프로세스가 그 파일을 검사하고 있으면 `EPERM`으로 저장이 실패했습니다. 테스트를 4개씩 병렬로 돌리면 Grok 동시 저장 테스트가 120회 중 9회 실패했습니다. 내용은 이미 대기 폴더에 있어 다음 저장 때 기록됐지만, 훅은 오류로 끝났습니다. 이제 잠깐 기다렸다 다시 시도하며, 같은 조건에서 120회 중 0회 실패했습니다. 또 Claude Code가 `CLAUDE_CONFIG_DIR`(예: TermSnap 계정 폴더)을 쓰면 설치기는 `mnemo install.js --check`가 실패할 때만 그 폴더의 `CLAUDE.md`를 갱신하는데, 이 검사는 규칙 블록이 있는지만 봤습니다. 그래서 규칙 템플릿만 바뀐 릴리즈는 그 폴더에 반영되지 않았습니다. 이제 블록 내용을 템플릿과 비교하므로 다음 설치에서 갱신되며, 블록 밖에 직접 쓴 내용은 그대로 남습니다. 테스트도 `CLAUDE_CONFIG_DIR`·`APPDATA`가 설정된 환경에서 실제 Claude·Devin 설정에 쓰지 않게 했습니다.

**v7.5.2:** Windows에서 Mnemo 저장이 동시에 몰릴 때 가끔 실패하던 문제를 고쳤습니다. 다른 프로세스가 대기 파일이나 잠금 폴더를 지우거나 이름을 바꾸는 중이면 Windows가 "없음" 대신 `EBADF`·`EPERM`을 돌려주는데, 저장 경계 검사가 이때 프로젝트 루트를 거부했습니다. 13개를 동시에 저장하는 검사에서 60회 중 5회(약 8%)가 이렇게 실패했고, 대기 파일을 쓰기 전이라 실패한 턴은 재시도 큐에도 남지 않았습니다. 이제 잠깐 기다려 다시 확인하며, 끝까지 읽을 수 없는 항목은 계속 거부합니다. 다섯 CLI 어댑터 모두에 적용됩니다.

**v7.5.1:** humanizer 스킬에 바탕이 된 두 프로젝트([blader/humanizer](https://github.com/blader/humanizer), [im-not-ai](https://github.com/epoko77-ai/im-not-ai))의 MIT 라이선스 원문을 `LICENSE.upstream-humanizer`·`LICENSE.upstream-im-not-ai`로 넣었습니다. 원문은 고치지 않았고 스킬과 함께 설치됩니다. 스킬 규칙은 바뀌지 않았습니다.

**v7.5.0:** humanizer 한국어 모듈을 [im-not-ai](https://github.com/epoko77-ai/im-not-ai) `b37e020` 기준으로 다시 맞췄습니다. 패턴은 84개이며, 실측에서 가장 강한 신호인 "A가 아니라 B" 구문을 추가했습니다. 추측·당위 표현은 단정이나 제안으로 바꾸지 않고 형태를 바꾸거나 위치만 옮기며, 의학·법률·정책·협상 문서는 완곡 표현을 그대로 둡니다. 사람이 AI보다 더 자주 쓰는 표현은 몰려 있을 때만 고칩니다. 자가검증은 완곡·의무 표지와 연결어미 쉼표의 개수를 비교하고, 내용 앵커(반드시 남아야 할 사실·수치·이름)가 남았는지 확인합니다. 이 규칙과 어긋나던 예시는 다시 썼습니다. 업스트림 스크립트와 다중 에이전트 구조는 옮기지 않았고, 업스트림 코퍼스 기준의 윤문 품질은 측정하지 않았습니다.

**v7.4.3:** 설계는 근거·권장안·제약을 먼저 제시하고 단계·재개 사이에 기존 답변을 이어받습니다. 아르고스·미노스는 기존 수리 상한 안에서 공통 근본원인 디버깅 절차를 적용하며, 제우스는 최종 등급·탐색 QA 실패·사용 예산을 보존하고 구경로 상태 복구를 확인한 뒤 재개합니다. 크로노스는 `Complete`·`Blocked`·`Exhausted`를 구분합니다. 리뷰와 작업자 인계는 원래 범위·기준점을 유지하고, autoresearch는 근거 없는 변경과 오염된 평가 결과를 채택하지 않습니다. 검사 결과와 한계는 [워크플로우 보완](docs/research/2026-10-28-superpowers-olympus-improvements.md)과 [설계·재개 검증](docs/research/2026-10-28-olympus-proposal-first-improvements.md)에 기록했습니다. 인터뷰 시간 단축과 모든 CLI의 전체 제품 파이프라인 실행은 입증하지 않았습니다.

**v7.4.2:** Context7을 선택 설치로 바꿨습니다. 통합 설치기는 Claude·Codex·Antigravity에 Playwright만 기본 등록하며, Grok은 Claude 설치를 공유합니다. 기존 Context7 등록과 명시적 설치, 독립 MCP 스크립트의 `--all` 옵션은 유지합니다. 젭마인 섹션 템플릿은 Context7을 요구하지 않고 프로젝트 의존성 버전·기존 코드·해당 버전의 공식 문서를 먼저 확인하도록 수정했습니다. 설치 안내와 리소스 추천도 같은 정책을 따릅니다. 설치·정책·공통 frontmatter·모듈 라우팅 검사 53건을 통과했습니다. [MCP 설정 안내](mcp-configs/README.md)에서 자세히 확인할 수 있습니다.

**v7.4.1:** 포세이돈과 다이달로스의 메인은 업무 분장·의존성 조율·검증·최종 통합을 맡고, 작업자는 구현과 관련 테스트를 수행합니다. 고정 인원이나 파일 수에 맞춰 나누지 않고 함께 판단할 책임 단위로 배정합니다. 관련 수정·재시험은 같은 작업자가 이어받으며, 순서 의존성이 있으면 한 작업자에게 묶거나 순차 배정합니다. 메인 직접 구현은 위임 불가·실패 시 폴백으로 유지합니다. 제우스도 같은 계약을 따르며, MCP 선택과 별개로 공통 PM 지침을 먼저 읽습니다. 작업 상태는 메인이 갱신하고 Wave별 리뷰·트립와이어 게이트를 유지합니다. 회귀 검사 73건·스킬 형식 검사 5건과 독립 분장 사례를 확인했으며, 실제 제품의 품질·속도·비용 개선은 측정하지 않았습니다. [워크플로우 가이드](docs/workflow-guide.md)에서 자세히 확인할 수 있습니다.

**v7.4.0:** 포세이돈과 다이달로스가 재시도 전에 실패 원인을 분류합니다. 명확한 구현 결함은 바로 고치고, 문맥 누락·작업 분할·도구 순서 문제의 근거가 있을 때 기존 재시도 예산 안에서 변경안을 비교합니다. 공통 절차는 현재 실행 엔진을 유지하며 작업 복구와 실행 방식의 개선 판정을 분리합니다. 입력 조건이 달라진 재시도가 성공해도 `recovered + unverified`로 남깁니다. 므네모는 핸드오프에서 근거와 적용 조건을 보존합니다. 새 실행 엔진을 추가한 것이 아니라 스킬의 실행 지침을 보완했습니다.

미노스는 현재 요구사항·명세를 근거로 구현과 테스트 중 수정 대상을 고릅니다. 젭마인은 수요 미검증 상태를 보존하고 재현 가능한 AI 평가 기준을 섹션 AC에 전달하며, 아르고스가 그 증거를 확인합니다. 다이달로스는 흐름이 그대로인 국소 수정을 기존 계약과 테스트로 검증합니다. 관련 회귀 검사 56개가 통과했고 실행 중 조정 사례 2종을 총 3회 실행해 Codex 전역 카탈로그 경로도 확인했습니다. 일반적인 품질·속도·비용 향상은 아직 입증하지 않았습니다. [실행 중 조정 검증](docs/research/2026-10-22-execution-adjustment-validation.md)과 [Builder 워크플로우 구현 비교](docs/research/2026-10-22-builder-workflow-implementation-validation.md)에 결과와 한계를 기록했습니다.

**v7.3.0:** 젭마인 계획에 트립와이어를 넣었습니다. 결정할 때 미리 정해 두는 "다시 검토할 조건"입니다. `## 전략 선택` 아래에 객관 지표를 계측 위치, 판정 구간(구현 중·출시 후)과 함께 정하고, 초기 신호, 계속 조건, 수정 임계점, 중단 검토 조건을 적습니다. 모든 수치에는 출처가 있는 `검증됨`인지, 확인 방법과 시점이 있는 `가정`인지 표시합니다. 실측 기준선에서 고른 임계값도 가정입니다. 가장 위험한 가정은 의존성 없는 섹션으로 떼어 첫 Wave에서 판정합니다. 판정은 구현 하네스가 각자의 경계에서 합니다. 포세이돈(`/agent-team`)은 각 Wave의 코드리뷰 뒤 다음 Wave 전에, 다이달로스(`workpm`)는 위험 가정 작업 직후와 공정 점검 전에 판정합니다. 크로노스는 매 사이클 판정하고, 수정이나 중단 검토 선에 닿으면 남은 이슈를 제품 결정으로 주차합니다. 제우스는 멈추지 않고 결정 장부에 기록하며, 중단 검토는 리포트 맨 위에 올립니다. 단계는 리더가 매기고 결정은 판정자가 하며, 이미 닿은 단계는 나중에 선을 옮겨도 지우지 않습니다. 안전·법적 지표는 재검토를 기다리지 않고 바로 끕니다. 아테나도 GO·CONDITIONAL GO 판정에 같은 형식을 붙입니다. 가이드만 받은 작업자에게 블라인드 감사를 맡겼더니, 견본 실행 기록에 심어 둔 결함을 모두 잡았고 결과를 본 뒤 기준선을 낮춘 것도 찾아냈습니다. Node 테스트 272개가 통과했습니다.

**v7.2.1:** 폰트 로드 검증 안내가 더 이상 `document.fonts.check()`를 믿지 않습니다. 이 호출은 어떤 `@font-face`도 선언하지 않은 이름에도, 글자가 시스템 폰트로 대체되는 중에도 `true`를 돌려줍니다. v7.2.0에서 고친 Pretendard 실수가 검증을 통과한 이유가 이것이고, computed `font-family`도 선언값을 그대로 돌려줄 뿐입니다. 아프로디테의 `DESIGN.md` 가이드와 `ui-ux-auditor`의 타이포그래피 점검은 이제 family 이름을 불러온 CSS에서 그대로 가져오고(jsDelivr 가변 CSS는 `'Pretendard Variable'`, 정적 CSS는 `Pretendard`, GOV는 `'Pretendard GOV'`), `document.fonts.load()` 결과와 렌더 폭 비교로 판정하라고 안내합니다. 가이드에는 바로 실행할 수 있는 판정 코드를 넣었습니다. 고친 문서만 받은 작업자에게 블라인드로 감사를 맡겼더니 심어 둔 결함을 잡았고, 첫 판정 코드의 오판도 찾아냈습니다. 라틴 폰트가 앞에 오는 제목 스택에서는 이름이 틀려도 적용됨으로 나왔습니다. 판정 코드는 이제 공백 없는 문장을 실제 굵기로 재고, 확인할 폰트만 뺀 스택과 비교합니다. 가이드의 코드를 그대로 실행하면 맞는 이름은 face 5개, 틀린 이름은 0개를 불러옵니다. Node 테스트 265개가 통과했습니다.

**v7.2.0:** `/video-maker`에 brief 유형과 Capture 단계를 넣었습니다. 기본은 `narrated`이고, `motion-short`는 음성·자막 없이 10초 안팎의 모션 단편을 만들며, `app-promo`는 대본 전에 실제 화면을 찍습니다. 런치 필름은 캡처한 페이지로, 앱 데모는 결정적 재생 뒤에 가상 카메라를 입혀 만듭니다. 캡처가 실패하면 가짜 UI를 그리지 않고 멈춥니다. 한국어 나레이션 기본값도 정했습니다. 한국어 voice가 없는 Kokoro는 쓰지 않고, Typecast는 단어·문자 단위 timestamps를 받고, Gemini TTS를 공급자로 추가했으며, TTS 대본이 있으면 자유 전사보다 강제 정렬을 먼저 씁니다. 렌더 QA는 정지 프레임과 라우드니스를 수치로 재고, 생성·캡처한 자산마다 해시를 남깁니다. HeyGen HyperFrames 번들 참조는 v0.8.168 기준으로 맞췄습니다. 이 버전에서 storyboard·script 형식 파일 위치가 바뀌었고 CLI 실행에 `HYPERFRAMES_SKIP_SKILLS=1`이 필요합니다. 아프로디테의 `frontend-design` 모듈에는 `corporate-trust` 스타일 레시피를 추가했습니다. 규제 산업·B2B·공공 조달 대상이고 실제 수치나 인증이 있을 때만 쓰는 조건부 후보입니다. 신뢰가 우선인 화면은 `DESIGN.md`에 이유를 적으면 시스템 폰트 스택이나 Pretendard 500~600 굵기 제목을 쓸 수 있고, Trust & Authority 스타일은 깜박이는 지표 대신 거의 움직이지 않는 모션으로 바꿨습니다. 레시피 10개의 폰트 스택 36곳에 `Pretendard Variable`을 넣었습니다. jsDelivr 가변 CSS가 선언하는 이름은 이것뿐이라 그동안 한국어가 시스템 고딕으로 대체되고 있었습니다(같은 문장이 389.3px이 아니라 446.8px). 새 계약 테스트가 이 실수를 잡습니다. Node 테스트 265개가 통과했습니다.

**v7.1.1:** Mnemo 닥터와 회상이 메타 줄과 기록 이름을 하나의 공용 규칙으로 읽습니다. 항목 467개 프로젝트에서 보고된 오탐·누락을 고쳤습니다. `- **Date**:` 같은 굵은 머리가 있는 항목이 소제목마다 쪼개지지 않고, 옛 `### NNN-slug` 제목 링크를 닥터도 회상과 똑같이 엽니다. 상태 줄 몇 줄 아래에 쓴 대체 이유도 찾습니다. 없는 항목을 가리키는 `depends-on`을 세고, 통째로 대체한 항목에 다시 기대는 `CURRENT`를 따로 알립니다. 두 도구가 아예 건너뛰던 UTF-8 BOM 항목 파일도 다시 읽습니다. 크기 검사는 점 접두 파생 파일과 백업 폴더를 빼고, `--fix`·`--promote-structure`는 원본 바이트를 백업하며 CRLF 줄바꿈을 보존합니다. 한국어 필드 이름은 회상과 다른 CLI가 읽지 못하므로 받아 주지 않고 알립니다. 공용 Mnemo 스크립트를 통해 다섯 CLI 모두에 반영됩니다. Python 검사 260개가 통과했고, 보고 프로젝트에서 수명주기 대상 확인 실패가 13→0, 이유 없는 대체가 16→0이 되었습니다.

**v7.1.0:** Codex-Mnemo에 PM 세션 기준 워커 원본 조회를 추가했습니다. 정확한 PM ID로 직계·중첩 서브에이전트를 찾고 메시지·도구 호출·결과·보고를 원본 행 번호와 함께 읽습니다. 사용자 `/fork` 대화도 저장하며, 복구할 때 상속한 부모 턴은 제외합니다. 이 추적 기능은 Codex 전용입니다. v7.0.5의 공통 대화 저장 수정은 Claude Code·Codex·Grok·Antigravity·Devin에 유지됩니다. 저장·복구·조회·패키지·정책 검사 74개와 설치된 훅 실행·실제 워커 원본 조회를 확인했습니다.

**v7.0.5:** 다섯 CLI의 Mnemo 대화 누락을 수정했습니다. Codex는 작업 중 추가 메시지를 포함해 실제 사용자 입력을 모두 보존하고, Claude·Grok은 `OK` 같은 짧은 답도 저장합니다. Claude는 같은 문장의 새 입력을 보존하며 본문 쓰기 성공 후 UUID를 등록합니다. Antigravity는 최신 답변 전의 미저장 사용자 입력을 모두 기록합니다. 공통 저장기는 실패한 내용을 대기 파일에 남기고 부분 쓰기를 되돌린 뒤 다음 이벤트에서 재시도합니다. Devin은 지연 답변의 DB 조회를 이전 프롬프트 행 범위로 제한합니다. Windows 동시 삭제 검사에서도 외부 링크를 계속 거부하며, 설치본의 재설치 스크립트도 최신 코드로 갱신합니다. Windows 검사 250개·설치본 검사 24개와 실제 Claude·Grok·agy·Devin의 `OK` 저장을 확인했습니다. Bash 표준입력 처리, 저장 비활성화 검증의 파이프 오류, 릴리즈 파일만 커밋하는 안내도 수정했습니다.

**v7.0.4:** Windows에서 Claude Code의 Stop 훅이 공유 대화 색인의 Codex 구역을 지우지 않습니다. `conversations/.mnemo-index.json`에는 Claude 훅이 쓰는 `claude` 구역과 Codex 복구 도구가 쓰는 `codex`·`codex_aborted` 구역이 함께 있습니다. 그런데 PowerShell Stop 훅이 답할 때마다 `version`과 `claude`만 남기고 파일을 다시 썼습니다. 이제 `claude` 구역만 고치고 다른 구역은 그대로 둡니다. 색인을 읽지 못하면 빈 색인으로 덮어쓰지 않고, `.claude/mnemo-errors.log`에 `index-read`를 남긴 뒤 파일을 건드리지 않습니다. 답은 그대로 저장됩니다. Bash 훅과 복구 도구는 원래 다른 구역을 보존했습니다. 대화 기록은 잃지 않았습니다. 이미 지워진 Codex 구역은 다음에 Codex 복구 도구가 실행될 때 대화 파일에서 다시 만들어집니다.

**v7.0.3:** Codex Mnemo가 하위 에이전트의 턴을 대화 기록에 저장하지 않습니다. Codex는 하위 에이전트의 턴이 끝날 때도 `notify` 훅을 실행하는데, 그 입력에는 하위 에이전트라는 표시가 없습니다. 그래서 `save-turn`이 하위 에이전트의 보고를 대화 턴으로 저장했습니다. `input-messages`가 비면 그 폴더의 가장 최근 세션에서 User 내용을 가져왔는데, 그것이 대개 하위 에이전트 세션이라 AGENTS.md 지침 전문이 User 턴으로 들어갔습니다. 이제 `save-turn`은 notify의 `thread-id`로 세션 파일을 열고, `session_meta`가 하위 에이전트이면 저장하지 않습니다. 판정 규칙은 복구 도구와 같습니다. 이런 턴에서는 관찰 기록과 Chronos 이어가기도 건너뜁니다. 부모 턴이 아직 진행 중일 때 하위 에이전트가 끝났다고 `resume`이 시작되지 않게 하려는 것입니다. 변경 파일 검사는 그대로 돕니다. AGENTS.md·`<environment_context>` 같은 주입 메시지는 User로 저장하지 않고, Windows의 대체 경로는 해당 턴의 세션을 읽습니다. 세션 파일이 없는 턴(세션을 남기지 않는 `codex exec` 등)은 전처럼 저장합니다. 이미 저장된 기록은 복구 도구가 지울 때까지 남습니다. 전체 실행이 무엇을 바꿀지는 `reconcile_codex_conversations.py --all --staging-dir <폴더>`로 미리 봅니다. `--dry-run`은 병합 단계를 건너뛰어 삭제 수가 늘 0으로 나옵니다.

**v7.0.2:** Claude Code용 Mnemo 훅이 대화 기록을 빠뜨리거나 엉뚱한 턴을 남기지 않습니다. Stop 훅이 Claude Code가 넘겨주는 `last_assistant_message`를 저장하므로, 기록 파일(transcript)에 최종 답이 아직 쓰이기 전에 훅이 실행돼 앞선 진행 안내가 대신 저장되던 일이 없어집니다. 이 값이 없는 옛 CLI에서는 지금처럼 기록 파일을 읽습니다. UserPromptSubmit 훅은 `source`가 `system`인 턴과 `<task-notification>` 작업 알림을 User 턴으로 저장하지 않습니다. 직접 입력한 프롬프트와 `/loop`·예약 작업이 넣는 프롬프트는 그대로 저장합니다. 다른 CLI는 바뀌지 않습니다. Codex와 Grok은 이미 훅 입력의 마지막 답을 쓰고, Antigravity의 Stop 입력에는 답 본문이 없어 기록 파일 읽기를 유지합니다.

**v7.0.1:** `release-notes` 스킬이 릴리즈 커밋 전에 `git add -A`를 실행하지 않습니다. 무관한 수정과 추적 안 된 파일(빌드 산출물, 압축 파일, 로컬 설정)이 릴리즈 커밋에 섞이지 않습니다. 스킬이 고친 `CHANGELOG.md`와 버전 파일만 스테이징하고 경로를 지정해 커밋하므로, 다른 파일을 미리 스테이징해 둔 것도 이번 커밋에서 빠집니다. 태그는 `--cleanup=verbatim`으로 만들어 CHANGELOG의 `###` 섹션 제목이 주석으로 지워지지 않고 태그 메시지에 남습니다.

**v7.0.0:** 사용자 정의 에이전트를 더 이상 배포하지 않습니다. 독립 참고 에이전트 33개와 스킬이 갖고 있던 호환 프롬프트 2개(`chronos-worker`, `gotcha-analyzer`)를 지우고 에이전트 설치 과정도 걷어냈습니다. 일반 분업은 각 CLI의 네이티브 서브에이전트가, 절차는 스킬이 맡습니다. 에이전트에만 있던 머메이드 상태 다이어그램 문법은 `mermaid-diagrams` 스킬로 옮겼습니다. **호환성 변경:** `--include-source-only-agents` 등 에이전트 옵션은 받아들이지만 무시합니다. 설치할 때 예전에 배포한 에이전트와 이름이 같은 파일(예: `~/.claude/agents/architect.md`)은 시각이 붙은 백업 폴더로 옮기고, 자동 생성된 `AGENTS-CATALOG.md`와 에이전트 동기화 기록은 지웁니다. Codex·Antigravity에서 직접 고친 사본은 지우지 않고 따로 보존합니다.

**v6.21.1:** 쓰이지 않던 `ai-ml` 에이전트 소스를 삭제했습니다. 사용자 정의 에이전트가 source-only로 바뀐 뒤로 설치되거나 스킬이 읽은 적이 없었고, Gemini 예시는 지원이 끝난 `google.generativeai` SDK를 안내하고 있었습니다. LLM API 작업은 프로젝트 SDK와 공급자 공식 문서를 따릅니다. Claude Code는 내장 `claude-api` 스킬, Codex는 `openai-docs`, 그 밖의 라이브러리는 context7을 씁니다. 에이전트 소스는 35개(최상위 33개 + 스킬 소유 2개)이며 기본 등록은 0개입니다.

**v6.21.0:** 아프로디테가 웹사이트를 새로 만들거나 원본 모션을 가져오고 복제할 때 실제 브라우저 입력으로 움직임을 계측합니다. 모션 엔지니어링 참조에는 엔진 선택, 프레임 시간, 물리 반응, 원본 계측 기준을 담았습니다. Playwright 도구는 입력과 상태를 같은 시간축에 기록하고 장면별 반응·중간 상태·수렴을 검사합니다. 기준 없는 계측은 `UNVERIFIED`로 남기며, 수치 검사와 시각·모바일·모션 감소 검증을 함께 보고합니다. [구현·계측 가이드](skills/design-plan/references/web-motion-engineering.md)와 [motion-web 분석](docs/research/2026-10-06-motion-web-assessment.md)을 참고하세요.

**v6.20.0:** 잘 만든 것을 다음 프로젝트로 가져갑니다. `/recipe`는 잘 만든 UI 조각, 백엔드 흐름, MCP 도구, 인프라 스크립트를 레시피로 수확합니다. 레시피는 LLM이 읽고 다시 만드는 설명서 `recipe.md`(흔히 말하는 `llm.md` — 언제 쓰는지, 계약, 결정과 이유, 함정)와 혼자 실행되는 견본의 쌍입니다. 라이브러리는 이 저장소와 작업 프로젝트 밖의 개인 폴더(`CODE_RECIPES_DIR`, 기본 `~/code-recipes`)에 둡니다. 수확할 때 원래 프로젝트의 흔적(브랜드 값, 실제 API, 비밀값, 개인정보)을 지우고, 다시 써도 되는 코드인지만 묻고, 견본을 실제로 실행하며, 맥락 없는 작업자에게 다시 만들게 해 설명서가 충분한지 확인할 수 있습니다. 아프로디테·frontend-design·젭마인 섹션·다이달로스는 레시피를 찾아 복사하지 않고 `recipe: <id>@<version>`으로 참조합니다.

**v6.19.0:** 프로그램을 사람뿐 아니라 LLM으로도 조작할 수 있게 설계합니다. 젭마인은 웹·서버·로컬 프로그램 모두에 별도 `mcp-spec.md`(Step 17A)를 씁니다. 에이전트에게 시킬 일(id가 아니라 이메일처럼 에이전트가 실제로 아는 값에서 출발), MCP 도구로 열 기능(기본은 닫힘), 도구마다 위험 표시·호출 한도·감사 기록·모델이 읽고 고칠 수 있는 에러 문구를 정합니다. 도구는 REST 엔드포인트를 스키마 복사 없이 참조로 감싸고, REST가 없는 로컬 프로그램은 UI가 부르는 내부 명령을 감쌉니다(DB 직접 접근 금지). `api-spec.md`는 HTTP 계약으로 남고 `MCP Tool` 열이 붙습니다. 다이달로스는 설계 없이도 같은 MCP 규약을 따르고, 아르고스는 구현된 도구를 명세와 대조합니다(Phase 3A).

**v6.17.0:** 설계와 구현이 이름 붙은 약속을 공유합니다. 젭마인은 섹션마다 완료 기준에 고정 ID(`AC-NN-k`)와 관찰 가능한 동작·근거·검증 방법을 붙여 `checklist.md`로 모으고, 모든 문제에 AC가 있는지, 모든 AC를 검증할 수 있는지, 서로 모순되는 AC가 없는지 확인합니다. 포세이돈·다이달로스·크로노스는 같은 `checklist-status.md` 장부에 이행을 기록하고(`proved`는 실행한 증거가 있어야 하며 모든 행이 `proved`여야 완료), 아르고스는 그 증거를 다시 실행해 확인하며(Phase 4A), 클리오는 미이행 AC를 NO-GO 사유로 셉니다. `api-spec.md`는 화면마다 보여 주고 하는 일에서 출발하고, 모든 목록 API에 페이지네이션을, 에러에는 공통 코드 형식을 적용하며, 목록의 필터·정렬 컬럼을 인덱스 계획에 역반영합니다. 포세이돈의 소유권 검사는 `HEAD~N` 대신 시작 시점 기준점과 비교하고, autoresearch는 최적화에 쓰지 않은 holdout 입력으로 최종 판정합니다. 같은 이름의 스킬과 겹치던 사용자 정의 에이전트 6개를 정리했습니다(에이전트 소스 42 → 36).

**v6.14.1:** 훅과 설치 점검이 이름만 있는 Python을 진짜로 오인하지 않습니다. Windows의 `python`·`python3`는 PATH에 있어도 실행되지 않는 스토어 별칭일 수 있고, macOS에는 `python3`만 있습니다. 앵커 색인 재생성 훅과 API 검증 훅은 이제 `python`·`py`·`python3` 중 실제로 실행되는 첫 명령을 써서, 재생성을 건너뛰거나 가짜 구문 오류를 내지 않고 공백 있는 프로젝트 경로에서도 동작합니다. `install.js --check`는 Python 설치 방법과 별칭 끄는 방법을 알려주고, 에이전트는 셋 다 실패할 때만 핸드오프 도구를 쓸 수 없다고 보고합니다.

**v6.14.0:** TermSnap 부품 지도(`codemap/component-map.json`)가 있는 프로젝트에서 `create_handoff.py`가 `Component map:` 줄을 씁니다. TermSnap이 만든 `codemap/components/owners.json`을 읽어 이번 세션 파일 중 주인 부품이 없는 것(미배정), 지도 재생성이 필요한 것, 지도 오류를 알립니다. `validate_handoff.py`는 이 결과에 `→ 배정함:`이나 `→ 보류:`가 없으면 경고합니다. 지도가 없는 프로젝트에는 줄이 없습니다. 스킬은 계약 파일만 읽고 지도를 고치거나 TermSnap의 소스 판정 규칙을 재구현하지 않습니다. 점으로 시작하는 폴더(`.github/…`)의 경로가 앞의 점을 잃어 Files Modified와 앵커 조회에서 빠지던 문제도 고쳤습니다.

**v6.13.0:** Mnemo 태그 줄의 예약 필드에 `arch:NNN`과 함께 `learned:NNN`·`gotcha:NNN`을 추가했습니다. `validate_handoff.py`는 **현재 세션**이 건드린 기억 항목의 번호가 태그 줄에 없거나 `arch-057`처럼 하이픈으로 적혔으면 경고합니다. 세션은 핸드오프 출처의 `session <uuid>`로 특정하므로 같은 날 다른 세션의 항목은 섞이지 않습니다.

**v6.12.0:** Mnemo 전용 세션 학습·프로젝트 스킬 개선 절차를 Claude Code·Codex·Antigravity·Grok의 단독 설치에 포함했습니다. 핸드오프 출처는 세션을 추측하지 않고 확인한 요구와 근거를 명시적으로 전달합니다.

전체 이력은 [CHANGELOG.md](CHANGELOG.md)와 [GitHub Releases](https://github.com/Dannykkh/skill-olympus/releases)에서 확인할 수 있습니다.

---

## 상황에 맞는 워크플로우

원하는 결과에 맞는 행에서 시작하세요. 각 워크플로우는 독립적으로 동작하며, 제우스는
사업성·CEO 코칭·최종 문서화 같은 선택 단계를 몰래 끼워 넣지 않습니다.

| 하고 싶은 일 | 시작점 | 결과 |
|---|---|---|
| 한 문장으로 제품 만들기 | `/zeus` | 설계, 구현, 감리, 테스트를 마친 프로젝트와 근거 보고서 |
| 만들 가치가 있는지 먼저 판단하기 | `/hermes` → `/athena` | 사업성 분석과 Go/No-Go·스코프 판정 |
| 모호한 기능을 구현 가능한 설계로 바꾸기 | `/zephermine` | 명세, 계획, 스키마, API 계약, 역할 레인 흐름도, RBAC 매트릭스, QA 시나리오 |
| 기존 계획을 의존성 순서대로 병렬 구현하기 | `/agent-team` 또는 `/poseidon` | 네이티브 작업자 구현과 통합 게이트 |
| 설계 없이 바로 구현 시작하기 | `/agent-team "CSV 내보내기 만들어줘"` (자유 모드) | 조사한 제안안, 구현, 검증 로그 |
| 실제 화면을 설계하거나 다시 만들기 | `/aphrodite` | 시각 탐색 전 와이어프레임 렌더와 판단 기록, `DESIGN.md`, 구현 |
| 코드가 설계와 맞는지 검사하기 | `/argos` | 근거가 연결된 준공검사 보고서 |
| REST API나 MCP 서버만 따로 설계·구현·점검하기 | `/iris` 또는 `이리스` | 새로 쓰거나 코드에서 거꾸로 만든 `api-spec.md`·`mcp-spec.md`, 테스트를 갖춘 구현, 실제 호출을 곁들인 명세↔코드 점검. MCP는 도구별 정의와 Code Mode(`search`+`execute`) 중 선택 |
| TermSnap 코드맵이 있는 프로젝트의 부품 지도 작성·누락 점검 | `부품 지도 전체 정리해줘` 또는 `/atlas` | 부품의 책임과 함께 고칠 사항을 담은 `codemap/component-map.json`. [Mnemo 인계와 공유하는 확인 기록](skills/mnemo/references/component-map.md#아틀라스와-확인-기록-공유)으로 미확인·변경 파일만 다시 읽음 |
| 보안만 독립 점검 | `/aegis`, `$aegis 로그인 권한`(Codex), `아이기스 운영` | 기존 방어 설정과 검증 기록을 대조해 판정·근거·우선 조치를 대화로 보고 |
| 기존 기능의 비정합성 점검 | `세션 재개 기능 비정합성 점검해줘` 또는 `/consistency-audit 세션 재개` | 같은 조건에서 결과가 달라지는 경로와 따로 구현한 업무 규칙을 코드 위치와 함께 보고 |
| 브라우저·API 테스트를 통과시키기 | `/minos` | Playwright 테스트와 제한된 수정 반복 |
| 측정 가능한 조건까지 계속 고치기 | `/chronos` | 재개 가능한 감사 로그, 검증된 수정 또는 정직한 막힘 브리프 |
| 프로젝트를 닫고 문서 남기기 | `/clio` | GO/NO-GO, 흐름도, PRD, 기술문서, 사용자 매뉴얼 |
| 잘 만든 것을 새 프로젝트에서 다시 쓰기 | `/recipe` | 개인 라이브러리의 레시피(`recipe.md` + 실행되는 견본), 참조해서 다시 구현 |

---

<details>
<summary><strong>주요 워크플로우별 입력·처리·결과 상세 보기</strong></summary>

## 신들의 실무 가이드 — 무엇을·어떻게·결과는

> 위의 신화는 분위기이고, 여기는 실무 버전입니다. 각 신이 **어떤 업무절차를 처리하려고** 만들어졌는지, **어떻게 호출**하는지, **어떤 파일이 결과로 나오는지**. 모든 신은 단독으로도, 순서대로 엮으면 파이프라인으로도 동작합니다.

### 전략·검증 — 코드 한 줄 쓰기 전

**`/hermes` — 사업성 (헤르메스)**
- **언제:** 만들 가치가 있는 아이디어인지 검증할 때 — 수요·시장·수익.
- **사용:** `/hermes` (별칭: 헤르메스, 사업성)
- **처리:** 수요 검증 → BMC → TAM/SAM/SOM → 수익·가격 → GTM → 북극성 지표 → 코호트. 서로 다른 비즈니스 모델 후보 2~3개를 채점해 선택.
- **결과물:** `docs/hermes/{project}.md` (분석 + Mermaid) + 젭마인이 재사용하는 도메인 용어 시드.
- **다음:** `/athena`(검증) 또는 `/zephermine`(설계).

**`/athena` — CEO 도전 (아테나)**
- **언제:** 자원 투입 전 *"이걸 만들긴 해야 하나?"* 를 결정할 때.
- **사용:** `/athena` (별칭: 아테나, ceo) — `docs/hermes/*.md` 있으면 자동 참조.
- **처리:** 수요 확신도 → 해자 → 스코프 모드 → ROI → 최종 판정.
- **결과물:** `docs/athena/{project}.md` — GO / CONDITIONAL GO / NO-GO + 스코프 권고(Reduce / Expand / Pivot / Kill).
- **다음:** GO면 `/zephermine`.

### 설계 — 의도를 구현 가능한 스펙으로

**`/zephermine` — 심층 설계 (젭마인)**
- **언제:** 구현 전 기능/제품에 충실한 설계 산출물이 필요할 때.
- **사용:** `/zephermine [spec경로]` (별칭: 젭마인, 제퍼마인)
- **처리:** 26단계 파이프라인 — 리서치 → 권장안·필수 확인 → 스펙 합성(이후 모든 역할명을 고정하는 **시스템 역할 표** 포함) → 6전문가 팀 리뷰 → 전략 후보 채점(ToT) → plan → DB 스키마 / API 명세 / 공정 도면 → 섹션 분할 → 운영·QA 시나리오 → 역할명 정합성 검증.
- **결과물:** `docs/plan/<feature>/` → `spec.md`, `plan.md`, `db-schema.md`, `api-spec.md`, `mcp-spec.md`, `flow-diagrams/`, `sections/`, `operation-scenarios.md`, `qa-scenarios.md`, `checklist.md`.
- **역할 인터뷰:** Step 6에서 조사와 기존 답변으로 로그인 주체·업무·금지 행동을 파악하고 공용·별도 화면의 권장안을 제시합니다. 미정인 내부 사실이나 범위 선택만 Critical 질문으로 남기며, 이미 정한 구성을 다시 묻지 않습니다. 역할 기본값은 `[inferred]`로 표시하고 [인터뷰 절차](skills/zephermine/references/interview-protocol.md)를 따릅니다.
- **역할(RBAC):** `spec.md`의 시스템 역할 표가 역할 ID 정본입니다. `api-spec.md`는 엔드포인트별 허용 역할, `flow-diagrams/`는 역할 레인과 권한 거부 경로, `operation-scenarios.md`는 RBAC 매트릭스(역할 x 리소스 x CRUD)와 거부 동작을 담습니다. 역할이 1개이거나 인증이 없으면 `NOT APPLICABLE: single role`로 전부 생략합니다.
- **완료 기준 체크리스트:** 섹션마다 Acceptance Criteria에 고정 ID(`AC-NN-k`), 관찰 가능한 동작, 근거(문제·화면·엔드포인트·역할), 검증(테스트·QA 케이스·명령)을 붙입니다. Step 22A가 이를 설계와 구현의 약속인 `checklist.md`로 모으고, 최종 점검에서 모든 문제에 AC가 있고 모든 AC를 검증할 수 있는지 확인합니다. 포세이돈·크로노스는 같은 `checklist-status.md` 장부에 이행을 기록하고(`proved`/`weak`/`missing`/`contradicted`, `proved`는 실행 증거 필수), 아르고스가 증거를 다시 확인하며, 클리오는 미이행 AC를 NO-GO 사유로 셉니다.
- **API 계약:** `api-spec.md`는 **화면 데이터 요구 표**(화면마다 무엇을 보여 주고, 무엇을 하고, 무엇으로 거르고 정렬하는지)에서 출발해 DB CRUD와 함께 엔드포인트를 도출합니다. 다른 테이블 값이나 집계가 필요한 화면 때문에 구현 도중 백엔드를 다시 만들지 않기 위해서입니다. 규약도 먼저 정합니다 — 모든 목록 API는 페이지네이션 필수(기본 offset `page`/`size` + `total`, 피드류는 cursor, 크기 상한·정렬 허용 컬럼), 모든 에러는 `{ "error": 코드, "message", "details" }`, 목록의 필터·정렬 컬럼은 `db-schema.md` 인덱스 표에 역반영. 섹션 파일이 이 규약을 구현자에게 옮기고, 최종 점검에서 화면↔API 대응을 검사합니다.
- **MCP 계약:** `mcp-spec.md`는 웹·서버·로컬 프로그램 모두에 씁니다(라이브러리·정적 사이트는 넣지 않는 이유를 남김). 에이전트가 아는 값(id가 아니라 이메일·가게 이름·날짜)으로 시작하는 **에이전트 작업 요구 표**에서 출발해 서버 구성(전송·프로세스·인증·호출 한도·감사)을 정하고, 도구마다 감싸는 대상(REST 엔드포인트 이름, 로컬 프로그램은 UI도 부르는 내부 명령), 감싸는 대상보다 넓지 않은 허용 역할, MCP annotations, 외부 발송의 도구별 한도·중복 방지, 모델용 에러 문구를 적습니다. 노출은 기본으로 닫혀 있고, 도구를 열거나 위험 표시를 낮추려면 사용자 확인이 필요합니다.
- **도면 타입:** `flowchart` 기본, 엔티티 상태 전이 3개 이상이면 `stateDiagram-v2`, 에코시스템 맵에 외부 시스템이 있으면 `sequenceDiagram`을 추가 생성.
- **모듈화와 하네스:** 섹션을 레이어가 아니라 **기능 수직**으로 자릅니다. 한 기능이 데이터·API·화면·테스트를 모두 소유해야 나중에 그 기능만 열어서 고칠 수 있습니다. 레이어 분할(`api-layer`, `frontend`)은 기능을 흩뿌리므로 기존 코드베이스가 강제할 때만 허용합니다. 각 섹션은 **Module Contract**(Provides·Consumes·Owns·Composition Point)를 선언하고, `sections/index.md`가 런타임 **하네스**(기존 라우터·DI 컨테이너·플러그인 레지스트리)를 기록합니다. Provides가 비면 모듈이 아니라 내부 작업이므로 합치고, Owns가 겹치면 병렬 구현 충돌이므로 공유 기반으로 올립니다.
- **도메인 용어:** 질문을 시스템 용어가 아니라 **그 업계 용어로** 합니다 — "공용 화면 권한차등인가요?"가 아니라 "상담원이 마케팅팀과 같은 쿠폰 화면을 보되 발행 버튼만 안 보이면 되나요?". 어휘는 사용자가 쓴 원문 → 리서치 → 글로벌 도메인 사전(읽기 전용) 순으로 확보합니다.
- **다음:** `/agent-team`(구현) 또는 `/argos`(감리).

**`/aphrodite` — 디자인 시스템 (아프로디테)**
- **언제:** UI 프로젝트에서 프론트 구현 전 의도된 경험, 벤치마크 해석, 일관된 구현 기준이 필요할 때.
- **사용:** `/aphrodite` (별칭: 아프로디테)
- **처리:** 소스 모드와 exact Codex Product Design 가용성 확인(검증된 경우만 1회 추천, 불명확하면 로컬 진행) → 벤치마크와 Product Facts·Content Integrity·Asset Provenance 확보 → Experience Contract 초안 → 데스크톱·모바일의 단색 와이어프레임 렌더 → 위계·구조·흐름·일관성·명료성 판단 → 시각 방향 3안 → 계약·`DESIGN.md` 정교화 → 구현 또는 동일 계약 어댑터 대조 → 렌더 UX·접근성·성능 검증. 시각 시안에서 주 행동이나 정보 순서가 바뀌면 와이어프레임 판단으로 돌아갑니다.
- **결과물:** 실제 볼 수 있는 와이어프레임과 판단 근거를 담은 레이아웃 청사진 + Experience Contract + `DESIGN.md`(비주얼 토큰) + 벤치마크 증거 + 프론트 구현. 문구·행동은 실제 샘플로 적고 미디어만 자리 표시합니다. UI 요소마다 별도 그림 파일을 준비하지 않습니다.
- **예시:** [모바일 커피 주문 흐름](docs/design-refs/2026-09-29-wireframe-coffee-mobile.png), [데스크톱 홈](docs/design-refs/2026-09-29-wireframe-coffee-desktop.png), [판단 기록](docs/design-refs/2026-09-29-layout-coffee-demo.md).
- **결정 계층:** 요청이 어떤 결정(목적·범위·구조·배치·표현)을 건드리는지 먼저 판정하고 그 계층만 자세히 읽습니다. 루트 `PRODUCT.md`(60줄 이하)에 대상·첫 과업·만들지 않을 것을 `사용자`·`AI 권장`·`미결` 라벨과 함께 두며, 모든 CLI가 UI 작업 전에 `DESIGN.md`와 함께 읽습니다. 상류에서 이미 제외한 기능을 요청하면 와이어프레임 전에 결정 한 건을 들고 멈춥니다. `/aphrodite <planning_dir>`로 젭마인 설계 폴더를 받습니다.
- **역할별 화면:** 젭마인 설계가 있으면 시스템 역할 표와 RBAC 매트릭스를 읽어 역할명을 물려받습니다(새로 만들지 않음). `공용 권한차등` 역할은 요소 x 역할 변형표(`표시`/`숨김`/`비활성`/`읽기전용`)를, `별도 화면` 역할은 전용 레이아웃 청사진을 각각 생성합니다. **숨김과 비활성을 구분**합니다 — 숨김은 권한 존재를 감추고, 비활성은 알리되 막습니다. 역할을 선언하면 계약 검증기가 변형표를 필수로 요구합니다.
- **웹 모션:** 모션이 대표 표현이면 핵심 입력→반응을 프로토타입으로 확인하고, 원본을 실제 조작으로 계측하며, 장면별 반응·중간 상태·수렴을 검증합니다. CSS/DOM, 기존 Motion/GSAP, Canvas/WebGL은 필요에 따라 선택하고 수치 검사에 시각 비평·모션 감소 검증을 함께 적용합니다. 자세한 기준은 [모션 엔지니어링 참조](skills/design-plan/references/web-motion-engineering.md)에 있습니다.
- **한국어 화면:** 한국어 텍스트가 있으면 `scripts/wrapcheck.mjs`로 실제 브라우저에서 어절 쪼개짐·넘침·200% 글자 키움 상태를 고치기 전후로 잽니다([줄바꿈 규칙](skills/design-plan/references/korean-line-break.md)). 사용자가 무언가를 만들거나 예약하는 여러 화면 모바일 앱이면 흐름 고리·사람 카드·사실 표·화면 유형·국내 앱 규칙을 적용하고, 계약 검증기가 결과 화면 없이 끝나는 흐름을 막습니다([모바일 앱 규칙](skills/design-plan/references/korean-mobile-app.md)).
- **경계:** 아프로디테는 경험 구조, 시각적 행동, 반응형 변환, 상태, 품질 게이트를 담당합니다. API 연결, 영속 상태, 비즈니스 로직은 `/agent-team`이 담당합니다.
- **다음:** 아프로디테가 source-only `frontend-design`·감사 모듈을 직접 읽습니다. 설치된 Codex 프로토타입 어댑터를 우선하려면 `--product-design`, Stitch가 필요하면 `--stitch`를 지정하고, 이후 `/agent-team`으로 애플리케이션 로직을 구현합니다.

### 구현 — 코드 작성

**`/agent-team` (`/poseidon`) — 병렬 구현 (포세이돈)**
- **언제:** `sections/`가 있는 스펙이 있고 병렬로 구현하고 싶을 때.
- **사용:** `/agent-team <planning_dir>` (별칭: 포세이돈)
- **처리:** 의존성 그래프 → 웨이브 그룹핑 → 팀원이 웨이브 단위로 구현 → 병합 후 필수 통합 게이트(빌드 + 전체 테스트 + E2E 1회). 설계의 `checklist.md` 대비 이행을 `checklist-status.md` 장부에 기록하고(모든 AC가 실행 증거로 `proved`), 파일 소유권은 시작 시점 기준점과 비교해 검사합니다.
- **결과물:** 구현 코드 + 검증 보고 + `checklist-status.md`. 통합 게이트가 유일한 완료 권한(코드 존재 확인은 사전점검일 뿐).
- **다음:** `/argos`, `/minos`.

**`/agent-team "<요청>"` — 설계 없이 구현 (자유 모드)**
- **언제:** 설계가 없고 바로 구현으로 들어가고 싶을 때.
- **사용:** `/agent-team "CSV 내보내기 만들어줘"`. 예전 다이달로스(`workpm`)는 포세이돈으로 합쳤습니다. "다이달로스로 …"라고 불러도 포세이돈이 받습니다.
- **처리:** 조사 → 권장 실행안(의미 있는 설계 선택이 남았을 때만 대안 비교) → 완료 기준·공정 도면·영향도 확인 → 웨이브 실행 → 검증(테스트/린트, 제한 재시도). 범위가 분명한 국소 수정은 제안서와 도면을 생략합니다. 설계 없이 시작해도 API 작업은 젭마인의 목록·에러 규약(목록 페이지네이션·크기 상한·정렬 허용 컬럼, 공통 에러 코드 형식)을 따르고, 코드 리뷰에서 N+1 쿼리·필터·정렬 인덱스와 함께 확인합니다. MCP 작업도 같은 방식으로 `mcp-spec-guide.md` 규약을 따릅니다. 절차는 [설계 없이 시작하는 구현](skills/zephermine/references/direct-build-guide.md)에 있습니다.
- **결과물:** 동작 코드 + 결정/활동 로그.
- **다음:** `/argos`, `/minos`.

### 검증 — 실제로 되는지 증명

**`/argos` — 준공검사 (아르고스)**
- **언제:** 구현 후 — 코드가 설계 산출물과 일치하는지 확인.
- **사용:** `/argos [planning_dir]` (별칭: 아르고스, 감리)
- **처리:** 정적·런타임 검증 → API·MCP 명세 대조 → QA·완료 기준 확인 → 도면·보안 검증 → 허용된 수리 → 선택 범위 최종 재점검.
- **결과물:** `<planning_dir>/verify-report.md`.
- **다음:** 남은 발견 사항을 검토하고, 필요하면 `/minos`로 E2E 테스트를 보강합니다.

**`/minos` — E2E 테스트 루프 (미노스)**
- **언제:** "다 된 것 같다"가 아니라 실제로 통과하는 브라우저/E2E 테스트가 필요할 때.
- **사용:** `/minos` (별칭: 미노스)
- **처리:** 시나리오(`qa-scenarios.md` 또는 자동 생성) → Playwright 코드 → 실행 → fix-until-pass → 브라우저 탐색 QA.
- **결과물:** `tests/e2e/{feature}.spec.ts` + `tests/api/{feature}-api.spec.ts` + 통과 결과.
- **다음:** `/clio`.

### 마무리 — 기록으로 남기기

**`/clio` — 마무리투수 + 문서 (클리오)**
- **언제:** 작업이 끝나 GO/NO-GO 판정과 산출 문서가 필요할 때.
- **사용:** `/clio` (별칭: 클리오; 레거시 `/closer`)
- **처리:** 파이프라인 GO/NO-GO(argos/minos와 완료 기준 장부를 읽고 빌드/테스트 실행, 미이행 AC가 있으면 GO 불가) → 소스 기반 흐름 추출 → PRD/기술/매뉴얼 생성 → 문서 사실 검증 게이트.
- **결과물:** `docs/clio/latest/` → `CHECKLIST.md`, `flow-diagrams/`, `PRD.md`, `TECHNICAL.md`, `USER-MANUAL.md`, `FINAL-REPORT.md`.
- **다음:** 배포.

### 재사용 — 잘 만든 것을 다음으로

**`/recipe` — 레시피 라이브러리**
- **언제:** 팝업, 업로드 흐름, MCP 도구 래퍼, CI 스크립트처럼 잘 만든 것을 다음 프로젝트의 출발점으로 삼고 싶을 때, 또는 이미 만들어 둔 게 있는지 찾을 때.
- **사용:** `/recipe harvest <파일·폴더>`, `/recipe find <단어>`, `/recipe use <id>`, `/recipe list`, `/recipe where` ("레시피로 뽑아줘", "llm.md로 추출" 같은 말로도 시작).
- **처리:** 검증된 것 고르기와 사용 범위 확인 → 원래 프로젝트 흔적 지우기 → `recipe.md` 작성(결정과 함정은 Mnemo 기억에서) → 견본 실행과 결과 기록 → (권장) 맥락 없는 작업자(Claude·Codex·Antigravity·Grok·Devin)의 재현 검사 → `recipe-lib.js check`·`index`.
- **결과물:** `~/code-recipes/<ui|backend|mcp|infra>/<id>/`의 `recipe.md`·`sample/`과 전체 목록 `index.md`. 적용할 때는 프로젝트의 스택과 규약으로 다시 구현하고 `recipe: <id>@<version>`을 남깁니다.
- **다음:** 프로젝트에서 더 나아지면 다시 수확해 버전을 올립니다.

### 상시 동작 — 오케스트레이션·루프·메모리

**`/zeus` — 한 마디로 신전 전체 (제우스)**
- **언제:** 한 문장으로 SaaS 전체를, 질문 없이 받고 싶을 때.
- **사용:** `/zeus "쇼핑몰 만들어줘. React + Spring Boot"` (별칭: 제우스)
- **처리:** 설명 파싱 → zephermine → agent-team → argos → source-only docker-deploy → minos → 최종 증거 보고의 7단계. Hermes, Athena, Clio는 제우스의 암묵 단계가 아닙니다. 모든 결정은 자동화하고 되돌리기 가능한 Decision Ledger에 기록합니다.
- **결과물:** 동작하는 앱 + `docs/zeus/zeus-report.md` (설계·구현·감리·실행 환경·테스트 증거가 모두 `proved`일 때만 SUCCESS).
- **다음:** Decision Ledger 검토.

**`/chronos` — 지치지 않는 수정 루프 (크로노스)**
- **언제:** "X 안의 버그를 테스트 통과할 때까지 다 고쳐줘" — 자율·재개 가능.
- **사용:** `/chronos [scope] --completion-promise '...'` (별칭: 크로노스)
- **처리:** 사이클마다 FIND → FIX → VERIFY(자기판단 아닌 실제 테스트 실행), 우선순위 순, 한 사이클 한 이슈; 막힌 이슈는 Owner Decision Brief로 주차하되 주차 전 능력 1회 상향(에스컬레이션 사다리). 스코프에 `checklist.md`가 있으면 그 AC 행이 요구사항이 되고 이행은 공유 장부에 기록합니다.
- **결과물:** 수정 + `docs/chronos/chronos-log.md` 감사 로그(루프는 기억이 아니라 로그에서 재개).
- **다음:** —

**`mnemo` — 크로스-CLI 메모리 (므네모)**

**프로젝트 스킬 개선(v6.12.0).** 핸드오프에서 현재 세션의 교훈과 실패를 검토하고, 프로젝트 전용임이 확인된 로컬 스킬에 대해서만 개선 후보를 기록합니다. 별도 평가 단계에서 제한된 변경을 원본과 비교하고, 별도 검증 입력과 회귀 검사로 채택·기각·보류·미실행을 기록합니다. 현재 LLM이 짧은 판단을 제공하며 Jev API는 필요하지 않습니다.

네 Mnemo 어댑터가 이 [전용 절차](skills/mnemo/references/self-improvement.md)를 함께 설치하므로, Mnemo 단독 사용에 공용 `skill-evolve`·`autoresearch`·`memory-distill` 설치가 필요하지 않습니다. 공용 스킬은 다른 호출처를 위해 유지합니다. 라이브러리 업데이트는 Windows에서 `install.bat`, macOS/Linux에서 `bash install.sh`로 실행합니다. 프로젝트 지침 블록 자동 초기화와 닥터의 개선 후보 연계는 아직 미구현입니다. 네 어댑터의 실제 설치본 핸드오프 도구는 검증했으며, LLM의 개선 판단 품질은 별도 측정이 필요합니다.

- **언제:** 항상 — 그리고 "이전에 뭐 했더라?" 물을 때마다.
- **사용:** `mnemo` (별칭: 므네모); 매 턴 훅이 자동 저장. opt-out: `MNEMO_DISABLE=1` (버전 체크는 `OLYMPUS_UPDATE_CHECK_DISABLE=1`).
- **처리:** 세션과 Claude/Codex/Antigravity/Grok을 가로지르는 3계층 메모리, Devin은 Claude Mnemo 공유; 대화 맥락 회상; 컨텍스트 한도 근처에서 자동 핸드오프.
- **결과물:** `MEMORY.md`(인덱스, 100줄 이내) + `memory/<카테고리>/NNN-slug.md`와 카테고리별 `index.md`(의미, 항목당 파일 하나) + `conversations/*.md`(일화) + `docs/handoffs/*.md`(세션 경계 — 기억의 입력구).
- **다음:** 기억이 낡았다 싶으면 `mnemo_doctor.py`. 아래 표가 언제 무엇이 도는지입니다.

**므네모 절차 — 언제 무엇이 도나**

| 시점 | 하는 일 | 도구 | Python 필요 |
|------|---------|------|-------------|
| 매 턴 (자동) | 프롬프트·응답·도구 관찰 저장. 관찰 실패 판정은 "error"라는 단어가 아니라 **에러 형태**로. 10 MB에서 로그 회전, 정제 기준값은 보존 | 훅 (PowerShell / bash) | 아니오 |
| 과거 대화를 물을 때 | 태그·제목·본문을 검색하고 질문과 응답, 연결된 결정과 근거를 출력 예산 안에서 반환 | `recall.py` (읽기 전용) | 예 |
| **파일을 고친 직후 (자동)** | **"이 파일에 기대는 결정"이 훅 컨텍스트로 모델에게 전달된다. 세션당 파일당 한 번, 앞의 5건과 나머지 개수.** 아무도 조회를 요청하지 않는다 — 어느 줄기 위에 있는지가 판단이 아니라 읽기가 된다 | `save-tool-use`(Claude·Grok) · `antigravity-hook`(Antigravity) | 아니오 |
| 파일에 손대기 전 (수동) | 같은 질문을 직접, 그리고 "이 파일이 언제·왜·어떻게 바뀌었나". **"없음 확인"도 결과** — 새 줄기일 수 있다 | `build_anchor_index.py --file X`, `harvest_lineage.py --file X` | 예 |
| 결정이 굳는 순간 | 항목이 증거를 들고 태어난다: `evidence:`(대화 파일+턴 시각), `alternatives:`(탈락 대안·왜 졌나·복귀 조건), `depends-on:`, `sources:`, `files:`. **나중이 아니라 그때** — 옛 것과 새 것을 동시에 아는 순간은 그때뿐 | 에이전트, 규칙으로 | 아니오 |
| 세션 끝 | 에이전트가 확인한 요구와 근거를 `--origin`·`--origin-source` 쌍으로 전달한다. 미입력 출처는 TODO로 남기고 이전 인계는 `--continues-from`으로만 연결한다. 스캐폴드는 `Files Modified`를 관찰 로그에서 채우고(출처에 `session <uuid>`가 있으면 그 세션 것만), 고친 파일에 기대는 기존 항목을 **대체 후보**로 내민다. 앵커 색인도 이때 다시 만든다(네 CLI 공용). TermSnap 부품 지도가 있는 프로젝트면 이번 세션의 미배정 파일과 고친 부품을 알리고, 코드맵은 있는데 지도가 없으면 이번 세션이 고친 파일을 내밀어 그 부분만으로 지도를 시작하게 한다([작성 절차](skills/mnemo/references/component-map.md)). 검증은 실재하지 않는 대체 대상을 막고, 기억까지 가지 않은 결정과 이 세션이 건드린 항목 번호가 태그 줄(`arch:NNN`·`learned:NNN`·`gotcha:NNN`, 콜론 형식만)에 없는 것, 처리하지도 보류하지도 않은 부품 지도 항목(배정·설명 확인·지도 시작)을 경고한다 | `create_handoff.py` → `validate_handoff.py` | 예 |
| 주기적 — 그리고 **30일 지난 첫 핸드오프에 자동** | 통합 진단으로 항목 증거(열리지 않는 링크, 산문에만 있는 앵커), 결정 계보(이유 없는 `SUPERSEDED`, 뒤집힌 결정에 기댄 `CURRENT`, 없는 항목을 가리키는 `depends-on`), 미부착 대화(어느 줄기에도 안 닿는 날을 결정 어휘 순으로), **열린 결정**(무엇이 바뀌면 다시 볼지 말하지 못하는 CURRENT — `CURRENT`는 "아직 맞다"가 아니라 "아직 대체되지 않았다"는 뜻)을 점검한다. `--chart`가 방문을 남기고, `--fix`는 기존의 기계적인 세 가지 보정 범위를 유지하며 기억 본문 정비에는 별도 명시적 모드를 사용한다 | `mnemo_doctor.py [--chart] [--fix]` | 예 |
| 기존 기억의 링크·근거를 현재 형식으로 정비할 때 | 확인된 참조를 기존 파일에서 보정하고 명시적 대화 링크를 `evidence:`로 승격. 원문 바이트를 백업하고 번호·날짜·작성자·수명주기 결정을 보존하며, 미확인 참조는 검토 대상으로 남긴다 | `mnemo_doctor.py --upgrade-memory` | 예 |
| 닥터가 가리킬 때 | 사라진 앵커 + CodeMap 이동 후보; 산문 앵커를 `files:` 줄로 승격; 비대한 `memory/X.md` 분할; 옛 훅이 오분류한 관찰 이동 | `check_memory_anchors.py`, `mnemo_doctor.py --promote-structure`, `split_memory_file.py`, `reclassify_observations.py` | 예 |

이 체계를 지탱하는 규칙: 기억은 **프로젝트 로컬**이고, 항목 간 링크는 **번호**(`[[041-…]]`, `g:072`)로, 태그는 검색용입니다. **닥터의 기본 진단은 파일을 쓰지 않습니다.** 보정·정비·구조 승격·방문 기록에는 명시적 플래그가 필요하며, 정비·구조 승격은 원문을 백업합니다. 확인된 단일 참조는 기계적으로 보정하고, 수명주기 결정과 재검토 조건은 에이전트와 사용자가 판단합니다.

**이것을 하나로 묶는 실.** 기억 항목은 주장이고 대화는 증거인데, 둘을 잇는 링크가 없었습니다. 그래서 항목 ID를 키로 삼습니다. 대화의 태그 줄이 `arch:NNN`(learned·gotcha는 `learned:NNN`·`gotcha:NNN`)을, 항목이 `files:`를 들고, 파생 색인이 그것을 뒤집어 **파일에서 결정으로** 되짚게 합니다. 훅이 편집 직후 그 색인을 전달하며, Claude·Grok·Antigravity 세 런타임이 각각 다른 수단(`additionalContext`, 같은 스키마, 두 단 `injectSteps`)으로 같은 경험을 만듭니다. Codex용 Olympus는 턴이 끝나면 `notify`를 통해 기록합니다. 편집 시점의 결정 조회는 규칙과 스캐폴드가 안내합니다. 다섯 CLI가 같은 프로젝트 저장소에 대화를 쓰므로, 먼저 보장할 것은 그 포착입니다.

**일반 대화의 맥락과 기존 기억 정비.** 므네모는 선호·약속·이유·변경된 조건도 기억합니다. 임베딩이나 벡터 DB 없이 태그·제목·본문을 검색하며, 코드맵은 개발 작업에서 선택적으로 활용합니다. 공통 읽기 전용 도구 [`recall.py`](skills/mnemo/scripts/recall.py)는 질문과 응답을 함께 반환하고 대체 결정·의존 관계·근거 링크를 출력 예산 안에서 따라갑니다. 현재 에이전트가 검색어·동의어를 제공하고 지금도 적용할 수 있는 근거인지 판단합니다.

기존 므네모닥터에 `--upgrade-memory`를 추가했습니다. 확인된 참조 경로를 기존 파일에서 보정하고 명시적 대화 링크를 `evidence:`로 승격하며, 원문 바이트 백업과 항목 번호·날짜·작성자·수명주기 결정을 보존합니다. 미확인 참조는 검토 대상으로 남깁니다. 기존 `--fix`의 보정 범위를 유지하고 정비는 별도 명령으로 실행합니다.

Python 3와 Node.js가 있는 환경에서 저장소 루트에서 실행합니다.

```bash
# 읽기 전용 회상과 진단
python -B -X utf8 skills/mnemo/scripts/recall.py --project-root . --term "선호" --term "약속" --max-chars 12000
python -B -X utf8 skills/mnemo/scripts/mnemo_doctor.py --project-root .

# 원문을 백업하고 기존 기억을 수정
python -B -X utf8 skills/mnemo/scripts/mnemo_doctor.py --project-root . --upgrade-memory
```

다섯 CLI가 공통 회상·닥터 도구를 사용합니다.

| CLI | Mnemo 패키지 |
|---|---|
| Claude Code | `mnemo` |
| Codex CLI | `codex-mnemo` |
| Antigravity CLI | `antigravity-mnemo` |
| Grok Build | Claude 호환 표면의 `grok-mnemo` |
| Devin CLI | Claude `mnemo` 공유, Devin 전용 대화 저장 훅 |

Windows는 `install.bat`, macOS/Linux는 `bash install.sh`로 갱신합니다. [회상 계약](skills/mnemo/references/recall.md) · [정비 계약](skills/mnemo/docs/memory-hygiene.md) · [2026-10-05 검증](docs/plan/2026-10-05-mnemo-context-recall-audit/doctor-upgrade-results.md)에 범위와 근거를 기록했습니다. Python 243개·Node 25개 검사와 실제 설치본 확인, 세션 DB fixture를 사용한 Devin 저장 훅 통합 검사를 통과했습니다. 최종 LLM 답변 정확도는 미측정이며, 해당 2026-10-05 검증에서는 Devin 모델의 새 실제 대화 턴을 실행하지 않았습니다.

다섯 통합 CLI의 훅은 Node.js가 있으면 Python 없이도 매 턴 저장하며, 핸드오프는 `skills/mnemo/references/handoff-template.md`를 보고 직접 씁니다. Devin의 응답 저장에는 Python 3가 필요합니다. 상세: [`skills/mnemo/SKILL.md`](skills/mnemo/SKILL.md) · [`skills/mnemo/docs/memory-hygiene.md`](skills/mnemo/docs/memory-hygiene.md).

</details>

---

## 크로스 CLI 지원

하나의 원본 라이브러리와 같은 사용자 워크플로우를 유지하되, 기본 설치는 각 CLI 네이티브 능력에 맞춥니다.
아래 다섯 CLI는 설치 대상이며 각 런타임에 맞는 어댑터를 갖춥니다.

| 기능 | Claude Code | Codex CLI | Antigravity CLI | Grok Build | OpenCode |
|------|------------|-----------|------------|------------| --- |
| 스킬 | `~/.claude/skills/`에 25개 | `~/.codex/skills/`에 24개 | `~/.gemini/antigravity-cli/skills/`에 24개 | Claude 호환 계층의 같은 25개 | Claude 공유 25개 |
| 사용자 정의 에이전트 | 기본 없음(source opt-in 시 `~/.claude/agents/`) | 기본 없음; 활성 정의는 `.toml`만 | 기본 없음(source opt-in 시 `~/.gemini/config/agents/`) | Olympus 기본 등록 없음 | 기본 없음 |
| 메모리 (므네모) | save-response 훅 | save-turn 훅 | native `Stop` 훅 | grok-mnemo 훅 | opencode-mnemo 플러그인 |
| 오답노트/학습 | save-tool-use 훅 | save-turn 훅 | turn 단위 `Stop` 훅 | grok-mnemo 훅 | 완료 턴 관찰 |
| 오케스트레이션 | 네이티브 작업자; 선택 MCP | 네이티브 작업자; 선택 MCP | 네이티브 작업자; 선택 MCP | 네이티브 작업자; MCP PM host만 | 네이티브 task와 선택 MCP |
| 설치 | 인수 없는 설치기가 자산 준비, `claude`가 있을 때 CLI 명령 실행 | 같은 설치기가 자산 준비, `codex`가 있을 때 MCP 명령 실행 | 같은 설치기가 스킬·훅·`mcp_config.json`을 직접 구성; Antigravity 실행에만 `agy` 필요 | Claude 공유 자산, Grok 홈 존재 시 grok-mnemo 실행 | 공유 스킬과 전용 플러그인 |

### Devin CLI: Claude 스킬과 자체 Mnemo 훅

Devin은 Claude Code 스킬 디렉터리의 `/mnemo`를 읽습니다. 설치기는 Devin이 감지될 때
전용 대화 저장 훅과 짧은 규칙 블록을 추가합니다. 별도의 전체 동기화 대상이나
MCP·에이전트·워크플로우 동등 지원으로 간주하지 않습니다. 훅은 사용자 입력과 응답을 다섯 통합 CLI와
같은 프로젝트 `conversations/`에 저장하고, Python 3로 Devin 로컬 세션 DB에서 응답을 읽습니다.
Devin CLI 3000.11.3의 Windows 실제 턴으로 확인했으며 macOS·Linux 런타임 저장은 미검증입니다.
[설치·검증 절차](skills/devin-mnemo/SKILL.md)를 참고하세요.

### Agent Skills 이식 가능 호스트

아래 호스트도 Agent Skills를 구현하지만, Olympus는 아직 이들에 대해 종단 간 런타임 지원을
주장하지 않습니다. 스킬이 탐색된다는 사실만으로 스크립트, slash 별칭, 훅, 권한,
서브에이전트 위임, 완료 루프가 같은 방식으로 동작한다고 볼 수는 없습니다.

| 호스트 | 지금 이식 가능한 범위 | Olympus 동등 지원에 빠진 것 |
|--------|----------------------|-----------------------------|
| [Cursor](https://prod.cursor.com/docs/skills) | 로컬 Claude·Codex 스킬 디렉터리를 호환 소스로 읽음 | 전용 설치 정책, 별칭, 훅/Mnemo, MCP, Cursor 내장 기능과의 중복 감사 |
| [GitHub Copilot](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills) | 표준 프로젝트·개인 Agent Skills 지원 | 현재 전역 Claude 설치 경로는 Copilot 개인 경로가 아님; 설치기·별칭·훅/Mnemo·오케스트레이션 어댑터 없음 |
| [Pi](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md) | Agent Skills 구현, Claude·Codex 경로를 설정으로 추가 가능 | 기본 설치 대상·런타임 어댑터 없음; 명시 호출 형식은 Pi의 `/skill:<name>` |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent/blob/main/website/docs/guides/work-with-skills.md) | `install-hermes.*`가 `~/.hermes`에 활성 스킬 22개와 source 카탈로그 설치 | Olympus 별칭·플러그인/훅/Mnemo·MCP·오케스트레이션 매핑 없음 |
| [OpenClaw](https://github.com/openclaw/openclaw/blob/main/docs/tools/skills.md) | `install-openclaw.*`가 `~/.openclaw`에 활성 스킬 22개와 source 카탈로그 설치 | 플러그인 패키징·Olympus 별칭·훅/Mnemo·MCP·네이티브 서브에이전트 검증 없음 |

따라서 정확한 짧은 문구는 **Claude Code, Codex CLI, Antigravity CLI, Grok Build, OpenCode에서 통합 지원;
Devin CLI에서 Claude 스킬 호환과 자체 Mnemo 대화 저장; OpenClaw과 Hermes Agent에서 skills-only
설치 지원; 그 밖의 Agent Skills 호스트에는 스킬 본문 이식 가능**입니다. [Paperthin](https://github.com/LilMGenius/paperthin)의 "on any agent"는
가벼운 스킬 형식 표면을 설명하는 문구라서, 훅과 상태를 가진 Olympus에 그대로 쓰면 과장입니다.

크로스 CLI 동기화는 `sync-claude-skills.js`, `sync-codex-assets.js`, `sync-antigravity-assets.js`와
skills-only `sync-portable-skills.js`가 처리합니다.
Codex 스킬은 기본적으로 전역에만 설치해 이 저장소의 `.agents/skills`와 중복 탐색되지
않습니다. 격리된 프로젝트 미러 테스트가 필요할 때만
`node scripts/sync-codex-assets.js --include-project-skills`를 사용합니다. 모든 런타임은
기본 거부 allowlist를 사용합니다. 런타임 전체 합집합은 사용자 진입점 22개와
`agent-team`·`mnemo` 어댑터 6개를 합친 28개입니다. 각 런타임은 호환되지 않는 어댑터
3개 또는 4개를 제외해 Claude 25개, Codex/Antigravity/독립 Grok·OpenCode 24개를 활성화하며,
Grok과 OpenCode는 설치 후 Claude의 공유 25개를 읽습니다. 공개 source-only 모듈 77개의 정확한 경로는 `SKILLS-CATALOG.md`에 기록합니다.
Antigravity는 `~/.gemini/antigravity-cli/skills/.olympus/source-skills/`에, Claude와 Codex는 각 홈의 `.olympus/source-skills/`에 보관합니다. Grok과 OpenCode는 Claude의 사본을 읽습니다. source-only 전체 활성화는
`--include-source-only-skills`, 기존 코딩 가이드 8개만 추가 활성화는 `--include-broad-coding-skills`를 사용합니다. source-only는 자연어 요청으로 카탈로그에서 읽을 수 있고, 일부 CLI가 미등록 slash를 모델 전달 전에 거부하므로 네이티브 `/스킬명` 메뉴가 필요할 때는 전체 opt-in을 사용합니다.
이 저장소의 스킬 소스와 이름이 같은 설치 디렉터리는 설치기가 관리하므로 동기화 때 교체·제거될 수 있고, 이름이 다른 로컬 스킬은 보존됩니다. 설치 사본을 직접 수정하지 말고 저장소 원본을 수정하거나 별도 이름을 사용하세요.
어느 CLI 런타임 표면에도 사용자 정의 에이전트를 배포하지 않습니다. 예전 옵션 `--include-source-only-agents`, `--include-project-agents`, `--include-passive-agents`, `--include-broad-coding-agents`는 기존 스크립트가 깨지지 않도록 받아들이지만 아무것도 설치하지 않습니다.

에이전트를 쓰던 스킬의 오케스트레이션 절차는 유지하고, 의미 역할만 각 CLI 내장 작업자에 매핑합니다.

| 의미 역할 | Claude | Codex | Antigravity | Grok | OpenCode |
|-----------|--------|-------|--------|------| --- |
| 읽기 전용 탐색 | `Explore` | `explorer` | `research` | `explore` | `explore` |
| 파일 수정·명령 실행 | `general-purpose` / 이름 있는 teammate | `worker` | Main 또는 명시적으로 정의한 쓰기 에이전트 | `general-purpose` | `general` |

공유 상태와 완료 판정은 메인 컨텍스트가 소유합니다. 작업자는 고유 파일 또는 반환값만 담당하며, 위임 도구가 없거나 병렬 이득이 없으면 같은 절차를 메인 컨텍스트에서 순차 실행합니다.

---

## 메모리 시스템 (므네모)

세션과 CLI를 넘나드는 3계층 영속 메모리.

```
세션 A: 작업 → #tags 저장 → 자동 또는 명시적 핸드오프 → MEMORY.md 업데이트
세션 B: MEMORY.md 로드 여부 확인·읽기 → 과거 검색 → 컨텍스트 복원
```

| 계층 | 저장소 | 로딩 |
|------|--------|------|
| **인덱스** | `MEMORY.md` | 미로딩 시 먼저 읽기 (100줄·5KB 이내) |
| **의미기억** | `memory/*.md` | 필요 시 |
| **일화기억** | `conversations/*.md` | 검색 시 |

오답노트/학습 패턴 결정론적 수집 포함:
- **에러** → 훅이 민감값을 제거한 이벤트를 `memory/gotchas/observations.jsonl`에 추가
- **성공** → 훅이 민감값을 제거한 이벤트를 `memory/learned/observations.jsonl`에 추가
- **정제** → 세션 핸드오프는 Mnemo에 포함된 `session-learning.md`로 현재 세션의 신규 관찰을 정제한다. 명시적인 백로그 재정제는 source-only `memory-distill`을 사용하며, 상시 분석 에이전트는 없음
- **백로그 진단** → 관찰 로그는 append-only로 절대 비워지지 않으므로, 백로그 판정은 누적 줄 수가 아니라 `.mnemo-distill-offset` 마커 대비 증분(delta)으로 (훅이 `.mnemo-status.md`로 대행)

---

## 구성 요소

### 스킬 소스 (105개, 기본 합집합 28개, 설치 표면별 활성 24개 또는 25개)

아래 표는 시작 시 레지스트리가 아니라 소스 목록입니다. 저빈도 문서 형식 도구, 서비스 통합, 프레임워크 레시피, 생성기는 명시 호출하거나 opt-in 설치하기 전까지 source-only로 남습니다.

| 카테고리 | 스킬 | 핵심 |
|----------|------|------|
| **AI 도구** | codex, antigravity, agent-team, llm-provider-setup + 5개 | 네이티브 멀티에이전트 오케스트레이션, 프로바이더·모델·추론 설정 |
| **파이프라인** | zephermine, zeus, argos, minos, closer, shipping-and-launch | 제로 인터랙션 풀 파이프라인, 출시 체크리스트 |
| **프론트엔드** | react-dev, frontend-design, theme-factory, stitch, seo-audit, ui-ux-auditor, data-visualization + 5개 | 9 팔레트, 47 폰트 페어링, 84 스타일, 테마 14종(한글 4종), SEO+AEO+GEO 2축 점수 감사(검색/AI 가시성), 차트 선택 가이드 |
| **개발** | iris, docker-deploy, database-schema-designer, deprecation-and-migration, documentation-and-adrs, social-login, code-reviewer + 7개 | REST API·MCP 명세→구현→점검(이리스), Docker, DB 설계, ADR, 마이그레이션, 소셜 로그인, 코드 품질 |
| **비즈니스** | biz-strategy, ceo, estimate, okr, daily-meeting-update | CEO 코칭, 견적서, OKR, 스탠드업 |
| **테스트** | minos, auto-continue-loop, flow-verifier, consistency-audit, aegis, themis + 3개 | 업무 규칙 비정합성 점검, 크로노스 루프, Playwright QA, 개인정보처리방침 생성(테미스) |
| **메모리** | mnemo, devin-mnemo, memory-compact, project-gotchas, memory-distill, recipe, atlas | TermSnap 부품 지도 전체 정리(아틀라스), 3계층 메모리, Devin 대화 저장 훅, raw 정제(rebuild), 프로젝트를 넘나드는 코드 레시피(`recipe.md` + 실행되는 견본, 개인 `~/code-recipes`) |
| **문서** | mermaid-diagrams, diagram-design, marp-slide, docx, pdf, draw-io, domain-dictionary + 3개 | 다이어그램, 에디토리얼 다이어그램 렌더링(.mmd → 브랜드 HTML+SVG, cathrynlavery/diagram-design MIT 벤더링), 프레젠테이션, 문서, 도메인 용어사전 |
| **메타** | autoresearch, skill-judge, manage-skills, plugin-forge, release-notes + 3개 | 스킬 자동 최적화 (Hill Climbing, holdout 입력으로 최종 판정), 관리, 릴리즈 |
| **Git** | commit-work, release-notes, deploymonitor | 커밋, CHANGELOG, 배포 |
| **미디어** | video-maker | 스크립트→음성(TTS)→컴포지션→자막→렌더를 Remotion(React/TSX) 또는 HyperFrames(HTML/CSS/GSAP)로, 프로젝트당 엔진 하나. 나레이션 영상·무내레이션 모션 단편·앱 홍보영상 brief 유형(앱 홍보는 실제 화면을 찍는 Capture 단계, 실패하면 가짜 UI 없이 중단). TTS 공급자 선택(Typecast·HeyGen·ElevenLabs·Gemini·Edge TTS·Kokoro)과 한국어 기본값, 렌더 QA에 정지 프레임·라우드니스 측정 |
| **리서치** | reddit-researcher | 시장 조사 + 리드 스코어링 |
| **번역** | ko-en-translator | 한↔영 양방향 번역 (기술 문서, 코드, i18n) |
| **유틸** | humanizer, jira, datadog-cli, excel2md + 3개 | AI 패턴 제거, 통합 |

### 에이전트 (배포하지 않음)

사용자 정의 에이전트는 배포하지 않습니다. 일반 분업은 각 CLI의 네이티브 서브에이전트가, 절차는 스킬이 담당하며, 스킬 안 규칙 본문은 그 스킬의 `references/`에 둡니다. `agents/`에 있던 참고 에이전트와 스킬이 소유하던 호환 프롬프트 2개는 v5.0.0 이후 설치·스킬 참조·호출이 없어 에이전트 설치 파이프라인과 함께 삭제했습니다. 다시 설치하면 예전 버전이 남긴 Olympus 에이전트 사본은 `_pruned-stale-olympus/`로 옮기고, 생성된 `AGENTS-CATALOG.md`는 지웁니다.

### 훅 (9개)

| 훅 | 이벤트 | 역할 |
|----|--------|------|
| reconcile-conversations | SessionStart | 원본 세션 기준 Claude/Codex/Antigravity/Grok 누락 턴 자동 복구 |
| save-response | Stop | 어시스턴트 응답 + #tags 자동 저장 |
| save-tool-use | PostToolUse | 도구 로깅 + 오답노트/학습 관찰 |
| save-conversation | UserPromptSubmit | 사용자 입력 영속화 |
| check-new-file | PreToolUse | 엔트로피 축소 체크 |
| protect-files | PreToolUse | 민감 파일 보호 |
| validate-api | PostToolUse | API 파일 검증 |
| loop-stop | Stop | 크로노스 자동 반복 |
| orchestrator-detector | UserPromptSubmit | 명시적인 Zeus·Agent Team 호출에만 스킬 경로 안내 |

---

## 네이티브 멀티에이전트 오케스트레이션

`/agent-team`(포세이돈)이 현재 CLI의 네이티브 작업자에게 일을 배분합니다. 젭마인 설계가 있으면 섹션을 웨이브로 실행하고, 없으면 조사·제안부터 한 뒤 같은 웨이브로 실행합니다. 네이티브 위임이 없으면 메인 에이전트가 같은 계약을 순차로 실행합니다.

8.0.0에서 따로 있던 다이달로스 PM(`workpm`)과 Orchestrator MCP 서버, `pmworker` 터미널 방식을 없앴습니다. 다시 설치하면 옛 런타임과 그것을 가리키는 등록을 함께 치웁니다. 직접 만든 서버를 `orchestrator`라는 이름으로 등록해 두었다면 그대로 둡니다.

---

## 생태계와 출처

Olympus는 개방형 `SKILL.md` 모델을 사용하며 더 넓은 Agent Skills 생태계에서 배웁니다.

- [Agent Skills 명세](https://agentskills.io/specification) — 이식 가능한 스킬 구조
- [Anthropic Skills](https://github.com/anthropics/skills) — 공식 예제와 복합 문서 워크플로우
- [Vercel skills CLI](https://github.com/vercel-labs/skills) — 여러 에이전트의 스킬 탐색·설치 생태계
- [Superpowers](https://github.com/obra/superpowers) — 방법론 중심 에이전트 워크플로우
- [Paperthin](https://github.com/LilMGenius/paperthin) — 저수준 크로스 에이전트 설계 패턴
- [humanizer](https://github.com/blader/humanizer) — `humanizer` 스킬의 영어 AI 글쓰기 패턴
- [im-not-ai](https://github.com/epoko77-ai/im-not-ai) — humanizer 한국어 모듈의 번역투 분류 체계와 실측 근거

벤더링한 구성 요소의 업스트림 라이선스는 해당 스킬 디렉터리 안에 보존합니다.

---

## 문서

- [설치와 옵션](SETUP.md)
- [워크플로우 가이드](docs/workflow-guide.md)
- [스킬 레지스트리와 충돌 복구](docs/skill-registry-migration.md)
- [변경 기록](CHANGELOG.md)

## 기여하기

이슈와 Pull Request를 환영합니다. PR을 열기 전에 [AGENTS.md](AGENTS.md)를 읽고, 정본 스킬
소스는 `skills/` 아래 하나로 유지하며, 저장소 테스트를 실행해 주세요.

```powershell
$tests = (Get-ChildItem scripts/tests -Filter '*.test.js').FullName
node --test $tests
```

```bash
node --test scripts/tests/*.test.js
```

Olympus가 설계 반복, 끊긴 핸드오프, 디버깅 루프 하나라도 줄여줬다면 Star로 표시해 주세요.
다른 개인 개발자가 이 프로젝트를 찾는 데 도움이 됩니다.

---

## 한국 GS 인증 사전점검

`gs-certification`은 한국의 GS(Good Software) 인증을 준비하는 **선택 실행 스킬**입니다.
GS 준비 요청에서만 1·2등급을 구분해 제품·문서·시험·결함·회귀 증거를 연결하며, 일반 개발에는 자동 적용하지 않습니다.

### 설치와 사용

```powershell
# Windows — Claude, Codex, Antigravity, Grok, OpenCode 설치/동기화
install.bat --all
```

```bash
# macOS/Linux/Git Bash
bash install.sh
```

기본 설치는 source-only입니다. 다섯 CLI의 카탈로그에서 정확한 SKILL.md를 찾아 읽으며,
Grok은 Claude의 공용 설치 경로를 사용합니다. 기본 slash 등록을 가정하지 않습니다.
제품 프로젝트에서 다음처럼 요청하세요.

```text
GS 인증 1등급 사전점검해줘
GS 인증 2등급 검사해줘. 점검만 하고 제품 코드는 수정하지 마.
GS 인증 1등급 대비해서 발견한 문제를 수정하고 회귀시험까지 해줘.
```

등급을 생략하면 먼저 확인합니다. 1등급은 품질평가, 2등급은 품질평가와 업무적합성을 별도로 관리하며,
기준과 결과는 기관·등급·제품 빌드·시험 환경별로 구분합니다. 점검 요청만으로 제품 수정·외부 제출을 수행하지 않습니다.

### ISO 기반 절차와 담당

[TTA 공식 안내](https://cs.tta.or.kr/tta/introduce/introCont.do?tabMode=cont&tnc_cls_no=T000127&tnc_lab=T000003&up_tnc_cls_no=T000020)에 따라
ISO/IEC 25023(품질 측정), 25041(품질 평가 지침), 25051(제품·문서 요구와 시험)을 기준 확인의 출발점으로 삼습니다.
실제 항목·측정법·기준치는 **신청기관·등급·제품 유형의 현행 시험평가기준**으로 확정합니다.

**기준·범위 확정 → 측정/시험 설계 → 실행 → 결함 보완·회귀 → 문서·증거 감리 → 준비도 보고**

| 담당 | GS 요청에서의 역할 |
|---|---|
| GS 스킬 | 기준 추적표, 등급별 실행 계획, 증거·결함 장부와 최종 준비도 |
| 코드리뷰어 | 서버 인가·입력값·업무 조건 및 실제 assertion 검토 |
| api-tester·미노스 | 정상/오류/경계값·직접 API 요청과 회귀시험 |
| 클리오 | 제품설명서·사용자취급설명서 대조와 절차 재현 |
| 아르고스 | 기준·측정·실행 결과·문서·결함/회귀의 연결 감리 |

필요한 모듈만 실행합니다. 헤스티아의 자동 정리나 모든 스킬의 일괄 실행을 강제하지 않습니다.
실행기는 검토한 프로젝트 테스트 명령을 실행해 시각·종료 코드·출력 해시를 수집합니다.
`EVIDENCE_COMPLETE`는 자동 증거 수집 완료이며, 아르고스 검토 전 READY로 간주하지 않습니다.

### 결과와 검증 범위

산출물은 `docs/gs-certification/grade-{1|2}/{run-id}/`에 기준표·시험 계획·실행 증거·문서 검토·결함·감리 결과로 저장합니다.
준비도는 READY / NEEDS_WORK / INCOMPLETE로 보고하며 **공식 인증 합격이나 공인 시험성적서를 대신하지 않습니다**.
기관 기준·장비·계정·실행 증거가 부족하면 미검증으로 남깁니다.

샘플 검증은 실제 loopback HTTP에서 권한 우회·비정상 입력·거부 후 저장/이벤트 변경을 탐지하고,
등급 누락·2등급 업무 결과·시간 초과·증거 덮어쓰기 방지를 확인합니다. 실제 제품 전체나 ISO 전문 전 조항을 검증한 것은 아닙니다.
장애 복구·재시작 후 영속 데이터 보존·DB 복원은 **프로젝트별 시험을 추가해야 하며 샘플에서 검증하지 않았습니다**.

[스킬](skills/gs-certification/SKILL.md) · [실행 프로토콜](skills/gs-certification/references/execution-protocol.md) ·
[기준 출처](skills/gs-certification/references/sources.md)

## 라이선스

[MIT](LICENSE)

---

**마지막 업데이트:** 2026-12-27
