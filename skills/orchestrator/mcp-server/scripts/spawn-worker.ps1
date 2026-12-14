# spawn-worker.ps1
# Orchestrator Worker를 새 터미널에서 실행하는 스크립트
# 멀티AI 지원: Claude, Codex, Antigravity
#
# 사용법:
#   .\spawn-worker.ps1 -WorkerId "worker-1" -ProjectRoot "C:\project" -AutoTerminate 1 -AIProvider "claude"

param(
    [Parameter(Mandatory=$true)]
    [string]$WorkerId,

    [Parameter(Mandatory=$true)]
    [string]$ProjectRoot,

    [Parameter(Mandatory=$false)]
    [string]$AutoTerminate = "1",

    [Parameter(Mandatory=$true)]
    [ValidateSet("claude", "codex", "antigravity")]
    [string]$AIProvider,

    [Parameter(Mandatory=$false)]
    [string]$LogFile = ""
)

# 로그 함수 — 콘솔 + 파일 동시 출력
function Write-Log {
    param([string]$Message, [string]$Color = "White")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $logLine = "[$timestamp] $Message"
    Write-Host $Message -ForegroundColor $Color
    if ($LogFile) {
        Add-Content -Path $LogFile -Value $logLine -ErrorAction SilentlyContinue
    }
}

# 환경 변수 설정
$env:ORCHESTRATOR_WORKER_ID = $WorkerId
$env:ORCHESTRATOR_PROJECT_ROOT = $ProjectRoot
$env:ORCHESTRATOR_AI_PROVIDER = $AIProvider

Write-Log "" "White"
Write-Log "========================================" "Cyan"
Write-Log "  Orchestrator Worker Starting..." "Cyan"
Write-Log "========================================" "Cyan"
Write-Log "" "White"
Write-Log "Worker ID: $WorkerId" "Yellow"
Write-Log "AI Provider: $AIProvider" "Yellow"
Write-Log "Project: $ProjectRoot" "Yellow"
Write-Log "Auto-terminate: $($AutoTerminate -eq '1')" "Yellow"
Write-Log "Log: $LogFile" "Yellow"
Write-Log "" "White"

# Worker 시스템 프롬프트 — 임시 파일로 전달 (stdin 파이프 문제 회피)
$systemPrompt = @"
당신은 Orchestrator Worker입니다. Worker ID: $WorkerId

## 자동 모드
1. orchestrator_get_available_tasks로 사용 가능한 태스크 확인
2. 태스크가 있으면 orchestrator_claim_task로 담당 선언
3. 태스크 수행 (코드 작성, 파일 수정 등)
4. orchestrator_complete_task 또는 orchestrator_fail_task로 완료 보고
5. 반복

## 자동 종료 조건
- allTasksCompleted가 true면 즉시 종료
- hasRemainingWork가 false이고 availableTasks가 비어있으면 대기 후 재확인

## 중요 규칙
- 파일 수정 전 반드시 orchestrator_lock_file 호출
- 작업 완료 시 모든 락은 자동 해제됨
- 에러 발생 시 orchestrator_fail_task로 보고

지금 바로 orchestrator_get_available_tasks를 호출하여 작업을 시작하세요.
"@

# 프로젝트 디렉토리로 이동
if (-not (Test-Path $ProjectRoot)) {
    Write-Log "ERROR: Project root not found: $ProjectRoot" "Red"
    exit 1
}
Set-Location $ProjectRoot

# 프롬프트를 임시 파일에 저장 (stdin 파이프 대신)
$promptFile = Join-Path $env:TEMP "orchestrator-prompt-$WorkerId.txt"
[System.IO.File]::WriteAllText($promptFile, $systemPrompt, [System.Text.Encoding]::UTF8)

# AI Provider별 CLI 실행
$providerExitCode = 0
try {
    switch ($AIProvider) {
        "claude" {
            $cliPath = Get-Command claude -ErrorAction SilentlyContinue
            if (-not $cliPath) {
                Write-Log "ERROR: claude command not found in PATH" "Red"
                exit 1
            }
            Write-Log "CLI_STARTED: Claude Code at $($cliPath.Source)" "Green"
            # 임시 파일에서 읽어 stdin으로 전달 (멀티라인 안전)
            Get-Content $promptFile -Raw | claude --permission-mode auto
            $providerExitCode = $LASTEXITCODE
            if ($providerExitCode -ne 0) {
                throw "Claude exited with code $providerExitCode"
            }
        }
        "codex" {
            $cliPath = Get-Command codex -ErrorAction SilentlyContinue
            if (-not $cliPath) {
                Write-Log "ERROR: codex command not found in PATH" "Red"
                exit 1
            }
            Write-Log "CLI_STARTED: Codex CLI at $($cliPath.Source)" "Green"
            # Non-interactive mode: automatic review remains inside the workspace-write sandbox.
            Get-Content $promptFile -Raw | codex --approve-for-me --sandbox workspace-write exec --skip-git-repo-check
            $providerExitCode = $LASTEXITCODE
            if ($providerExitCode -ne 0) {
                throw "Codex exited with code $providerExitCode"
            }
        }
        "antigravity" {
            $cliPath = Get-Command agy -ErrorAction SilentlyContinue
            if (-not $cliPath) {
                Write-Log "ERROR: agy command not found in PATH" "Red"
                exit 1
            }
            Write-Log "CLI_STARTED: Antigravity CLI at $($cliPath.Source)" "Green"
            $antigravityTimeout = if ($env:ANTIGRAVITY_TIMEOUT_SECONDS) { [int]$env:ANTIGRAVITY_TIMEOUT_SECONDS } else { 600 }
            $antigravityPrompt = Get-Content $promptFile -Raw
            $job = Start-Job -ScriptBlock {
                param($prompt)
                try {
                    $output = agy -p $prompt --output-format text 2>&1
                    $exitCode = if ($null -eq $LASTEXITCODE) { 1 } else { $LASTEXITCODE }
                    # 구분 정보는 Start-Job이 객체를 직렬화하기 전에 확인한다.
                    $diagnostics = @($output | Where-Object { $_ -is [System.Management.Automation.ErrorRecord] })
                    $response = @($output | Where-Object { $_ -is [string] -and $_.Trim() })
                    [pscustomobject]@{
                        Output = @($output)
                        ExitCode = $exitCode
                        Denied = [bool]($diagnostics -match 'auto-denied|permission_cancelled')
                        Empty = $response.Count -eq 0
                    }
                } catch {
                    [pscustomobject]@{ Output = @($_.Exception.Message); ExitCode = 1 }
                }
            } -ArgumentList $antigravityPrompt
            if (-not (Wait-Job $job -Timeout $antigravityTimeout)) {
                Stop-Job $job -ErrorAction SilentlyContinue
                Remove-Job $job -Force -ErrorAction SilentlyContinue
                Write-Log "ERROR: Antigravity timeout after ${antigravityTimeout}s" "Red"
                exit 124
            }
            $jobResult = Receive-Job $job -ErrorAction Stop
            $jobResult.Output | ForEach-Object { Write-Output $_ }
            $providerExitCode = [int]$jobResult.ExitCode
            Remove-Job $job -Force
            if ($providerExitCode -ne 0) {
                throw "Antigravity exited with code $providerExitCode"
            }
            if ($jobResult.Denied) { throw 'Antigravity permission denied' }
            if ($jobResult.Empty) { throw 'Antigravity empty response' }
        }
    }
    Write-Log "Worker $WorkerId finished successfully" "Green"
} catch {
    Write-Log "ERROR: $AIProvider execution failed - $($_.Exception.Message)" "Red"
    if ($providerExitCode -ne 0) {
        exit $providerExitCode
    }
    exit 1
} finally {
    # 임시 프롬프트 파일 정리
    if (Test-Path $promptFile) {
        Remove-Item $promptFile -ErrorAction SilentlyContinue
    }
}

# 자동 종료가 비활성화된 경우 대기
if ($AutoTerminate -eq "0") {
    Write-Log "" "White"
    Write-Log "Worker finished. Press any key to close..." "Yellow"
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
}
