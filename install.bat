@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

REM ============================================
REM   Claude Code Customizations Installer
REM   Auto-install Skills, Hooks + MCP
REM   Usage: install.bat [--uninstall] [--all] [--llm ...] [--only ...] [--skip ...] [--include-source-only-skills] [--register-mcp]
REM ============================================

set "SCRIPT_DIR=%~dp0"

set "SHOW_HELP=0"
for %%A in (%*) do (
    if /i "%%~A"=="--help" set "SHOW_HELP=1"
    if /i "%%~A"=="-h" set "SHOW_HELP=1"
)
if "!SHOW_HELP!"=="1" (
    echo Usage: install.bat [options]
    echo.
    echo   --all                              Install five default CLI targets
    echo   --llm claude,codex,antigravity,grok,opencode,openclaw,hermes
    echo                                      Install selected targets; OpenClaw/Hermes are skills-only
    echo   --uninstall                        Remove managed assets
    echo   --include-source-only-skills       Register optional source-only skills
    echo   --include-broad-coding-skills      Register legacy broad coding skills
    echo   --register-mcp                     Also register Playwright and Orchestrator MCP servers
    echo                                      Default: not registered. A registered stdio MCP server
    echo                                      starts with every CLI session.
    echo   --help, -h                         Show this help without changing files
    exit /b 0
)

set "CLAUDE_DIR=%USERPROFILE%\.claude"
set "CODEX_DIR=%CODEX_HOME%"
if not defined CODEX_DIR set "CODEX_DIR=%USERPROFILE%\.codex"
for %%I in ("%CODEX_DIR%") do set "CODEX_DIR=%%~fI"
set "ANTIGRAVITY_ROOT=%ANTIGRAVITY_HOME%"
if not defined ANTIGRAVITY_ROOT set "ANTIGRAVITY_ROOT=%USERPROFILE%\.gemini"
for %%I in ("%ANTIGRAVITY_ROOT%") do set "ANTIGRAVITY_ROOT=%%~fI"
set "OPENCLAW_DIR=%OPENCLAW_HOME%"
if not defined OPENCLAW_DIR set "OPENCLAW_DIR=%USERPROFILE%\.openclaw"
for %%I in ("%OPENCLAW_DIR%") do set "OPENCLAW_DIR=%%~fI"
set "HERMES_DIR=%HERMES_HOME%"
if not defined HERMES_DIR set "HERMES_DIR=%USERPROFILE%\.hermes"
for %%I in ("%HERMES_DIR%") do set "HERMES_DIR=%%~fI"
set "CREATED_CLAUDE_DIR=0"
set "HAS_CLAUDE_CLI=0"
set "JQ_MISSING=0"
set "CLAUDE_MCP_RESULT=not-run"
set "CLAUDE_MCP_FAILED=0"
set "CLAUDE_ORCH_RESULT=not-run"
set "CODEX_MNEMO_RESULT=not-run"
set "CODEX_SYNC_RESULT=not-run"
set "CODEX_MCP_RESULT=not-run"
set "CODEX_MCP_FAILED=0"
set "CODEX_MULTI_AGENT_RESULT=not-run"
set "CODEX_ORCH_RESULT=not-run"
set "ANTIGRAVITY_MNEMO_RESULT=not-run"
set "ANTIGRAVITY_SYNC_RESULT=not-run"
set "ANTIGRAVITY_MCP_RESULT=not-run"
set "ANTIGRAVITY_ORCH_RESULT=not-run"
set "ANTIGRAVITY_HOOKS_RESULT=not-run"
set "GROK_MNEMO_RESULT=not-run"
set "OPENCODE_MCP_FAILED=0"
set "DEVIN_MNEMO_RESULT=not-run"
set "OPENCLAW_SYNC_RESULT=not-run"
set "HERMES_SYNC_RESULT=not-run"
set "DEFAULT_MCP_SERVERS=playwright"
set "LEGACY_MCP_SERVERS=context7 chrome-devtools sequential-thinking"
set "INCLUDE_SOURCE_ONLY_SKILLS=0"
set "INCLUDE_BROAD_CODING_SKILLS=0"
set "SOURCE_ONLY_SKILL_FLAG="
REM MCP registration is opt-in (--register-mcp). A registered stdio MCP server is started
REM by the CLI at every session start, so one server costs a process per open session.
REM The orchestrator runtime is still built so it can be registered or passed per session later.
set "REGISTER_MCP=0"
set "MCP_NOT_REQUESTED=Not registered - pass --register-mcp to register"

REM ============================================
REM   Prerequisites check
REM ============================================
REM Node.js has no fallback - the entire install path is node scripts
REM (install-select.js, safe-copy.js, install-hooks-config.js), so aborting here is correct.
REM Do not auto-install: even after winget installs it, the current cmd session's PATH is
REM not refreshed, so node still would not be found in this run. Print the command instead.
where node >nul 2>nul || (
    echo [ERROR] Node.js is required but not found.
    echo.
    echo        Install with one of:
    echo          winget install OpenJS.NodeJS.LTS
    echo          choco install nodejs-lts
    echo        Or download: https://nodejs.org/
    echo.
    echo        Then open a NEW terminal and re-run this installer
    echo        ^(PATH is not refreshed in the current one^).
    pause
    exit /b 1
)

where jq >nul 2>nul || (
    echo [PREREQ] jq not found. Installing...
    set "JQ_INSTALLED=0"

    REM Try winget first
    where winget >nul 2>nul && (
        echo        Trying winget...
        winget install jqlang.jq --accept-package-agreements --accept-source-agreements >nul 2>nul
        where jq >nul 2>nul && set "JQ_INSTALLED=1"
    )

    REM Try choco as fallback
    if "!JQ_INSTALLED!"=="0" (
        where choco >nul 2>nul && (
            echo        Trying chocolatey...
            choco install jq -y >nul 2>nul
            where jq >nul 2>nul && set "JQ_INSTALLED=1"
        )
    )

    REM Direct download as last resort
    if "!JQ_INSTALLED!"=="0" (
        echo        Downloading jq from GitHub...
        set "JQ_URL=https://github.com/jqlang/jq/releases/latest/download/jq-windows-amd64.exe"
        set "JQ_DEST=%USERPROFILE%\.local\bin\jq.exe"
        if not exist "%USERPROFILE%\.local\bin" mkdir "%USERPROFILE%\.local\bin"
        powershell -Command "Invoke-WebRequest -Uri '!JQ_URL!' -OutFile '!JQ_DEST!'" >nul 2>nul
        if exist "!JQ_DEST!" (
            set "PATH=%USERPROFILE%\.local\bin;%PATH%"
            set "JQ_INSTALLED=1"
            echo        Downloaded to !JQ_DEST!
            echo        NOTE: Add %USERPROFILE%\.local\bin to your PATH for future sessions.
        )
    )

    REM A missing jq is not fatal. Hooks registered on Windows are PowerShell (.ps1)
    REM and never call jq - jq only parses JSON for the .sh hooks (Git Bash / WSL).
    REM This used to exit /b 1, failing the whole install over an unused dependency
    REM (reproduced offline, or on a new PC without winget/choco).
    if "!JQ_INSTALLED!"=="0" (
        echo   [WARN] jq installation failed - continuing without it.
        echo          Windows hooks run on PowerShell ^(.ps1^) and do not need jq.
        echo          Only the .sh hooks ^(Git Bash / WSL^) require it.
        echo          Install later: winget install jqlang.jq
        set "JQ_MISSING=1"
    ) else (
        echo [PREREQ] jq installed successfully.
    )
)

REM Determine mode (scan all arguments)
set "MODE=copy"
for %%A in (%*) do (
    if /i "%%A"=="--uninstall" set "MODE=uninstall"
    if /i "%%A"=="--include-source-only-skills" set "INCLUDE_SOURCE_ONLY_SKILLS=1"
    if /i "%%A"=="--include-broad-coding-skills" set "INCLUDE_BROAD_CODING_SKILLS=1"
    if /i "%%A"=="--register-mcp" set "REGISTER_MCP=1"
)
if "!INCLUDE_SOURCE_ONLY_SKILLS!"=="1" set "SOURCE_ONLY_SKILL_FLAG=--include-source-only-skills"
if "!INCLUDE_BROAD_CODING_SKILLS!"=="1" set "SOURCE_ONLY_SKILL_FLAG=!SOURCE_ONLY_SKILL_FLAG! --include-broad-coding-skills"

echo.
echo ============================================
if "%MODE%"=="uninstall" (
    echo   Claude Code Customizations Uninstaller
) else (
    echo   Claude Code Customizations Installer
)
echo ============================================
echo.

if "%MODE%" NEQ "uninstall" (
    echo   Global rules and memory notice for integrated CLI targets:
    echo   - Installs rules, hooks, and catalogs in selected CLI homes.
    echo   - A plain install keeps existing MCP registrations. --register-mcp can replace settings for the selected servers.
    echo   - Reinstall replaces managed rule blocks; keep personal rules outside markers.
    echo   - Grok shares Claude rules; its grok-mnemo.md file is replaced in full.
    echo   - OpenCode shares ~/.claude/skills and installs its own Mnemo plugin and rules.
    echo   - Saving hooks write project conversations; MNEMO_DISABLE=1 disables saving hooks only.
    echo   - Codex Mnemo configures notify and sets tui.notifications=false, tui.animations=true, tui.whimsy=false.
    echo   - Review changes, edit or remove rules: docs\global-agent-rules.md
    echo.
    echo   Skill registry migration notice:
    echo   - Unrelated third-party skill names are preserved.
    echo   - Modified same-name conflicts move to ^<CLI_HOME^>\_olympus-preserved\...
    echo   - The default keeps optional skills source-only.
    echo   - Activate source-only skills: install.bat --all --include-source-only-skills
    echo   - Recovery guide: docs\skill-registry-migration.md
    echo.
)

REM ============================================
REM   Update check (non-blocking)
REM   record-repo-root.js stores this checkout path in the Olympus state dir so the
REM   installed SessionStart hook can find scripts\update-check.ps1 (gotcha 127).
REM ============================================
if "%MODE%" NEQ "uninstall" (
    node "%SCRIPT_DIR%scripts\record-repo-root.js"
    for /f "tokens=1,2,3" %%A in ('powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%scripts\update-check.ps1" 2^>nul') do (
        if "%%A"=="UPGRADE_AVAILABLE" (
            echo   ================================================
            echo     New version available: v%%C, installed v%%B
            echo     Run: git pull ^&^& install.bat --all
            echo   ================================================
            echo.
        )
    )
)

REM ============================================
REM   --uninstall mode: Clean up all Olympus-managed runtime assets
REM ============================================
if "%MODE%"=="uninstall" (
    echo [1/14] Removing settings.json hook config...
    if exist "%CLAUDE_DIR%\settings.json" (
        node "%SCRIPT_DIR%install-hooks-config.js" "%CLAUDE_DIR%\hooks" "%CLAUDE_DIR%\settings.json" --uninstall || exit /b 1
        echo       Done!
    ) else (
        echo       [WARN] Claude settings.json not found, skipping
    )

    echo.
    echo [2/14] Removing CLAUDE.md long-term memory rules...
    if exist "%CLAUDE_DIR%\CLAUDE.md" (
        node "%SCRIPT_DIR%install-claude-md.js" "%CLAUDE_DIR%\CLAUDE.md" "%SCRIPT_DIR%skills\mnemo\templates\claude-md-rules.md" --uninstall
        echo       Done!
    ) else (
        echo       [WARN] Claude CLAUDE.md not found, skipping
    )
    del /f /q "%CLAUDE_DIR%\SKILLS-CATALOG.md" >nul 2>nul
    del /f /q "%CLAUDE_DIR%\AGENTS-CATALOG.md" >nul 2>nul
    if exist "%SCRIPT_DIR%scripts\sync-claude-skills.js" (
        node "%SCRIPT_DIR%scripts\sync-claude-skills.js" "%CLAUDE_DIR%" --unlink
        if !errorlevel! neq 0 (
            echo       [ERROR] Claude skill unlink failed: !errorlevel!
            exit /b 1
        )
    ) else (
        echo       [ERROR] sync-claude-skills.js not found
        exit /b 1
    )
    REM No custom agents ship. Move legacy Olympus agent copies to a backup
    REM folder and delete the generated agent catalog and sync manifest.
    node "%SCRIPT_DIR%scripts\prune-stale-assets.js" "%CLAUDE_DIR%" --label uninstall
    if !errorlevel! neq 0 (
        echo       [ERROR] Legacy agent cleanup failed: !errorlevel!
        exit /b 1
    )

    echo.
    echo [3/14] MCP server settings are managed separately.
    echo       Uninstall: node "%SCRIPT_DIR%install-mcp.js" --uninstall ^<name^>
    echo       Done!

    echo.
    echo [4/14] Removing Orchestrator MCP...
    set "SAVE_CLAUDECODE=!CLAUDECODE!"
    set "CLAUDECODE="
    where claude >nul 2>nul
    if !errorlevel! equ 0 (
        REM "call" is required - invoking the npm shim (claude.cmd) without it never returns.
        call claude mcp remove orchestrator -s user >nul 2>nul
        echo       Done!
    ) else (
        echo       [WARN] claude CLI not found, skipping
    )
    set "CLAUDECODE=!SAVE_CLAUDECODE!"

    echo.
    echo [5/14] Removing Codex-Mnemo...
    if exist "%SCRIPT_DIR%skills\codex-mnemo\install.js" (
        node "%SCRIPT_DIR%skills\codex-mnemo\install.js" --uninstall
        if !errorlevel! equ 0 (
            set "CODEX_MNEMO_RESULT=Removed"
            echo       Done!
        ) else (
            set "CODEX_MNEMO_RESULT=Remove failed"
            echo       [WARN] Remove failed exit: !errorlevel!
        )
    ) else (
        set "CODEX_MNEMO_RESULT=Skip: no install.js"
        echo       [WARN] install.js not found, skipping
    )

    echo.
    echo [6/14] Unlinking Codex Skills/Hooks sync...
    if exist "%SCRIPT_DIR%scripts\sync-codex-assets.js" (
        node "%SCRIPT_DIR%scripts\sync-codex-assets.js" --unlink
        if !errorlevel! equ 0 (
            set "CODEX_SYNC_RESULT=Unlinked"
            echo       Done!
        ) else (
            set "CODEX_SYNC_RESULT=Unlink failed"
            echo       [ERROR] Unlink failed exit: !errorlevel!
            exit /b 1
        )
    ) else (
        set "CODEX_SYNC_RESULT=Failed: no sync script"
        echo       [ERROR] sync-codex-assets.js not found
        exit /b 1
    )

    echo.
    echo [7/14] Removing Codex MCP default/legacy set...
    where codex >nul 2>nul
    if !errorlevel! equ 0 (
        if exist "%SCRIPT_DIR%install-mcp-codex.js" (
            node "%SCRIPT_DIR%install-mcp-codex.js" --uninstall !DEFAULT_MCP_SERVERS! !LEGACY_MCP_SERVERS!
            if !errorlevel! equ 0 (
                set "CODEX_MCP_RESULT=Removed"
                echo       Done!
            ) else (
                set "CODEX_MCP_RESULT=Partial remove failure"
                set "CODEX_MCP_FAILED=1"
                echo       [WARN] Partial remove failed exit: !errorlevel!
            )
        ) else (
            set "CODEX_MCP_RESULT=Skip: no install-mcp-codex.js"
            echo       [WARN] install-mcp-codex.js not found, skipping
        )
    ) else (
        set "CODEX_MCP_RESULT=Skip: codex CLI not found"
        echo       [WARN] codex CLI not found, skipping
    )

    echo.
    echo [8/14] Removing Codex Orchestrator MCP...
    where codex >nul 2>nul
    if !errorlevel! equ 0 (
        call codex mcp remove orchestrator >nul 2>nul
        if !errorlevel! equ 0 (
            set "CODEX_ORCH_RESULT=Removed"
            echo       Done!
        ) else (
            set "CODEX_ORCH_RESULT=Remove failed"
            set "CODEX_MCP_FAILED=1"
            echo       [ERROR] Codex Orchestrator removal failed. 1>&2
        )
    ) else (
        set "CODEX_ORCH_RESULT=Skip: codex CLI not found"
        echo       [WARN] codex CLI not found, skipping
    )

    echo.
    echo [9/14] Removing Antigravity-Mnemo...
    if exist "%SCRIPT_DIR%skills\antigravity-mnemo\install.js" (
        node "%SCRIPT_DIR%skills\antigravity-mnemo\install.js" --uninstall
        if !errorlevel! equ 0 (
            set "ANTIGRAVITY_MNEMO_RESULT=Removed"
            echo       Done!
        ) else (
            set "ANTIGRAVITY_MNEMO_RESULT=Remove failed"
            echo       [WARN] Remove failed exit: !errorlevel!
        )
    ) else (
        set "ANTIGRAVITY_MNEMO_RESULT=Skip: no install.js"
        echo       [WARN] install.js not found, skipping
    )

    echo.
    echo Removing Grok-Mnemo... [auto-skip if Grok not installed]
    if exist "%SCRIPT_DIR%skills\grok-mnemo\install.js" (
        node "%SCRIPT_DIR%skills\grok-mnemo\install.js" --uninstall
        if !errorlevel! equ 0 (
            set "GROK_MNEMO_RESULT=Removed"
            echo       Done!
        ) else (
            set "GROK_MNEMO_RESULT=Remove failed"
            echo       [WARN] Remove failed exit: !errorlevel!
        )
    ) else (
        set "GROK_MNEMO_RESULT=Skip: no install.js"
    )

    if exist "%APPDATA%\devin\cli" if exist "%SCRIPT_DIR%skills\devin-mnemo\install.js" (
        node "%SCRIPT_DIR%skills\devin-mnemo\install.js" --uninstall
        if !errorlevel! equ 0 (set "DEVIN_MNEMO_RESULT=Removed") else (set "DEVIN_MNEMO_RESULT=Remove failed")
    )

    echo.
    echo [10/14] Unlinking Antigravity Skills/Hooks sync...
    if exist "%SCRIPT_DIR%scripts\sync-antigravity-assets.js" (
        node "%SCRIPT_DIR%scripts\sync-antigravity-assets.js" --unlink
        if !errorlevel! equ 0 (
            echo       Done!
        ) else (
            echo       [ERROR] Unlink failed
            exit /b 1
        )
    ) else (
        echo       [ERROR] sync-antigravity-assets.js not found
        exit /b 1
    )

    echo.
    echo [11/14] Removing Antigravity core hooks...
    if exist "!ANTIGRAVITY_ROOT!\config\hooks.json" (
        node "%SCRIPT_DIR%install-hooks-config.js" "!ANTIGRAVITY_ROOT!\config\hooks" "!ANTIGRAVITY_ROOT!\config\hooks.json" --uninstall --target antigravity
        echo       Done!
    ) else (
        echo       [WARN] Antigravity hooks.json not found, skipping
    )

    echo.
    echo [12/14] Removing Antigravity MCP/Orchestrator...
    if exist "%SCRIPT_DIR%install-mcp-antigravity.js" (
        node "%SCRIPT_DIR%install-mcp-antigravity.js" --uninstall !DEFAULT_MCP_SERVERS! !LEGACY_MCP_SERVERS! orchestrator
        if errorlevel 1 (
            set "ANTIGRAVITY_MCP_RESULT=Remove failed"
            echo       [ERROR] Antigravity MCP removal failed. 1>&2
        ) else (
            echo       Done!
        )
    ) else (
        echo       [WARN] install-mcp-antigravity.js not found, skipping
    )

    echo.
    echo Removing managed OpenCode plugin, rules and MCP registrations...
    node "%SCRIPT_DIR%install-mcp-opencode.js" --uninstall || exit /b 1
    node "%SCRIPT_DIR%scripts\install-opencode.js" --uninstall || exit /b 1

    echo [13/14] Removing OpenClaw skills-only assets...
    node "%SCRIPT_DIR%scripts\sync-portable-skills.js" openclaw --home "!OPENCLAW_DIR!" --unlink
    if !errorlevel! neq 0 (
        echo       [ERROR] OpenClaw skill unlink failed: !errorlevel!
        exit /b 1
    )

    echo.
    echo [14/14] Removing Hermes Agent skills-only assets...
    node "%SCRIPT_DIR%scripts\sync-portable-skills.js" hermes --home "!HERMES_DIR!" --unlink
    if !errorlevel! neq 0 (
        echo       [ERROR] Hermes skill unlink failed: !errorlevel!
        exit /b 1
    )

    echo.
    echo ============================================
    if "!ANTIGRAVITY_MCP_RESULT!"=="Remove failed" goto :antigravity_mcp_remove_failed
    if "!CODEX_MCP_FAILED!"=="1" (
        echo   Codex MCP removal did not complete. 1>&2
        exit /b 1
    )
    echo   Removed!
    echo ============================================
    echo.
    echo   To reinstall: install.bat
    echo.
    endlocal
    pause
    exit /b 0
)

REM ============================================
REM   Component selection (install-select.js)
REM ============================================
set "LINENUM=0"
set "LLMS="
set "BUNDLES="
for /f "delims=" %%C in ('node "%SCRIPT_DIR%install-select.js" %*') do (
    set /a LINENUM+=1
    if !LINENUM!==1 set "LLMS=%%C"
    if !LINENUM!==2 set "BUNDLES=%%C"
)
if "!LLMS!"=="" (
    echo [CANCEL] Installation cancelled.
    pause
    exit /b 0
)

REM Parse LLM flags
set "HAS_CLAUDE=0"
set "HAS_CODEX=0"
set "HAS_ANTIGRAVITY=0"
set "HAS_GROK=0"
set "HAS_OPENCODE=0"
set "HAS_OPENCLAW=0"
set "HAS_HERMES=0"
echo ,!LLMS!, | findstr /i ",claude," >nul && set "HAS_CLAUDE=1"
echo ,!LLMS!, | findstr /i ",codex," >nul && set "HAS_CODEX=1"
echo ,!LLMS!, | findstr /i ",antigravity," >nul && set "HAS_ANTIGRAVITY=1"
echo ,!LLMS!, | findstr /i ",grok," >nul && set "HAS_GROK=1"
echo ,!LLMS!, | findstr /i ",opencode," >nul && set "HAS_OPENCODE=1"
echo ,!LLMS!, | findstr /i ",openclaw," >nul && set "HAS_OPENCLAW=1"
echo ,!LLMS!, | findstr /i ",hermes," >nul && set "HAS_HERMES=1"

REM Keep legacy auto-detection except for explicit OpenCode subsets.
if "!HAS_OPENCODE!"=="0" if exist "%USERPROFILE%\.grok" set "HAS_GROK=1"
set "AUTO_DEVIN=0"
if "!HAS_OPENCODE!"=="0" set "AUTO_DEVIN=1"
if "!HAS_CLAUDE!!HAS_CODEX!!HAS_ANTIGRAVITY!!HAS_GROK!"=="1111" set "AUTO_DEVIN=1"

REM Parse bundle flags
set "HAS_ALL_BUNDLES=0"
set "HAS_ZEPHERMINE=0"
set "HAS_AGENT_TEAM=0"
set "HAS_MNEMO=0"
set "HAS_ORCHESTRATOR=0"
set "HAS_MCP=0"
echo ,!BUNDLES!, | findstr /i ",zephermine," >nul && set "HAS_ZEPHERMINE=1"
echo ,!BUNDLES!, | findstr /i ",agent-team," >nul && set "HAS_AGENT_TEAM=1"
echo ,!BUNDLES!, | findstr /i ",mnemo," >nul && set "HAS_MNEMO=1"
echo ,!BUNDLES!, | findstr /i ",orchestrator," >nul && set "HAS_ORCHESTRATOR=1"
echo ,!BUNDLES!, | findstr /i ",mcp," >nul && set "HAS_MCP=1"
REM All 5 bundles selected = all
if "!HAS_ZEPHERMINE!!HAS_AGENT_TEAM!!HAS_MNEMO!!HAS_ORCHESTRATOR!!HAS_MCP!"=="11111" set "HAS_ALL_BUNDLES=1"

echo   LLM: !LLMS!
echo   Bundles: !BUNDLES!
echo.

REM Back up rules and Codex notification configuration before managed changes.
set "INSTALL_SNAPSHOT="
for /f "delims=" %%B in ('node "%SCRIPT_DIR%scripts\install-state.js" begin "!LLMS!"') do set "INSTALL_SNAPSHOT=%%B"
if not defined INSTALL_SNAPSHOT (
    echo [ERROR] Installation backup failed; no managed changes started.
    exit /b 1
)
echo   Installation snapshot: !INSTALL_SNAPSHOT!

REM Create %CLAUDE_DIR% when it is missing instead of bailing out.
REM This used to exit /b 1, which meant a PC that had not installed Claude Code
REM (or never launched it, so ~/.claude did not exist yet) also skipped the
REM Codex/Antigravity assets entirely. Auto mode selects every LLM, so that turned
REM into nothing being installed at all on a fresh machine.
REM
REM skills/agents/hooks/CLAUDE.md/settings.json are plain file copies and stay valid
REM without the claude CLI. Grok Build reads this directory directly via compat.claude,
REM so the assets are used even with no Claude Code present, and a later Claude Code
REM install picks them up without reinstalling.
REM Only MCP registration truly needs the claude CLI, so that step is gated separately
REM (see HAS_CLAUDE_CLI below - same shape as the "where codex" guard used for Codex).
if "!HAS_CLAUDE!"=="1" (
    if not exist "%CLAUDE_DIR%" (
        echo   [INFO] %CLAUDE_DIR% not found - creating it.
        echo          Assets install there; Claude Code uses them on its first run.
        mkdir "%CLAUDE_DIR%" 2>nul
        set "CREATED_CLAUDE_DIR=1"
    )
)

REM ============================================
REM   Default mode: copy (bundle-based filtering)
REM ============================================

if "!HAS_CLAUDE!"=="0" if "!HAS_OPENCODE!"=="1" goto :sync_shared_skills
if "!HAS_CLAUDE!"=="0" goto :skip_claude_assets

REM Clean up broken symlinks/junctions from previous install-link.bat
node "%SCRIPT_DIR%scripts\safe-copy.js" cleanup "%CLAUDE_DIR%"

REM Move deprecated Olympus agents/skills out of active Claude paths, with backup.
if exist "%SCRIPT_DIR%scripts\prune-stale-assets.js" (
    node "%SCRIPT_DIR%scripts\prune-stale-assets.js" "%CLAUDE_DIR%" --label claude
    if !errorlevel! neq 0 (
        echo       [ERROR] Stale asset quarantine failed: !errorlevel!
        exit /b 1
    )
)

REM OpenCode reads the same skill tree without Claude settings or hooks.
:sync_shared_skills
echo [1/7] Installing Skills... (global) [core]
if exist "%SCRIPT_DIR%scripts\sync-claude-skills.js" (
    node "%SCRIPT_DIR%scripts\sync-claude-skills.js" "%CLAUDE_DIR%" !SOURCE_ONLY_SKILL_FLAG!
    if !errorlevel! equ 0 (
        echo       Done!
    ) else (
        echo       [ERROR] Skill sync failed: !errorlevel!
        exit /b 1
    )
) else (
    echo       [ERROR] sync-claude-skills.js not found
    exit /b 1
)

if "!HAS_CLAUDE!"=="0" goto :after_claude_assets

REM Custom agents: none ship. prune-stale-assets above moved any legacy
REM Olympus agent copies to a backup folder.
echo.
echo [2/7] Agents: none ship (legacy copies moved to backup) [core]

REM Install Hooks (global, always installed for mnemo)
echo.
echo [3/7] Installing Hooks... (global) [mnemo required]
set "NEED_HOOKS=1"
if "!NEED_HOOKS!"=="1" (
    node "%SCRIPT_DIR%scripts\safe-copy.js" mkdir "%CLAUDE_DIR%\hooks"
    if exist "%SCRIPT_DIR%hooks" (
        for %%F in ("%SCRIPT_DIR%hooks\*.ps1") do (
            echo %%~nxF | findstr /i "debug" >nul && (
                echo       - %%~nxF [skip: debug]
            ) || (
                echo       - %%~nxF
                node "%SCRIPT_DIR%scripts\safe-copy.js" file "%%F" "%CLAUDE_DIR%\hooks\%%~nxF"
            )
        )
        for %%F in ("%SCRIPT_DIR%hooks\*.sh") do (
            echo %%~nxF | findstr /i "debug" >nul && (
                echo       - %%~nxF [skip: debug]
            ) || (
                echo       - %%~nxF
                node "%SCRIPT_DIR%scripts\safe-copy.js" file "%%F" "%CLAUDE_DIR%\hooks\%%~nxF"
            )
        )
        for %%F in ("%SCRIPT_DIR%hooks\*.js") do if /i not "%%~nxF"=="opencode-mnemo.js" (
            echo       - %%~nxF
            node "%SCRIPT_DIR%scripts\safe-copy.js" file "%%F" "%CLAUDE_DIR%\hooks\%%~nxF"
        )
    )
    echo       Done!
) else (
    echo       [skipped] hook bundle not selected
)
goto :after_claude_assets

:skip_claude_assets
echo [1/7] Skipping Claude global skills install... (Claude not selected)
echo.
echo [2/7] Agents: none ship (Claude not selected)
echo.
echo [3/7] Skipping Claude global hooks install... (Claude not selected)

:after_claude_assets

REM Temporarily unset CLAUDECODE env var (prevent nested claude CLI session)
set "SAVE_CLAUDECODE=!CLAUDECODE!"
set "CLAUDECODE="

REM ============================================
REM   Phase 1: Claude (settings.json + CLAUDE.md + MCP + Orchestrator)
REM ============================================
if "!HAS_CLAUDE!"=="0" if "!HAS_OPENCODE!"=="1" goto :shared_runtime
if "!HAS_CLAUDE!"=="0" goto :phase_codex

REM MCP registration needs the claude CLI ("claude mcp add"). Decide by PATH, not by
REM directory presence - assets may be installed while Claude Code itself is absent.
where claude >nul 2>nul && set "HAS_CLAUDE_CLI=1"

REM Hook config for settings.json (component-based filtering)
echo.
echo [4/7] Configuring settings.json hooks... (Claude)
node "%SCRIPT_DIR%install-hooks-config.js" "%CLAUDE_DIR%/hooks" "%CLAUDE_DIR%\settings.json" --windows --components !BUNDLES! --llms !LLMS! || exit /b 1

REM Install CLAUDE.md long-term memory rules (mnemo: required)
echo.
echo [5/7] Installing CLAUDE.md memory rules... - Claude [required]
node "%SCRIPT_DIR%install-claude-md.js" "%CLAUDE_DIR%\CLAUDE.md" "%SCRIPT_DIR%skills\mnemo\templates\claude-md-rules.md"

REM Register the default MCP servers (opt-in: --register-mcp)
echo.
echo [6/7] MCP servers... - Claude default stable set [opt-in: --register-mcp]
if "!REGISTER_MCP!"=="0" (
    set "CLAUDE_MCP_RESULT=!MCP_NOT_REQUESTED!"
    echo       !CLAUDE_MCP_RESULT!
    echo       Register one later: node "%SCRIPT_DIR%install-mcp.js" !DEFAULT_MCP_SERVERS!
) else if "!HAS_CLAUDE_CLI!"=="1" (
    echo.
    echo       Available MCP servers:
    node "%SCRIPT_DIR%install-mcp.js" --list
    echo.
    echo       Starting default MCP auto-install: !DEFAULT_MCP_SERVERS!
    echo.
    node "%SCRIPT_DIR%install-mcp.js" !DEFAULT_MCP_SERVERS!
    if errorlevel 1 (
        set "CLAUDE_MCP_RESULT=Install failed"
        set "CLAUDE_MCP_FAILED=1"
    ) else (
        set "CLAUDE_MCP_RESULT=Installed"
    )
    echo       Playwright: !CLAUDE_MCP_RESULT!
) else (
    set "CLAUDE_MCP_RESULT=Skip: claude CLI not found"
    echo       !CLAUDE_MCP_RESULT!
)

REM Build once for Claude and OpenCode. Each CLI registers independently.
:shared_runtime
echo.
echo [7/7] Preparing shared Orchestrator MCP runtime... [build required, registration opt-in]
if "!HAS_CLAUDE!!HAS_OPENCODE!" neq "00" (
    REM The source-only module library sits outside discovery, but the MCP runtime uses it directly.
    set "ORCH_DIR=%CLAUDE_DIR%\.olympus\runtime-modules\orchestrator\mcp-server"
    set "ORCH_DIST=!ORCH_DIR!\dist\index.js"
    set "ORCH_SDK=!ORCH_DIR!\node_modules\@modelcontextprotocol\sdk\package.json"
    set "ORCH_SQLITE=!ORCH_DIR!\node_modules\better-sqlite3\package.json"
    set "NEED_ORCH_BUILD=0"
    if not exist "!ORCH_DIST!" set "NEED_ORCH_BUILD=1"
    if not exist "!ORCH_SDK!" set "NEED_ORCH_BUILD=1"
    if not exist "!ORCH_SQLITE!" set "NEED_ORCH_BUILD=1"
    if "!NEED_ORCH_BUILD!"=="1" (
        echo       Installing MCP server dependencies...
        cd /d "!ORCH_DIR!" && call npm install >nul 2>nul && call npm run build >nul 2>nul
        cd /d "%SCRIPT_DIR%"
    )
    set "ORCH_READY=1"
    if not exist "!ORCH_DIST!" set "ORCH_READY=0"
    if not exist "!ORCH_SDK!" set "ORCH_READY=0"
    if not exist "!ORCH_SQLITE!" set "ORCH_READY=0"
    if "!HAS_CLAUDE!"=="0" goto :phase_opencode
    if "!ORCH_READY!"=="1" (
        REM Build regardless of CLI presence - installing Claude Code later and re-running
        REM then only needs the registration step. Registration itself requires the claude CLI.
        if "!REGISTER_MCP!"=="0" (
            REM Leave any existing registration alone: remove + add would also drop the
            REM user's own changes to that entry.
            set "CLAUDE_ORCH_RESULT=Built. !MCP_NOT_REQUESTED!"
        ) else if "!HAS_CLAUDE_CLI!"=="1" (
            REM "call" is required - if claude on PATH is the npm shim (claude.cmd),
            REM calling it without call never returns and install.bat ends here
            REM (the Codex/Antigravity phases would never run).
            call claude mcp remove orchestrator -s user >nul 2>nul
            call claude mcp add orchestrator --scope user -- node "!ORCH_DIST:\=/!" >nul 2>nul
            if errorlevel 1 (
                set "CLAUDE_ORCH_RESULT=Register failed"
                set "CLAUDE_MCP_FAILED=1"
            ) else (
                set "CLAUDE_ORCH_RESULT=Registered"
            )
        ) else (
            set "CLAUDE_ORCH_RESULT=Skip: claude CLI not found"
        )
    ) else (
        set "CLAUDE_ORCH_RESULT=Skip: dependencies/build failed"
        if "!REGISTER_MCP!"=="1" if "!HAS_CLAUDE_CLI!"=="1" set "CLAUDE_MCP_FAILED=1"
        echo       [WARN] Run manually: cd /d "!ORCH_DIR!" ^&^& npm install ^&^& npm run build
    )
    echo       !CLAUDE_ORCH_RESULT!
)

REM Mnemo healthcheck + auto-repair on failure (Claude)
echo.
echo   [Mnemo check] Verifying Claude long-term memory system...
node "%SCRIPT_DIR%skills\mnemo\install.js" --check >nul 2>nul
if !errorlevel! neq 0 (
    echo       [repair] Issue found - retrying Mnemo install...
    node "%SCRIPT_DIR%skills\mnemo\install.js"
    node "%SCRIPT_DIR%skills\mnemo\install.js" --check >nul 2>nul
    if !errorlevel! neq 0 (
        echo       [WARN] Mnemo repair failed! Manual check required:
        echo              node "%SCRIPT_DIR%skills\mnemo\install.js" --check
    ) else (
        echo       [repair done] Mnemo verified OK
    )
) else (
    echo       Mnemo OK
)

:phase_opencode
if "!HAS_OPENCODE!"=="1" (
    echo.
    echo   --- OpenCode ---
    node "%SCRIPT_DIR%scripts\install-opencode.js" || exit /b 1
    set "OPENCODE_MCP_RESULT=!MCP_NOT_REQUESTED!"
    if "!REGISTER_MCP!"=="1" (
        if "!ORCH_READY!"=="1" (
            node "%SCRIPT_DIR%install-mcp-opencode.js" --register
            if !errorlevel! equ 0 (set "OPENCODE_MCP_RESULT=Registered") else (set "OPENCODE_MCP_FAILED=1")
        ) else (
            set "OPENCODE_MCP_FAILED=1"
        )
    ) else if "!ORCH_READY!"=="0" (
        echo       [WARN] OpenCode Orchestrator build failed
    )
)

REM ============================================
REM   Phase 2: Codex
REM ============================================
:phase_codex
if "!HAS_CODEX!"=="0" goto :phase_antigravity
echo.
echo   --- Codex CLI ---

REM Codex-Mnemo (required + retry on failure)
echo.
echo   Installing Codex-Mnemo... [required]
if exist "%SCRIPT_DIR%skills\codex-mnemo\install.js" (
    node "%SCRIPT_DIR%skills\codex-mnemo\install.js"
    if !errorlevel! neq 0 (
        echo       [retry] First attempt failed, reinstalling...
        node "%SCRIPT_DIR%skills\codex-mnemo\install.js"
        if !errorlevel! equ 0 (
            set "CODEX_MNEMO_RESULT=Installed after retry"
        ) else (
            set "CODEX_MNEMO_RESULT=Install failed (including retry)"
        )
    ) else (
        set "CODEX_MNEMO_RESULT=Installed"
    )
) else (
    set "CODEX_MNEMO_RESULT=Skip: no install.js"
)
echo       !CODEX_MNEMO_RESULT!

REM Sync Codex Skills/Hooks (always runs, required for zephermine)
echo.
echo   Syncing Codex Skills/Hooks...
if exist "%SCRIPT_DIR%scripts\sync-codex-assets.js" (
    node "%SCRIPT_DIR%scripts\sync-codex-assets.js" !SOURCE_ONLY_SKILL_FLAG!
    if !errorlevel! equ 0 (
        set "CODEX_SYNC_RESULT=Sync complete"
    ) else (
        set "CODEX_SYNC_RESULT=Sync failed"
        echo       [ERROR] Required policy sync failed: !errorlevel!
        exit /b 1
    )
) else (
    set "CODEX_SYNC_RESULT=Failed: no sync script"
    echo       [ERROR] sync-codex-assets.js not found
    exit /b 1
)
echo       !CODEX_SYNC_RESULT!

REM Codex MCP (opt-in: --register-mcp)
echo.
echo   Codex MCP... [opt-in: --register-mcp]
if 1==1 (
    where codex >nul 2>nul
    if !errorlevel! equ 0 (
        if "!REGISTER_MCP!"=="0" (
            set "CODEX_MCP_RESULT=!MCP_NOT_REQUESTED!"
        ) else if exist "%SCRIPT_DIR%install-mcp-codex.js" (
            node "%SCRIPT_DIR%install-mcp-codex.js" !DEFAULT_MCP_SERVERS!
            if !errorlevel! equ 0 (
                set "CODEX_MCP_RESULT=Installed"
            ) else (
                set "CODEX_MCP_RESULT=Install failed"
                set "CODEX_MCP_FAILED=1"
            )
        ) else (
            set "CODEX_MCP_RESULT=Skip: no install-mcp-codex.js"
            set "CODEX_MCP_FAILED=1"
        )
        REM Preserve the user's feature configuration instead of mutating it.
        set "CODEX_MULTI_AGENT_RESULT=CLI-managed (settings unchanged)"
    ) else (
        set "CODEX_MCP_RESULT=Skip: codex CLI not found"
        set "CODEX_MULTI_AGENT_RESULT=Skip: codex CLI not found"
    )
    echo       MCP: !CODEX_MCP_RESULT!, Codex subagents: !CODEX_MULTI_AGENT_RESULT!
)

REM Codex Orchestrator MCP runtime (build required, registration opt-in)
echo.
echo   Preparing Codex Orchestrator MCP runtime... [build required, registration opt-in]
if 1==1 (
    set "CODEX_ORCH_DIR=!CODEX_DIR!\.olympus\runtime-modules\orchestrator\mcp-server"
    set "CODEX_ORCH_DIST=!CODEX_ORCH_DIR!\dist\index.js"
    set "CODEX_ORCH_SDK=!CODEX_ORCH_DIR!\node_modules\@modelcontextprotocol\sdk\package.json"
    set "CODEX_ORCH_SQLITE=!CODEX_ORCH_DIR!\node_modules\better-sqlite3\package.json"
    set "NEED_CODEX_ORCH_BUILD=0"
    if not exist "!CODEX_ORCH_DIST!" set "NEED_CODEX_ORCH_BUILD=1"
    if not exist "!CODEX_ORCH_SDK!" set "NEED_CODEX_ORCH_BUILD=1"
    if not exist "!CODEX_ORCH_SQLITE!" set "NEED_CODEX_ORCH_BUILD=1"
    if "!NEED_CODEX_ORCH_BUILD!"=="1" (
        echo       Installing MCP server dependencies...
        cd /d "!CODEX_ORCH_DIR!" && call npm install >nul 2>nul && call npm run build >nul 2>nul
        cd /d "%SCRIPT_DIR%"
    )
    set "CODEX_ORCH_READY=1"
    if not exist "!CODEX_ORCH_DIST!" set "CODEX_ORCH_READY=0"
    if not exist "!CODEX_ORCH_SDK!" set "CODEX_ORCH_READY=0"
    if not exist "!CODEX_ORCH_SQLITE!" set "CODEX_ORCH_READY=0"
    where codex >nul 2>nul
    if !errorlevel! neq 0 (
        set "CODEX_ORCH_RESULT=Skip: codex CLI not found"
    ) else if "!CODEX_ORCH_READY!"=="0" (
        set "CODEX_ORCH_RESULT=Skip: dependencies/build failed"
        if "!REGISTER_MCP!"=="1" set "CODEX_MCP_FAILED=1"
        echo       [WARN] Run manually: cd /d "!CODEX_ORCH_DIR!" ^&^& npm install ^&^& npm run build
    ) else if "!REGISTER_MCP!"=="0" (
        REM Leave the user's existing entry alone unless registration was requested.
        set "CODEX_ORCH_RESULT=Built. !MCP_NOT_REQUESTED!"
    ) else (
        set "CODEX_ORCH_DIST_NORM=!CODEX_ORCH_DIST:\=/!"
        call codex mcp add --env ORCHESTRATOR_WORKER_ID=pm orchestrator -- node "!CODEX_ORCH_DIST_NORM!" >nul 2>nul
        if !errorlevel! equ 0 (
            set "CODEX_ORCH_RESULT=Registered"
        ) else (
            set "CODEX_ORCH_RESULT=Register failed"
            set "CODEX_MCP_FAILED=1"
        )
    )
    echo       !CODEX_ORCH_RESULT!
)

REM ============================================
REM   Phase 3: Google Antigravity
REM ============================================
:phase_antigravity
if "!HAS_ANTIGRAVITY!"=="0" goto :phase_grok
echo.
echo   --- Google Antigravity CLI ---

where agy >nul 2>nul
if !errorlevel! neq 0 echo       [WARN] agy CLI not found; assets will be installed for a later CLI setup.

echo.
echo   Installing Antigravity-Mnemo... [required]
if exist "%SCRIPT_DIR%skills\antigravity-mnemo\install.js" (
    node "%SCRIPT_DIR%skills\antigravity-mnemo\install.js"
    if !errorlevel! neq 0 (
        echo       [retry] First attempt failed, reinstalling...
        node "%SCRIPT_DIR%skills\antigravity-mnemo\install.js"
        if !errorlevel! equ 0 (
            set "ANTIGRAVITY_MNEMO_RESULT=Installed after retry"
        ) else (
            set "ANTIGRAVITY_MNEMO_RESULT=Install failed (including retry)"
        )
    ) else (
        set "ANTIGRAVITY_MNEMO_RESULT=Installed"
    )
) else (
    set "ANTIGRAVITY_MNEMO_RESULT=Skip: no install.js"
)
echo       !ANTIGRAVITY_MNEMO_RESULT!

echo.
echo   Syncing Antigravity Skills/Hooks...
if exist "%SCRIPT_DIR%scripts\sync-antigravity-assets.js" (
    node "%SCRIPT_DIR%scripts\sync-antigravity-assets.js" !SOURCE_ONLY_SKILL_FLAG!
    if !errorlevel! equ 0 (
        set "ANTIGRAVITY_SYNC_RESULT=Sync complete"
    ) else (
        set "ANTIGRAVITY_SYNC_RESULT=Sync failed"
        echo       [ERROR] Required policy sync failed: !errorlevel!
        exit /b 1
    )
) else (
    set "ANTIGRAVITY_SYNC_RESULT=Failed: no sync script"
    echo       [ERROR] sync-antigravity-assets.js not found
    exit /b 1
)
echo       !ANTIGRAVITY_SYNC_RESULT!

echo.
echo   Configuring Antigravity hooks.json...
node "%SCRIPT_DIR%install-hooks-config.js" "!ANTIGRAVITY_ROOT!/config/hooks" "!ANTIGRAVITY_ROOT!\config\hooks.json" --windows --components !BUNDLES! --llms !LLMS! --target antigravity
if !errorlevel! equ 0 (
    set "ANTIGRAVITY_HOOKS_RESULT=Configured"
) else (
    set "ANTIGRAVITY_HOOKS_RESULT=Configuration failed"
    exit /b 1
)

echo.
echo   Antigravity MCP servers... [opt-in: --register-mcp]
if "!REGISTER_MCP!"=="0" (
    set "ANTIGRAVITY_MCP_RESULT=!MCP_NOT_REQUESTED!"
) else if exist "%SCRIPT_DIR%install-mcp-antigravity.js" (
    node "%SCRIPT_DIR%install-mcp-antigravity.js" !DEFAULT_MCP_SERVERS!
    if !errorlevel! equ 0 (
        set "ANTIGRAVITY_MCP_RESULT=Installed"
    ) else (
        set "ANTIGRAVITY_MCP_RESULT=Install failed"
    )
) else (
    set "ANTIGRAVITY_MCP_RESULT=Skip: no installer"
)

echo.
echo   Preparing Antigravity Orchestrator MCP runtime... [build required, registration opt-in]
set "ANTIGRAVITY_ORCH_DIR=!ANTIGRAVITY_ROOT!\antigravity-cli\.olympus\runtime-modules\orchestrator\mcp-server"
set "ANTIGRAVITY_ORCH_DIST=!ANTIGRAVITY_ORCH_DIR!\dist\index.js"
set "ANTIGRAVITY_ORCH_SDK=!ANTIGRAVITY_ORCH_DIR!\node_modules\@modelcontextprotocol\sdk\package.json"
set "ANTIGRAVITY_ORCH_SQLITE=!ANTIGRAVITY_ORCH_DIR!\node_modules\better-sqlite3\package.json"
set "NEED_ANTIGRAVITY_ORCH_BUILD=0"
if not exist "!ANTIGRAVITY_ORCH_DIST!" set "NEED_ANTIGRAVITY_ORCH_BUILD=1"
if not exist "!ANTIGRAVITY_ORCH_SDK!" set "NEED_ANTIGRAVITY_ORCH_BUILD=1"
if not exist "!ANTIGRAVITY_ORCH_SQLITE!" set "NEED_ANTIGRAVITY_ORCH_BUILD=1"
if "!NEED_ANTIGRAVITY_ORCH_BUILD!"=="1" (
    echo       Installing MCP server dependencies...
    cd /d "!ANTIGRAVITY_ORCH_DIR!" && call npm install >nul 2>nul && call npm run build >nul 2>nul
    cd /d "%SCRIPT_DIR%"
)
set "ANTIGRAVITY_ORCH_READY=1"
if not exist "!ANTIGRAVITY_ORCH_DIST!" set "ANTIGRAVITY_ORCH_READY=0"
if not exist "!ANTIGRAVITY_ORCH_SDK!" set "ANTIGRAVITY_ORCH_READY=0"
if not exist "!ANTIGRAVITY_ORCH_SQLITE!" set "ANTIGRAVITY_ORCH_READY=0"
if "!ANTIGRAVITY_ORCH_READY!"=="0" (
    set "ANTIGRAVITY_ORCH_RESULT=Skip: dependencies/build failed"
    echo       [WARN] Run manually: cd /d "!ANTIGRAVITY_ORCH_DIR!" ^&^& npm install ^&^& npm run build
) else if "!REGISTER_MCP!"=="0" (
    set "ANTIGRAVITY_ORCH_RESULT=Built. !MCP_NOT_REQUESTED!"
) else (
    node "%SCRIPT_DIR%install-mcp-antigravity.js" --orchestrator "!ANTIGRAVITY_ORCH_DIST!"
    if !errorlevel! equ 0 (
        set "ANTIGRAVITY_ORCH_RESULT=Registered"
    ) else (
        set "ANTIGRAVITY_ORCH_RESULT=Register failed"
    )
)
echo       !ANTIGRAVITY_ORCH_RESULT!

REM ============================================
REM   Grok Build
REM ============================================
:phase_grok
if "!HAS_GROK!"=="0" goto :phase_devin
REM Grok reads skills/agents/MCP/rules from ~/.claude/ via [compat.claude].
REM When Claude was not selected, prepare the minimal shared compatibility home
REM here; Grok's conversation hook still uses its own grok-mnemo adapter.
echo.
echo   --- Grok Build ---
echo.
echo   Installing Grok-Mnemo... [optional: auto-skip if Grok not installed]
if exist "%SCRIPT_DIR%skills\grok-mnemo\install.js" (
    if exist "%USERPROFILE%\.grok" (
        if "!HAS_CLAUDE!"=="0" (
            if exist "%SCRIPT_DIR%scripts\prune-stale-assets.js" (
                node "%SCRIPT_DIR%scripts\prune-stale-assets.js" "%CLAUDE_DIR%" --label grok-compat
                if !errorlevel! neq 0 (
                    echo       [ERROR] Grok compatibility stale asset quarantine failed: !errorlevel!
                    exit /b 1
                )
            )
            if "!HAS_OPENCODE!"=="0" (
                node "%SCRIPT_DIR%scripts\sync-claude-skills.js" "%CLAUDE_DIR%" !SOURCE_ONLY_SKILL_FLAG!
                if !errorlevel! neq 0 (
                    echo       [ERROR] Grok compatibility skill sync failed: !errorlevel!
                    exit /b 1
                )
            )
            if exist "%SCRIPT_DIR%install-claude-md.js" node "%SCRIPT_DIR%install-claude-md.js" "%CLAUDE_DIR%\CLAUDE.md" "%SCRIPT_DIR%skills\mnemo\templates\claude-md-rules.md"
        )
        node "%SCRIPT_DIR%skills\grok-mnemo\install.js"
        if !errorlevel! equ 0 (
            set "GROK_MNEMO_RESULT=Installed"
        ) else (
            set "GROK_MNEMO_RESULT=Install failed"
        )
    ) else (
        set "GROK_MNEMO_RESULT=Skip: Grok CLI not found"
    )
) else (
    set "GROK_MNEMO_RESULT=Skip: no install.js"
)
echo       !GROK_MNEMO_RESULT!

REM ============================================
REM   Devin CLI Mnemo (when Devin is installed)
REM ============================================
:phase_devin
if "!AUTO_DEVIN!"=="0" goto :phase_openclaw
if exist "%APPDATA%\devin\cli" if exist "%SCRIPT_DIR%skills\devin-mnemo\install.js" (
    echo.
    echo   Installing Devin-Mnemo...
    node "%SCRIPT_DIR%skills\devin-mnemo\install.js"
    if !errorlevel! equ 0 (set "DEVIN_MNEMO_RESULT=Installed") else (set "DEVIN_MNEMO_RESULT=Install failed")
    echo       !DEVIN_MNEMO_RESULT!
)

REM ============================================
REM   OpenClaw skills-only host
REM ============================================
:phase_openclaw
if "!HAS_OPENCLAW!"=="0" goto :phase_hermes
echo.
echo   --- OpenClaw ^(skills only^) ---
node "%SCRIPT_DIR%scripts\sync-portable-skills.js" openclaw --home "!OPENCLAW_DIR!" !SOURCE_ONLY_SKILL_FLAG!
if !errorlevel! equ 0 (
    set "OPENCLAW_SYNC_RESULT=Skills synced"
) else (
    set "OPENCLAW_SYNC_RESULT=Sync failed"
    echo       [ERROR] OpenClaw skill sync failed: !errorlevel!
    exit /b 1
)

REM ============================================
REM   Hermes Agent skills-only host
REM ============================================
:phase_hermes
if "!HAS_HERMES!"=="0" goto :install_done
echo.
echo   --- Hermes Agent ^(skills only^) ---
node "%SCRIPT_DIR%scripts\sync-portable-skills.js" hermes --home "!HERMES_DIR!" !SOURCE_ONLY_SKILL_FLAG!
if !errorlevel! equ 0 (
    set "HERMES_SYNC_RESULT=Skills synced"
) else (
    set "HERMES_SYNC_RESULT=Sync failed"
    echo       [ERROR] Hermes skill sync failed: !errorlevel!
    exit /b 1
)

:install_done
node "%SCRIPT_DIR%scripts\install-state.js" finish "!INSTALL_SNAPSHOT!"
if errorlevel 1 exit /b 1
node "%SCRIPT_DIR%scripts\verify-install.js" "!INSTALL_SNAPSHOT!"
if errorlevel 1 (
    echo [ERROR] Installation verification failed. Inspect the snapshot verification.json.
    exit /b 1
)
REM Restore CLAUDECODE env var
set "CLAUDECODE=!SAVE_CLAUDECODE!"

if "!CLAUDE_MCP_FAILED!"=="1" (
    echo [ERROR] Requested Claude MCP registration did not complete. Playwright: !CLAUDE_MCP_RESULT!, Orchestrator: !CLAUDE_ORCH_RESULT! 1>&2
    exit /b 1
)
if "!CODEX_MCP_FAILED!"=="1" (
    echo [ERROR] Requested Codex MCP registration did not complete. MCP: !CODEX_MCP_RESULT!, Orchestrator: !CODEX_ORCH_RESULT! 1>&2
    exit /b 1
)
if "!OPENCODE_MCP_FAILED!"=="1" (
    echo [ERROR] Requested OpenCode MCP registration did not complete. 1>&2
    exit /b 1
)

echo.
echo ============================================
echo   Installation complete!
echo ============================================
echo.
echo   LLM: !LLMS!
echo   Bundles: !BUNDLES!
echo.
if "!HAS_CLAUDE!"=="1" (
    echo   [Claude]
    echo   - Skills: %CLAUDE_DIR%\skills\
    echo   - Catalog: %CLAUDE_DIR%\SKILLS-CATALOG.md
    echo   - CLAUDE.md memory rules registered
    echo   - MCP: !CLAUDE_MCP_RESULT!
    echo   - Orchestrator: !CLAUDE_ORCH_RESULT!
)
if "!HAS_CODEX!"=="1" (
    echo   [Codex]
    echo   - Mnemo: !CODEX_MNEMO_RESULT!
    echo   - Skills/Hooks: !CODEX_SYNC_RESULT!
    echo   - MCP: !CODEX_MCP_RESULT!
    echo   - Codex subagents: !CODEX_MULTI_AGENT_RESULT!
    echo   - Orchestrator: !CODEX_ORCH_RESULT!
)
if "!HAS_ANTIGRAVITY!"=="1" (
    echo   [Antigravity]
    echo   - Mnemo: !ANTIGRAVITY_MNEMO_RESULT!
    echo   - Skills/Hooks: !ANTIGRAVITY_SYNC_RESULT!
    echo   - Hooks: !ANTIGRAVITY_HOOKS_RESULT!
    echo   - MCP: !ANTIGRAVITY_MCP_RESULT!
    echo   - Orchestrator: !ANTIGRAVITY_ORCH_RESULT!
)
if "!HAS_GROK!"=="1" if exist "%USERPROFILE%\.grok" (
    echo   [Grok]
    echo   - Mnemo: !GROK_MNEMO_RESULT!
    echo   - Skills/MCP: reads ~/.claude/ directly via compat.claude - no sync needed
)
if "!HAS_OPENCODE!"=="1" (
    echo   [OpenCode]
    echo   - Skills: %CLAUDE_DIR%\skills\
    echo   - Catalog: %CLAUDE_DIR%\SKILLS-CATALOG.md
    echo   - Mnemo: OpenCode plugin installed
    echo   - MCP: !OPENCODE_MCP_RESULT!
)
if not "!DEVIN_MNEMO_RESULT!"=="not-run" (
    echo   [Devin]
    echo   - Mnemo: !DEVIN_MNEMO_RESULT!
)
if "!HAS_OPENCLAW!"=="1" (
    echo   [OpenClaw - skills only]
    echo   - Skills: !OPENCLAW_DIR!\skills\
    echo   - Catalog: !OPENCLAW_DIR!\SKILLS-CATALOG.md
    echo   - Plugins/Hooks/Mnemo/MCP: not installed
    echo   - Result: !OPENCLAW_SYNC_RESULT!
)
if "!HAS_HERMES!"=="1" (
    echo   [Hermes Agent - skills only]
    echo   - Skills: !HERMES_DIR!\skills\
    echo   - Catalog: !HERMES_DIR!\SKILLS-CATALOG.md
    echo   - Plugins/Hooks/Mnemo/MCP: not installed
    echo   - Result: !HERMES_SYNC_RESULT!
)
if "!CREATED_CLAUDE_DIR!"=="1" (
    echo.
    echo   [NOTE] %CLAUDE_DIR% did not exist and was created by this installer.
    echo          Assets are in place; Claude Code picks them up on its first run.
)
if "!REGISTER_MCP!"=="1" if "!HAS_CLAUDE!"=="1" if "!HAS_CLAUDE_CLI!"=="0" (
    echo.
    echo   [SKIPPED] Claude MCP registration - claude CLI not found in PATH.
    echo             Install Claude Code, then re-run this installer with --register-mcp.
)
if "!REGISTER_MCP!"=="0" (
    echo.
    echo   [NOTE] MCP servers were not registered ^(default^). Existing registrations were left as they are.
    echo          A registered stdio MCP server starts with every CLI session.
    echo          Register all defaults: install.bat --register-mcp
    echo          Register one: node install-mcp.js ^<name^>  ^(Codex: install-mcp-codex.js, Antigravity: install-mcp-antigravity.js^)
)
if "!JQ_MISSING!"=="1" (
    echo.
    echo   [SKIPPED] jq is not installed.
    echo             PowerShell hooks work without it; the .sh hooks
    echo             ^(Git Bash / WSL^) will not. Install: winget install jqlang.jq
)
echo.
echo   If a same-name asset was preserved, use the "source -^> backup" path printed above.
echo   --uninstall does not restore preserved backups automatically; see docs\skill-registry-migration.md.
echo.
echo   Restart CLI to apply changes.
echo.

endlocal
pause
exit /b

:antigravity_mcp_remove_failed
echo   Antigravity MCP removal did not complete. 1>&2
exit /b 1
