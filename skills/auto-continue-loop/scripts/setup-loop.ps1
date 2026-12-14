# setup-loop.ps1 — Chronos 강제 루프 시작 (Windows)
# 상태 파일을 생성하고, Stop 훅(loop-stop.ps1)이 세션 종료를 가로채게 함

param(
    [Parameter(ValueFromRemainingArguments=$true)]
    [string[]]$Arguments
)

$ErrorActionPreference = "Stop"
$maxIterations = 50
$completionPromise = "null"
$promptParts = @()
$goalMode = $false
$runtime = ""
$i = 0

while ($i -lt $Arguments.Count) {
    switch ($Arguments[$i]) {
        "--help" {
            Write-Host @"
Chronos Loop — AI가 반복하며 작업을 완성합니다

사용법:
  /chronos 할일 [옵션]

옵션:
  --max-iterations <횟수>         최대 반복 횟수 (기본: 50, 0=무제한)
  --completion-promise '<조건>'   완료 조건
  --runtime <CLI>                claude, codex, antigravity 중 하나
  --goal-mode                    현재 CLI에서 이 세션의 폴백 상태만 정리
  --help                         도움말

예시:
  /chronos TODO API 만들어줘 --completion-promise '모든 테스트 통과' --max-iterations 20
  /chronos --max-iterations 10 인증 버그 고쳐줘

중단: pwsh -File skills/auto-continue-loop/scripts/cancel-loop.ps1
"@
            exit 0
        }
        "--max-iterations" {
            $i++
            if ($i -ge $Arguments.Count -or $Arguments[$i] -notmatch '^\d+$') {
                Write-Error "max-iterations에는 숫자를 넣어주세요."
                exit 1
            }
            $maxIterations = [int]$Arguments[$i]
        }
        "--completion-promise" {
            $i++
            if ($i -ge $Arguments.Count) {
                Write-Error "completion-promise에 완료 조건을 넣어주세요."
                exit 1
            }
            $completionPromise = $Arguments[$i]
        }
        "--goal-mode" {
            $goalMode = $true
        }
        "--runtime" {
            $i++
            if ($i -ge $Arguments.Count -or $Arguments[$i] -notin @("claude", "codex", "antigravity")) {
                Write-Error "runtime은 claude, codex, antigravity 중 하나여야 합니다."
                exit 1
            }
            $runtime = $Arguments[$i]
        }
        default {
            $promptParts += $Arguments[$i]
        }
    }
    $i++
}

$prompt = $promptParts -join " "

if (-not $runtime) {
    if ($env:CODEX_THREAD_ID) {
        $runtime = "codex"
    } elseif ($env:ANTIGRAVITY_CONVERSATION_ID -and -not $env:CLAUDE_CODE_SESSION_ID) {
        $runtime = "antigravity"
    } else {
        $runtime = "claude"
    }
}
switch ($runtime) {
    "claude" { $stateDir = ".claude"; $sessionId = $env:CLAUDE_CODE_SESSION_ID }
    "codex" { $stateDir = ".codex"; $sessionId = $env:CODEX_THREAD_ID }
    "antigravity" { $stateDir = ".chronos"; $sessionId = $env:ANTIGRAVITY_CONVERSATION_ID }
}
$statePath = Join-Path $stateDir "loop-state.md"

if ($goalMode) {
    Write-Host "Chronos goal 모드: 네이티브 /goal이 Stop 게이트를 담당합니다."
    if (-not (Test-Path -LiteralPath $statePath -PathType Leaf)) { exit 0 }
    # 프롬프트 본문의 session_id는 소유권 근거가 아니다. 불완전한 헤더도 보존한다.
    $content = Get-Content -LiteralPath $statePath -Raw -Encoding utf8
    $header = [regex]::Match([string]$content, '(?ms)\A---\r?\n(.*?)^---\r?$')
    $owners = [regex]::Matches($header.Groups[1].Value, '(?m)^session_id:([^\r\n]*)')
    if ($owners.Count -ne 1) {
        Write-Error "소유권을 확인할 수 없어 $statePath 파일을 보존합니다."
    }
    $owner = $owners[0].Groups[1].Value.Trim()
    if ($owner -and $owner -cne $sessionId) {
        Write-Host "다른 세션의 루프를 보존합니다."
        exit 0
    }
    Remove-Item -LiteralPath $statePath
    exit 0
}

if (-not $prompt) {
    Write-Error "할 일을 알려주세요!`n`n  예시: /chronos TODO API 만들어줘 --max-iterations 20"
    exit 1
}

if ($runtime -eq "codex" -and [string]$sessionId -notmatch '\A[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\z') {
    Write-Error "유효한 CODEX_THREAD_ID가 없어 자동 재개를 설정하지 않습니다. 현재 세션에서 직접 진행하세요."
}

New-Item -ItemType Directory -Path $stateDir -Force | Out-Null
if (Test-Path -LiteralPath $statePath) {
    Write-Error "기존 루프와 반복 예산을 보존합니다. $statePath 파일을 확인하세요."
}

$cpYaml = if ($completionPromise -ne "null") { "`"$completionPromise`"" } else { "null" }
$now = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")

$stateContent = @"
---
active: true
iteration: 1
session_id: $sessionId
last_turn_id: ""
max_iterations: $maxIterations
completion_promise: $cpYaml
started_at: "$now"
---

$prompt
"@

# 검사 직후 다른 setup이 먼저 생성한 경우에도 덮어쓰지 않는다.
$absolutePath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($statePath)
$bytes = [System.Text.Encoding]::UTF8.GetBytes($stateContent + [Environment]::NewLine)
$stream = [System.IO.File]::Open($absolutePath, [System.IO.FileMode]::CreateNew, [System.IO.FileAccess]::Write)
try {
    $stream.Write($bytes, 0, $bytes.Length)
} finally {
    $stream.Dispose()
}

$maxLabel = if ($maxIterations -gt 0) { "${maxIterations}회" } else { "무제한" }
$cpLabel = if ($completionPromise -ne "null") { $completionPromise } else { "없음" }

Write-Host @"
Chronos Loop 시작

반복: 1회차
최대 반복: $maxLabel
완료 조건: $cpLabel
상태 파일: $statePath

AI가 작업 → 끝내려 함 → CLI 훅 체인이 같은 프롬프트 재투입
매 반복마다 이전 결과를 보면서 점진적으로 완성도를 높입니다.

중단: pwsh -File skills/auto-continue-loop/scripts/cancel-loop.ps1 (Linux/Mac: bash ./cancel-loop.sh)

"@

Write-Host $prompt

if ($completionPromise -ne "null") {
    Write-Host ""
    Write-Host "════════════════════════════════════════"
    Write-Host "  완료하려면 이걸 출력하세요:"
    Write-Host "  <promise>$completionPromise</promise>"
    Write-Host ""
    Write-Host "  진짜 완료됐을 때만 출력하세요!"
    Write-Host "════════════════════════════════════════"
}
