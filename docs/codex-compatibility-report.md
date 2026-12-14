# Codex Compatibility Report

- Generated: 2026-12-14
- Project: `claude-code-agent-customizations`
- Codex CLI: `codex-cli 0.177.3`

## Inventory

- Local skill sources (including untracked): 108
- Repo root hooks (.ps1/.sh/.js): 21
- Managed sync skills: 24
- Mirrored skill sources outside the active manifest: 80
- Managed sync root hooks: 21
- Managed Codex notify hooks: 6
- Top-level skill directories with SKILL.md (including unmanaged): 38
- Installed Codex agent source files (.md): 0
- Installed Codex agent files (.toml): 0
- Installed Codex hooks (total files): 42

## Working Well

- The fail-closed allowlist syncs only core harnesses and Codex adapters into `~/.codex/skills/`. Other compatible sources remain outside discovery in `~/.codex/.olympus/source-skills/` and are routed by exact catalog path. Duplicate project mirrors are opt-in via `--include-project-skills`.
- Olympus uses built-in subagents for delegation and skills for procedures. Sync backs up known legacy Olympus agent copies.
- Codex-Mnemo expects `notify` to call `save-turn` directly or through a wrapper. Check the configuration below.
- `save-turn` can invoke Chronos and the Codex hook bridge after a turn. Post-turn checks cannot prevent a tool call.
- The rule coverage section checks the selected Codex home for Mnemo instructions.

## config.toml Audit

- notify configured: yes
- notify uses save-turn hook: yes
- notify command: `codex-computer-use.exe`
- notify command executable: yes
- notify script: `ide-response-notify-wrapper.ps1`
- agents.enabled: true
- features.multi_agent (legacy): unset
- features.multi_agent_v2: unset
- These values describe global config.toml only. Verify delegation in a fresh CLI session.
- context7 MCP present: yes
- playwright MCP present: yes
- chrome-devtools MCP present: no
- orchestrator MCP present: yes
- windows sandbox elevated: yes
- codex hook bridge installed: yes
- orchestrator entry point: `index.js`
- orchestrator target: managed Codex runtime mirror
- orchestrator managed install fresh: yes
- orchestrator tracks current source: yes

## Gaps

1. No Olympus custom agents ship. Codex controls native delegation. Installed .toml files: 0.
2. Codex supports [native hooks](https://learn.chatgpt.com/docs/hooks), including `UserPromptSubmit`, `PreToolUse`, `PostToolUse` and `Stop`.
   The Olympus `notify -> save-turn -> codex-hook-bridge` path runs after the turn. It cannot block a write in advance.
3. The configured `orchestrator` path matches this repository or its synchronized runtime mirror.
4. 0 Codex-installed skills contain high-risk markers (vendor-only question tools, removed Claude team lifecycle calls, or non-portable question parameters).
   Additional review markers: 8 installed skills, 17 sources outside the active manifest. Check catalog availability before using a source-only module.

## Compatibility Classification

- The audit scans every Markdown file under each skill directory, not only `SKILL.md`.
- Codex-installed skills with high-risk markers: 0
- Codex-installed skills with review markers: 8
- Sources outside the active manifest with markers: 17

### Installed Skills Needing Runtime Adapters

- None detected.

### Sources Outside the Active Manifest With Markers

| Skill | Reason | Markers |
|---|---|---|
| `agent-md-refactor` | outside the active manifest | claude_doc (skills/agent-md-refactor/SKILL.md:3, skills/agent-md-refactor/SKILL.md:9) |
| `agent-team` | outside the active manifest | claude_path (skills/agent-team/SKILL.md:119, skills/agent-team/SKILL.md:122); claude_team_coordination (skills/agent-team/commands/agent-team.md:5, skills/agent-team/commands/agent-team.md:6) |
| `antigravity-mnemo` | outside the active manifest | claude_hooks (skills/antigravity-mnemo/SKILL.md:5, skills/antigravity-mnemo/SKILL.md:42); claude_path (skills/antigravity-mnemo/templates/gemini-md-rules.md:141) |
| `command-creator` | outside the active manifest | claude_command_path (skills/command-creator/references/best-practices.md:428, skills/command-creator/SKILL.md:10); claude_path (skills/command-creator/references/best-practices.md:428, skills/command-creator/SKILL.md:10) |
| `daily-meeting-update` | outside the active manifest | claude_path (skills/daily-meeting-update/SKILL.md:144) |
| `devin-mnemo` | outside the active manifest | claude_hooks (skills/devin-mnemo/SKILL.md:16) |
| `diagram-design` | outside the active manifest | claude_hooks (skills/diagram-design/references/export.md:61) |
| `domain-dictionary` | outside the active manifest | claude_path (skills/domain-dictionary/references/global-sync.md:207) |
| `grok-mnemo` | outside the active manifest | claude_hooks (skills/grok-mnemo/SKILL.md:3, skills/grok-mnemo/SKILL.md:33); claude_path (skills/grok-mnemo/SKILL.md:45, skills/grok-mnemo/SKILL.md:50); claude_doc (skills/grok-mnemo/SKILL.md:37, skills/grok-mnemo/SKILL.md:38) |
| `memory-compact` | outside the active manifest | claude_path (skills/memory-compact/SKILL.md:5); claude_doc (skills/memory-compact/SKILL.md:127) |
| `memory-distill` | outside the active manifest | claude_hooks (skills/memory-distill/SKILL.md:215, skills/memory-distill/SKILL.md:216); claude_doc (skills/memory-distill/SKILL.md:183) |
| `mnemo` | outside the active manifest | claude_hooks (skills/mnemo/docs/memory-system.md:15, skills/mnemo/docs/memory-system.md:25); claude_memory_path (skills/mnemo/references/project-storage.md:39); claude_path (skills/mnemo/docs/memory-hygiene.md:26, skills/mnemo/docs/memory-hygiene.md:58); claude_doc (skills/mnemo/docs/memory-system.md:46, skills/mnemo/docs/memory-system.md:57) |
| `orchestrator` | outside the active manifest | claude_hooks (skills/orchestrator/docs/orchestrator-guide.md:170); claude_path (skills/orchestrator/docs/orchestrator-guide.md:155, skills/orchestrator/mcp-server/README.md:75); claude_team_coordination (skills/orchestrator/commands/workpm.md:25, skills/orchestrator/commands/workpm.md:26) |
| `plugin-forge` | outside the active manifest | claude_hooks (skills/plugin-forge/references/plugin-structure.md:91); claude_path (skills/plugin-forge/references/marketplace-schema.md:119) |
| `project-gotchas` | outside the active manifest | claude_hooks (skills/project-gotchas/SKILL.md:167, skills/project-gotchas/SKILL.md:169); claude_doc (skills/project-gotchas/SKILL.md:112, skills/project-gotchas/SKILL.md:155) |
| `supabase-postgres-best-practices` | outside the active manifest | claude_doc (skills/supabase-postgres-best-practices/AGENTS.md:3, skills/supabase-postgres-best-practices/AGENTS.md:15) |
| `systematic-debugging` | outside the active manifest | claude_path (skills/systematic-debugging/CREATION-LOG.md:11); claude_doc (skills/systematic-debugging/CREATION-LOG.md:11) |

## Highest-Priority Skill Adaptations

- `daily-meeting-update` — Codex/Antigravity fallback을 문서화했지만, 여전히 Claude 히스토리와 구조화된 질문 UX 비중이 큽니다. (`skills/daily-meeting-update/SKILL.md`, flags: claude_path)
- `mnemo` — Stop/UserPromptSubmit 훅 + CLAUDE.md 규칙을 전제로 설계된 Claude 전용 메모리 시스템입니다. (`skills/mnemo/SKILL.md`, flags: claude_hooks, claude_memory_path, claude_path, claude_doc)

## Portable or Already Adapted Examples

- `codex-mnemo` — Codex-specific notify workflow and global AGENTS rules.
- `auto-continue-loop` — Codex notify chain using `save-turn -> continue-loop -> codex exec resume <thread-id> -`.
- `agent-team-codex` — Codex-native adapter for the shared agent-team contract; the common `agent-team` package is outside the Codex active manifest to avoid duplicate routing.

## Rule Coverage

- Mnemo block present in global AGENTS.md: yes
- Response tag rules present: yes
- Past conversation search rules present: yes
- Explicit skill invocation rules present: yes

## Recommended Next Steps

1. Keep the Codex hook bridge installed and treat `save-turn` as the single notify entrypoint for parity work.
2. Keep Codex runtime on `notify -> save-turn`, but document clearly which hook behaviors are native and which are bridged.
3. Keep the default custom-agent registry empty. Add a Codex `.toml` adapter only when a future agent proves a unique runtime tool or state contract that built-in subagents and an on-demand skill cannot provide.
4. Treat remaining review markers as documentation cleanup, not immediate Codex breakage. Prioritize the current report's installed-skill rows and Claude-only memory documentation when touching those skills next.
5. Re-run this audit after major skill/hook changes to keep the report current.
