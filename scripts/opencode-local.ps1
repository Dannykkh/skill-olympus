# Use an independent global profile for this invocation only. Workspace
# instructions, the CLI's own permission checks and project plugins still apply.
param(
    [string]$Model,
    [switch]$Light
)

$ErrorActionPreference = 'Stop'
$profileArgs = @($Model, '--olympus-only')
if ($Light) { $profileArgs += '--light' }
$overlay = & node (Join-Path $PSScriptRoot 'opencode-ollama.js') @profileArgs
if ($LASTEXITCODE -ne 0 -or !$overlay) { throw 'Could not prepare the Ollama profile.' }

$previous = @{}
foreach ($key in 'XDG_CONFIG_HOME','OPENCODE_CONFIG','OPENCODE_CONFIG_DIR','OPENCODE_CONFIG_CONTENT') {
    $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
}
try {
    $env:XDG_CONFIG_HOME = Join-Path $HOME '.olympus/opencode-local'
    $env:OPENCODE_CONFIG = $null
    $env:OPENCODE_CONFIG_DIR = $null
    $env:OPENCODE_CONFIG_CONTENT = $overlay
    & opencode @args
    $status = $LASTEXITCODE
} finally {
    foreach ($key in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process')
    }
}
exit $status
