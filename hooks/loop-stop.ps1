# loop-stop.ps1 - Stop 훅: 루프 활성화 시 세션 종료를 가로채서 같은 프롬프트를 재투입
# Grok 세션 가드: Grok Stop 페이로드는 camelCase라 이 스크립트가 재투입을 판단할 수 없음.
# Grok의 stop 게이트/루프는 Grok 네이티브 기능을 사용하므로 즉시 종료.
if ($env:GROK_HOOK_EVENT) { exit 0 }
if ($env:DEVIN_PROJECT_DIR) { exit 0 }

$ErrorActionPreference = "Stop"

# stdin을 UTF-8로 읽기. `$input | Out-String`은 PS 5.1 환경에서
# 시스템 코드페이지(cp949 등)로 디코드하여 한글 페이로드를 mojibake로 만들고,
# 결국 ConvertFrom-Json이 'invalid object' 에러로 실패함.
try {
    [Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
    [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
} catch {}
$hookInput = [Console]::In.ReadToEnd()

# Claude Stop owns only this runtime's state.
$stateFile = ".claude/loop-state.md"
if (-not (Test-Path -LiteralPath $stateFile -PathType Leaf)) {
    exit 0
}

$content = Get-Content -LiteralPath $stateFile -Raw -Encoding UTF8

# frontmatter 파싱
$frontmatterMatch = [regex]::Match($content, '(?s)^---\r?\n(.*?)\r?\n---')
if (-not $frontmatterMatch.Success) {
    Write-Error "loop: 상태 파일이 손상되었습니다. 루프를 중단합니다."
    Remove-Item $stateFile -Force
    exit 0
}
$fm = $frontmatterMatch.Groups[1].Value

function Get-FmValue($key) {
    $m = [regex]::Match($fm, "(?m)^${key}:[ \t]*(.*)$")
    if ($m.Success) { return $m.Groups[1].Value.Trim().Trim('"') }
    return ""
}

$iteration = Get-FmValue "iteration"
$maxIterations = Get-FmValue "max_iterations"
$completionPromise = Get-FmValue "completion_promise"
$stateSession = Get-FmValue "session_id"
$startedAt = Get-FmValue "started_at"

# 세션 격리
$hookObj = $hookInput | ConvertFrom-Json -ErrorAction SilentlyContinue
$hookSession = if ($hookObj.session_id) { $hookObj.session_id } else { "" }
if ($stateSession -and $stateSession -ne $hookSession) {
    exit 0
}

# stale 감지: started_at이 2시간 이상 지났으면 자동 비활성화
if ($startedAt) {
    try {
        $startTime = [DateTimeOffset]::Parse($startedAt)
        $elapsed = [DateTimeOffset]::UtcNow - $startTime
        if ($elapsed.TotalHours -ge 2) {
            Remove-Item $stateFile -Force
            @{ systemMessage = "Chronos EXHAUSTED: 2시간 초과 stale 루프 자동 종료 — 완료(success)가 아니라 미완료입니다. 이어서 진행하려면 /chronos를 다시 실행하세요." } | ConvertTo-Json -Compress
            exit 0
        }
    } catch {
        # 파싱 실패 시 무시하고 계속 진행
    }
}

# 숫자 검증
if ($iteration -notmatch '^\d+$' -or $maxIterations -notmatch '^\d+$') {
    Write-Error "loop: 상태 파일이 손상되었습니다. 루프를 중단합니다."
    Remove-Item $stateFile -Force
    exit 0
}

$iter = [int]$iteration
$maxIter = [int]$maxIterations

# 트랜스크립트에서 마지막 assistant 메시지 추출
$transcriptPath = $hookObj.transcript_path
if (-not $transcriptPath -or -not (Test-Path $transcriptPath)) {
    Write-Error "loop: 트랜스크립트를 찾을 수 없습니다. 루프를 중단합니다."
    Remove-Item $stateFile -Force
    exit 0
}

$lastLines = Get-Content $transcriptPath -Encoding UTF8 -Tail 500 | Where-Object { $_ -match '"role":"assistant"' }
if (-not $lastLines) {
    Write-Error "loop: assistant 메시지를 찾을 수 없습니다. 루프를 중단합니다."
    Remove-Item $stateFile -Force
    exit 0
}

$lastLine = $lastLines | Select-Object -Last 1
try {
    $parsed = $lastLine | ConvertFrom-Json
    $lastOutput = ($parsed.message.content | Where-Object { $_.type -eq "text" } | Select-Object -Last 1).text
} catch {
    Write-Error "loop: JSON 파싱 실패. 루프를 중단합니다."
    Remove-Item $stateFile -Force
    exit 0
}

# 주차 종료는 성공과 구분한다. 본문에서 마커를 언급한 것만으로 멈추지 않는다.
# Only the first nonblank line can be a terminal report heading.
$firstReportLine = $lastOutput -split '\r?\n' | Where-Object { $_.Trim() } | Select-Object -First 1
if ($firstReportLine -match '(?i)^[ \t#=*═_-]*Chronos[ \t]+Blocked(?:[ \t\r:=*_═—-]|$)') {
    Remove-Item $stateFile -Force
    @{ systemMessage = "Chronos Blocked: unresolved requirements are parked; loop stopped incomplete (not success). See the Owner Decision Brief." } | ConvertTo-Json -Compress
    exit 0
}

# A configured promise must be the final report line before optional tags.
if ($completionPromise -and $completionPromise -ne "null") {
    $result = [regex]::Match($lastOutput, '(?m)^[ \t]*<promise>([^\r\n]*)</promise>[ \t]*(?:\r?\n\s*#tags:[^\r\n]*)?\s*\z')
    $complete = $result.Success -and $result.Groups[1].Value.Trim() -ceq $completionPromise
} else {
    $complete = $firstReportLine -match '^[ \t#=*═_-]*Chronos[ \t]+Complete[ \t\r#=*═_-]*$'
}
if ($complete) {
    Remove-Item -LiteralPath $stateFile -Force
    exit 0
}

# 최대 반복 도달 — EXHAUSTED(미완료)로 종료. 성공과 구별되게 사유를 표면화한다.
if ($maxIter -gt 0 -and $iter -ge $maxIter) {
    Remove-Item $stateFile -Force
    @{ systemMessage = "Chronos EXHAUSTED: 최대 반복($maxIter) 소진으로 종료 — 완료(success)가 아니라 미완료입니다. 마지막 보고가 'Chronos Complete'/<promise>가 아니면 작업은 끝나지 않은 것입니다. 이어서 진행하려면 /chronos를 다시 실행하세요." } | ConvertTo-Json -Compress
    exit 0
}

# 다음 반복으로 진행
$nextIter = $iter + 1

# frontmatter 이후의 프롬프트 본문 추출
$parts = $content -split '(?m)^---\s*$', 3
if ($parts.Count -lt 3 -or $parts[2].Trim() -eq "") {
    Write-Error "loop: 프롬프트를 찾을 수 없습니다. 루프를 중단합니다."
    Remove-Item $stateFile -Force
    exit 0
}
$promptText = $parts[2].Trim()

# iteration 카운터 업데이트
$counter = [regex]'(?m)^iteration:[ \t]*\d+'
$newContent = $counter.Replace($content, "iteration: $nextIter", 1)
[IO.File]::WriteAllText((Get-Item -LiteralPath $stateFile).FullName, $newContent, [Text.UTF8Encoding]::new($false))

# 시스템 메시지 구성
$maxLabel = if ($maxIter -gt 0) { "${maxIter}회" } else { "무제한" }
$commonMsg = "Chronos loop ${nextIter}/${maxLabel} | 이전 작업 결과를 확인하고 다음 할 일을 찾아 진행하세요. 막힌 이슈는 사유와 함께 로그에 주차(Parked:)하고 다음 이슈로 넘어가세요 — 주차된 이슈는 할 작업으로 세지 않습니다. 모든 요구사항이 proved이고 검증 게이트가 PASS일 때만 첫 줄에 'Chronos Complete'를 단독으로 쓰세요. 실행할 이슈가 없고 미증명 요구사항이 주차되어 있으면 첫 줄에 'Chronos Blocked'를 쓰고 주차 이슈마다 Owner Decision Brief를 남기세요. 주차는 미완료이며 완료 promise를 출력하지 마세요."

if ($completionPromise -and $completionPromise -ne "null") {
    $sysMsg = "${commonMsg} 검증을 통과하면 마지막 독립 줄(태그 앞)에 정확히 다음을 쓰세요. <promise>$completionPromise</promise>"
} else {
    $sysMsg = $commonMsg
}

# 마지막 허용 반복이면(다음 턴이 상한) exhausted 정직 보고를 경고로 주입한다.
if ($maxIter -gt 0 -and $nextIter -ge $maxIter) {
    $sysMsg = "${sysMsg} | 주의: 이번이 마지막 허용 반복(${nextIter}/${maxIter})입니다. 작업이 끝나지 않았다면 더 손대지 말고 지금까지를 EXHAUSTED(미완)로 정직하게 보고하세요 — 요구사항→증거 표를 남기고, 검증 PASS를 실제로 확인하지 않았다면 <promise>나 'Chronos Complete'를 출력하지 마세요(거짓 완료 금지)."
}

# Stop 훅 block 응답
@{
    decision = "block"
    reason = $promptText
    systemMessage = $sysMsg
} | ConvertTo-Json -Compress
