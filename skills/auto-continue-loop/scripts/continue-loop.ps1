# continue-loop.ps1 - Codex notify 기반 Chronos 자동 재개

[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8
$PSDefaultParameterValues['*:Encoding'] = 'utf8'
$ErrorActionPreference = "Stop"

function Write-DebugLog([string]$message) {
    try {
        $debugDir = Join-Path $HOME ".codex\hooks"
        if (-not (Test-Path $debugDir)) {
            New-Item -ItemType Directory -Path $debugDir -Force | Out-Null
        }
        $debugFile = Join-Path $debugDir "chronos-continue.log"
        $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $message
        [System.IO.File]::AppendAllText($debugFile, $line + [Environment]::NewLine, [System.Text.Encoding]::UTF8)
    } catch {}
}

$threadPattern = '\A[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z'

# npm installs a POSIX shim next to codex.cmd. Keep one executable in PATH order.
function Resolve-CodexApplication {
    Get-Command codex -CommandType Application -ErrorAction SilentlyContinue |
        Where-Object { $env:OS -ne "Windows_NT" -or $_.Extension -in ".exe", ".com", ".cmd", ".bat" } |
        Select-Object -First 1
}

# The hidden worker receives only an owner UUID and a nonce, never a deletion path.
function Get-ResumePromptPath([string]$root, [string]$nonce) {
    return Join-Path $root "docs\chronos\codex-resume-$nonce.prompt.txt"
}

if ($args.Count -gt 0 -and $args[0] -ceq "--resume-worker") {
    if ($args.Count -ne 3 -or $args[1] -notmatch $threadPattern -or $args[2] -notmatch '\A[0-9a-f]{32}\z') {
        exit 1
    }
    $owner = $args[1]
    $promptFile = Get-ResumePromptPath $PWD.Path $args[2]
    $logFile = Join-Path $PWD.Path "docs\chronos\codex-resume.log"
    $exitCode = 1
    try {
        $text = Get-Content -LiteralPath $promptFile -Raw -Encoding UTF8
        $codexCommand = Resolve-CodexApplication
        if (-not $codexCommand) { throw "Codex launcher unavailable" }
        # Windows PowerShell also uses the console encoding for the native stdin preamble.
        $OutputEncoding = [Text.UTF8Encoding]::new($false)
        [Console]::InputEncoding = $OutputEncoding
        [Console]::OutputEncoding = $OutputEncoding
        # Windows PowerShell treats native stderr as errors, even for normal CLI progress.
        $ErrorActionPreference = "Continue"
        $text | & $codexCommand.Source exec --skip-git-repo-check resume $owner - 2>&1 |
            ForEach-Object { [IO.File]::AppendAllText($logFile, "$_" + [Environment]::NewLine) }
        $exitCode = $LASTEXITCODE
    } catch {
        Write-DebugLog "resume-failed: $($_.Exception.Message)"
    } finally {
        Remove-Item -LiteralPath $promptFile -Force -ErrorAction Stop
    }
    Write-DebugLog "resume-finished: exit=$exitCode"
    exit $exitCode
}

function Parse-JsonSafe([string]$text) {
    if (-not $text) { return $null }
    try { return ($text | ConvertFrom-Json) } catch { return $null }
}

function Get-PropertyValue($obj, [string]$name) {
    if ($null -eq $obj) { return $null }
    try {
        return $obj.PSObject.Properties[$name].Value
    } catch {
        return $null
    }
}

function Get-String($obj, [string]$name) {
    $value = Get-PropertyValue $obj $name
    if ($null -eq $value) { return "" }
    return "$value"
}

function Get-FirstString($obj, [string[]]$names) {
    foreach ($name in $names) {
        $value = Get-String $obj $name
        if ($value) { return $value.Trim() }
    }
    return ""
}

function Extract-Text($value) {
    if ($null -eq $value) { return "" }
    if ($value -is [string]) { return $value }
    if ($value -is [array]) {
        $parts = @()
        foreach ($item in $value) {
            $text = Extract-Text $item
            if ($text) { $parts += $text }
        }
        return ($parts -join "`n")
    }
    if ($value.PSObject.Properties["text"]) { return (Extract-Text $value.text) }
    if ($value.PSObject.Properties["content"]) { return (Extract-Text $value.content) }
    return "$value"
}

function Get-FrontmatterMatch([string]$content) {
    return [regex]::Match($content, '(?s)^---\r?\n(.*?)\r?\n---')
}

function Get-FmValue([string]$frontmatter, [string]$key) {
    $match = [regex]::Match($frontmatter, "(?m)^${key}:[ \t]*(.*)$")
    if ($match.Success) {
        return $match.Groups[1].Value.Trim().Trim('"')
    }
    return ""
}

function Upsert-FmValue([string]$content, [string]$key, [string]$rawValue) {
    $header = (Get-FrontmatterMatch $content).Groups[1]
    $entry = [regex]::Match($header.Value, "(?m)^${key}:[^\r\n]*")
    if ($entry.Success) {
        $index = $header.Index + $entry.Index
        return $content.Remove($index, $entry.Length).Insert($index, "${key}: $rawValue")
    }
    return $content.Insert($header.Index, "${key}: $rawValue`n")
}

function Escape-DoubleQuoted([string]$value) {
    if ($null -eq $value) { return "" }
    return ($value -replace '\\', '\\' -replace '"', '\"')
}

function Remove-StateFile([string]$path, [string]$reason) {
    try {
        Remove-Item $path -Force
        Write-DebugLog $reason
    } catch {
        Write-DebugLog "remove-state-failed: $path | $($_.Exception.Message)"
    }
}

function Should-StopLoop([string]$outputText, [string]$heading, [string]$completionPromise) {
    if (-not $completionPromise -or $completionPromise -eq "null") {
        return $heading -match '^[ \t#=*═_-]*Chronos[ \t]+Complete[ \t\r#=*═_-]*$'
    }
    # A child heading cannot finish the parent pipeline.
    $result = [regex]::Match($outputText, '(?m)^[ \t]*<promise>([^\r\n]*)</promise>[ \t]*(?:\r?\n\s*#tags:[^\r\n]*)?\s*\z')
    return $result.Success -and $result.Groups[1].Value.Trim() -ceq $completionPromise
}

# payload 소스 우선순위: argv(파일/문자열) → 파이프라인 $input → stdin(bounded)
# 기존엔 stdin을 먼저 읽었으나, save-turn 체인에서 stdin이 열린 채 전달되면 무한 대기로
# save-turn 프로세스 전체가 행이 됨 (gotcha 046). argv가 주 전달 경로이므로 먼저 확인한다.
$payload = $null
if ($args.Count -gt 0) {
    $candidate = $args[-1]
    if (Test-Path -LiteralPath $candidate) {
        $payload = (Get-Content -LiteralPath $candidate -Raw)
    } else {
        $payload = $candidate
    }
    if ($payload) { $payload = $payload.Trim() }
}
if (-not $payload) {
    try {
        $pipelineParts = @()
        foreach ($item in $input) {
            if ($null -ne $item) { $pipelineParts += "$item" }
        }
        $payload = ($pipelineParts -join [Environment]::NewLine).Trim()
    } catch {}
}
if (-not $payload) {
    try {
        # stdin 워치독 v2 (gotcha 063): 15초 내 미도착 시 fail-open 종료 — 미완료 stdin read가
        # 남은 채 native 명령을 호출하면 PS 5.1 stdin 전달 대기에 걸려 행이 된다.
        # 기존 StreamReader.ReadToEndAsync + Wait는 PS 5.1에서 동기 블로킹되어 워치독이 무효였음
        # (실측: EOF까지 대기) → raw stream ReadAsync(byte[]) chunk 루프 + deadline만 진짜 비동기.
        $mnemoDeadline = [DateTime]::UtcNow.AddSeconds(15)
        $mnemoStdin = [Console]::OpenStandardInput()
        $mnemoBuf = New-Object System.IO.MemoryStream
        $mnemoChunk = New-Object byte[] 65536
        $mnemoTimedOut = $false
        while ($true) {
            $mnemoReadTask = $mnemoStdin.ReadAsync($mnemoChunk, 0, $mnemoChunk.Length)
            $mnemoRemainMs = [int][Math]::Max(0, ($mnemoDeadline - [DateTime]::UtcNow).TotalMilliseconds)
            if (-not $mnemoReadTask.Wait($mnemoRemainMs)) { $mnemoTimedOut = $true; break }
            if ($mnemoReadTask.Result -le 0) { break }
            $mnemoBuf.Write($mnemoChunk, 0, $mnemoReadTask.Result)
        }
        if ($mnemoTimedOut) { exit 0 }
        $payload = ([System.Text.Encoding]::UTF8.GetString($mnemoBuf.ToArray())).Trim()
    } catch {}
}

if (-not $payload) {
    exit 0
}

$hook = Parse-JsonSafe $payload
if (-not $hook) {
    Write-DebugLog "skip: invalid notify payload"
    exit 0
}

$baseDir = Get-FirstString $hook @("cwd", "working-directory", "working_directory", "project-root", "project_root", "workspace-root", "workspace_root")
if (-not $baseDir) {
    $baseDir = $PWD.Path
}
if (-not (Test-Path -LiteralPath $baseDir)) {
    Write-DebugLog "skip: baseDir not found $baseDir"
    exit 0
}

# Codex notify payload can point at a subdirectory. Loop state is stored at the
# project root, so normalize before looking for the Codex state file.
try {
    $gitRoot = & git -C $baseDir rev-parse --show-toplevel 2>$null
    if ($LASTEXITCODE -eq 0 -and $gitRoot) {
        $normalizedRoot = $gitRoot.Replace('/', '\')
        if (Test-Path -LiteralPath $normalizedRoot) {
            $baseDir = $normalizedRoot
        }
    }
} catch {}

$stateFile = Join-Path $baseDir ".codex\loop-state.md"
if (-not (Test-Path -LiteralPath $stateFile -PathType Leaf)) {
    exit 0
}

$content = Get-Content -LiteralPath $stateFile -Raw -Encoding UTF8
$frontmatterMatch = Get-FrontmatterMatch $content
if (-not $frontmatterMatch.Success) {
    Remove-StateFile $stateFile "invalid-state-frontmatter"
    exit 0
}

$frontmatter = $frontmatterMatch.Groups[1].Value
$iteration = Get-FmValue $frontmatter "iteration"
$maxIterations = Get-FmValue $frontmatter "max_iterations"
$completionPromise = Get-FmValue $frontmatter "completion_promise"
$stateSession = Get-FmValue $frontmatter "session_id"
$lastTurnId = Get-FmValue $frontmatter "last_turn_id"

$turnId = Get-FirstString $hook @("turn-id", "turn_id")
$hookSession = Get-FirstString $hook @("thread-id", "thread_id", "session-id", "session_id")
$assistantValue = Get-PropertyValue $hook "last-assistant-message"
if ($null -eq $assistantValue) {
    $assistantValue = Get-PropertyValue $hook "last_assistant_message"
}
$lastOutput = (Extract-Text $assistantValue).Trim()

# Never select the latest session in a shared workspace.
if ($hookSession -notmatch $threadPattern -or $stateSession -ne $hookSession) {
    Write-DebugLog "skip: missing or mismatched loop owner"
    exit 0
}

if ($turnId -and $lastTurnId -and $turnId -eq $lastTurnId) {
    Write-DebugLog "skip: duplicate turn $turnId"
    exit 0
}

# Stale guard: 2시간 초과 시 자동 종료
$startedAt = Get-FmValue $frontmatter "started_at"
if ($startedAt) {
    try {
        $startTime = [DateTimeOffset]::Parse($startedAt)
        $elapsed = [DateTimeOffset]::UtcNow - $startTime
        if ($elapsed.TotalHours -ge 2) {
            Remove-StateFile $stateFile "stale-loop: $([int]$elapsed.TotalSeconds)s elapsed (>2h)"
            exit 0
        }
    } catch {
        # 파싱 실패 시 무시 — stale guard 비활성
    }
}

if ($iteration -notmatch '^\d+$' -or $maxIterations -notmatch '^\d+$') {
    Remove-StateFile $stateFile "invalid-state-counters"
    exit 0
}

$iter = [int]$iteration
$maxIter = [int]$maxIterations

# An explicit report heading stops parked work without claiming success.
# Only the first nonblank line can be a terminal report heading.
$firstReportLine = $lastOutput -split '\r?\n' | Where-Object { $_.Trim() } | Select-Object -First 1
if ($firstReportLine -match '(?i)^[ \t#=*═_-]*Chronos[ \t]+Blocked(?:[ \t\r:=*_═—-]|$)') {
    Remove-StateFile $stateFile "loop-blocked: unresolved requirements parked (not success)"
    exit 0
}

if (Should-StopLoop $lastOutput $firstReportLine $completionPromise) {
    Remove-StateFile $stateFile "loop-complete: assistant signalled completion"
    exit 0
}

if ($maxIter -gt 0 -and $iter -ge $maxIter) {
    Remove-StateFile $stateFile "loop-exhausted: max-iterations=$maxIter (not success)"
    exit 0
}

$promptText = $content.Substring($frontmatterMatch.Index + $frontmatterMatch.Length).Trim()
if (-not $promptText) {
    Remove-StateFile $stateFile "invalid-state-empty-prompt"
    exit 0
}

$nextIter = $iter + 1
$updatedContent = Upsert-FmValue $content "iteration" "$nextIter"
if ($turnId) {
    $updatedContent = Upsert-FmValue $updatedContent "last_turn_id" ('"' + (Escape-DoubleQuoted $turnId) + '"')
}
[IO.File]::WriteAllText((Get-Item -LiteralPath $stateFile).FullName, $updatedContent, [Text.UTF8Encoding]::new($false))

$docsDir = Join-Path $baseDir "docs\chronos"
New-Item -ItemType Directory -Path $docsDir -Force | Out-Null

$maxLabel = if ($maxIter -gt 0) { "${maxIter}회" } else { "무제한" }
$resumePrompt = @(
    "Chronos auto-continue ${nextIter}/${maxLabel}",
    "",
    "Original task:",
    $promptText,
    "",
    "Continue from the current repository state.",
    "- Inspect the latest files, tests, logs, and diff before acting.",
    "- Promote the top actionable next step immediately instead of stopping.",
    "- Park blocked issues in docs/chronos/chronos-log.md with a reason ('Parked: {issue} - {reason}') and move on; parked issues do not count as actionable work.",
    "- Do not ask the user to continue.",
    "- Keep changes inside the saved scope and avoid unrelated refactors.",
    "- Write 'Chronos Complete' alone on the first line only when every requirement is proved and the verification gate passes. If no actionable work remains but unproved requirements are parked, start the report with 'Chronos Blocked' and include an Owner Decision Brief per parked issue; do not output a completion promise."
)

if ($completionPromise -and $completionPromise -ne "null") {
    $resumePrompt += "- Only after every requirement is proved and the verification gate actually passes, put this exact text on the final line before any tags: <promise>$completionPromise</promise>. Never output a promise that is not literally true."
}

if ($maxIter -gt 0 -and $nextIter -ge $maxIter) {
    $resumePrompt += "- NOTE: this is the final allowed iteration ($nextIter/$maxIter). If the work is not done, stop changing things and report the current state honestly as EXHAUSTED (incomplete): leave a requirement-to-evidence table, and do NOT output <promise> or 'Chronos Complete' unless the verification gate actually passed."
}

$resumePromptText = ($resumePrompt -join "`n")
$nonce = [guid]::NewGuid().ToString("N")
$promptFile = Get-ResumePromptPath $baseDir $nonce

if ($env:CHRONOS_DRY_RUN -eq "1") {
    $previewFile = Join-Path $docsDir "codex-resume-preview.txt"
    Set-Content -LiteralPath $promptFile -Value $resumePromptText -NoNewline
    Set-Content -LiteralPath $previewFile -Value $resumePromptText
    Write-DebugLog "dry-run: resume $hookSession - prepared prompt at $promptFile"
    exit 0
}

$codexCommand = Resolve-CodexApplication
if (-not $codexCommand) {
    Write-DebugLog "skip: codex command not found"
    exit 0
}

Set-Content -LiteralPath $promptFile -Value $resumePromptText -NoNewline
try {
    $workerArgs = @("-NoLogo", "-NoProfile", "-NonInteractive", "-File", ('"{0}"' -f $PSCommandPath),
                    "--resume-worker", $hookSession, $nonce)
    Start-Process -FilePath (Get-Process -Id $PID).Path -WorkingDirectory $baseDir -ArgumentList $workerArgs -WindowStyle Hidden
    Write-DebugLog "spawned: turn=$turnId next=$nextIter state=$stateFile"
} catch {
    Remove-Item -LiteralPath $promptFile -Force -ErrorAction SilentlyContinue
    Write-DebugLog "spawn-failed: $($_.Exception.Message)"
}
