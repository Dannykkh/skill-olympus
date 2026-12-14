# protect-files.ps1
# 중요 파일 수정 방지 (PreToolUse 훅)

# Claude와 Grok의 편집 대상 경로만 검사한다.
try {
    $json = [Console]::In.ReadToEnd() | ConvertFrom-Json -ErrorAction Stop
    $ToolInput = if ($null -ne $json.tool_input) { $json.tool_input } else { $json.toolInput }
    $FilePath = if ($null -ne $ToolInput.file_path) { $ToolInput.file_path } else { $ToolInput.path }
} catch {
    exit 0
}

# 파일 경로가 없으면 통과
if ($FilePath -isnot [string] -or !$FilePath) {
    exit 0
}
$FilePath = $FilePath.Replace('\', '/')

# 보호할 파일/패턴 목록
$ProtectedPatterns = @(
    "*.env",
    "*.env.local",
    "*.env.production",
    "*.pyc",
    "credentials.json",
    "secrets.yaml",
    "*.key",
    "*.pem",
    "*.p12"
)

# 보호할 디렉토리 목록
$ProtectedDirs = @(
    ".git",
    "node_modules",
    "__pycache__",
    ".venv",
    "venv"
)

$FileName = $FilePath.Split('/')[-1]

# Claude와 Grok의 PreToolUse는 종료 코드 2와 stderr로 거부 사유를 전달한다.
foreach ($pattern in $ProtectedPatterns) {
    if ($FileName -like $pattern) {
        [Console]::Error.WriteLine("[Hook] BLOCKED: Cannot modify protected file: $FilePath")
        exit 2
    }
}

# 디렉토리 검사
foreach ($dir in $ProtectedDirs) {
    if ("/$FilePath" -like "*/$dir/*") {
        [Console]::Error.WriteLine("[Hook] BLOCKED: Cannot modify files in protected directory: $dir")
        exit 2
    }
}

# 민감 정보 포함 여부 경고
if ($FileName -match "secret|credential|password") {
    Write-Host "[Hook] WARNING: Modifying potentially sensitive file: $FilePath"
    Write-Host "Please ensure no secrets are being committed."
}

exit 0
