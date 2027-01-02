# Changelog

All notable changes to this project will be documented in this file.

## [8.5.1] - 2027-01-03

### Bug Fixes

- **Installer backups.** Running a skill's Python script leaves a `__pycache__` folder in the installed copy. The installer took that for an edit and moved the skill to `_olympus-preserved` at the next install, even if you hadn't changed anything. It now ignores that folder. (80c74e0)
- **Edited Mnemo documents.** In Codex and Antigravity, the installer replaced the Mnemo documents before checking them for edits, so your changes were lost without a backup. `install.bat` and `install.sh` now check first and keep the edited copy in `_olympus-preserved`. (80c74e0)
- **Codex `config.toml`.** Mnemo could write its `notify` and `tui` settings inside the block that Olympus manages for duplicate skills. Olympus then took the block for one you had edited and stopped updating it. Mnemo now writes these settings outside the block. (80c74e0)
- **Handoff check.** Mnemo could warn that decisions were missing from memory when they had been saved, for example in a session that ran past midnight. The check now covers every day of the session and the day after it. (14fae37)

### Upgrade Notes

- Update your checkout, run `install.bat` on Windows or `bash install.sh` on macOS or Linux, then restart your CLI.
- The first install after this update may back up Mnemo one last time. If your Codex block was already affected, that install also shows its warning once more. Later installs should do neither.
- Older backups are not deleted. Before you remove any, look through `_olympus-preserved` for edits you want to keep.
- The four ZIP assets contain Mnemo for Claude Code, Codex, Antigravity and Grok. All four include the handoff check fix, and the Codex one also has the `config.toml` fix. The two backup fixes are in the installer, so you need to update your checkout to get them.
- Running a Mnemo `install.js` directly, as you would from a ZIP, still replaces the installed copy without checking for edits. If you've edited that copy, use `install.bat` or `install.sh` instead.

### Documentation

- The skill migration guide explains that running an installed script doesn't count as an edit. The English, Korean, Japanese and Simplified Chinese READMEs describe these fixes. (80c74e0, 0fd3ee0)

### Validation and Scope

- All 613 Node tests and 325 Mnemo Python tests passed on Windows with these fixes, split into groups that ran at the same time. After that, only the READMEs, changelog and version number changed, and the tests that read them passed again.
- On Windows, `install.bat` and `install.sh` each ran three times in empty test homes. The first install made no backups, and neither did reinstalling after the installed scripts had been used. Editing a Mnemo document produced one backup in each of Claude Code, Codex and Antigravity, with the edit intact.
- Undoing the installer changes one at a time, in 17 places, made a test fail every time.
- A full installation passed 15 checks across Claude Code, Codex, Antigravity CLI, Grok and OpenCode, and a second one made no new backups. The OpenCode adapter check used a simulated SDK.
- Each ZIP was also installed on its own in an empty test home and passed its own checks.
- On 128 past handoffs, wrong warnings from the handoff check dropped from 10 to none, and no new warnings appeared.
- `install.sh` was run only in Git Bash on Windows. Native macOS and Linux installations were outside this run.

## [8.5.0] - 2027-01-03

### Features

- **MCP tools and tokens.** Specs now define one tool per task and leave token savings to the client. Claude Code, Codex and Antigravity load a tool's description only when they need it. Merging tools to save tokens therefore gains little and loses per-tool risk markings, call limits and confirmations. (158194b)
- **Server instructions.** `mcp-spec.md` has a new row for the text a server sends as `instructions`: what the server handles and when to look for its tools. Section plans, direct builds and the final checks carry it through to the implementation. (158194b)
- **Code Mode.** In Code Mode the model writes code that calls your API. It is now an exception, considered only for hundreds of endpoints or long chains of calls. The guide covers both forms, `search` with `execute` and a single `code` tool, and lists the safeguards each one needs. (158194b)

### Bug Fixes

- **Argos.** Cloudflare's Code Mode helpers register tools inside their own package, so Argos could report those tools as missing or unapproved. It now recognizes them. It also compares the server instructions with the spec. (158194b)

### Upgrade Notes

- Update your checkout, run `install.bat` on Windows or `bash install.sh` on macOS or Linux, then restart your CLI.
- Existing `mcp-spec.md` files keep working. If one has no server instructions row, Argos reports a gap in the spec, not a fault in the code.
- The three ZIP assets contain the changed skills: Argos, Iris and Zephermine. Argos and Iris read the MCP rules from Zephermine, so update all three together. The installer does this for you.

### Documentation

- The workflow guide and the English, Korean, Japanese and Simplified Chinese READMEs describe the new guidance. The Japanese and Chinese usage tables now list Iris. (158194b, a9f4d04)

### Validation and Scope

- All 612 Node tests and 323 Mnemo Python tests passed on Windows, split across several runs. Three checklists changed after that, and the documentation tests and all 40 installer tests passed again.
- The two new contract tests fail on the previous documents.
- The installer passed 15 checks across Claude Code, Codex, Antigravity CLI, Grok and OpenCode. The OpenCode adapter check used a simulated SDK.
- How clients load tools was checked in official documentation and, for Codex, in its source code. Token use was not measured. We have not yet built a Code Mode server or run `/iris` or `/argos` on a real project with this version. Native macOS and Linux installations were outside this run.

## [8.4.1] - 2026-12-30

### Bug Fixes

- **Aegis area reviews.** Reviewing only uploads (`/aegis uploads`) now also checks whether the database account can write files to the server or run commands, which could be used to plant a web shell. It also covers upload file paths and XML parsing. Reviewing only the database (`/aegis DB`) now covers SQL and NoSQL input, including saved values that are used again in a later query. Full `/aegis` reviews already included these controls. (cb59742)
- **Installer test.** The test compared only the full set of controls, so it missed gaps in individual areas. It now checks the database and upload areas separately. (cb59742)

### Upgrade Notes

- Update your checkout, run `install.bat` on Windows or `bash install.sh` on macOS or Linux, then restart your CLI.
- The ZIP asset contains only Aegis, the one skill that changed. Aegis reads its checks from Code Reviewer, so use it with Code Reviewer 8.4.0 or later. The installer updates both.

### Documentation

- The workflow guide and the English, Korean, Japanese and Simplified Chinese READMEs describe the wider area reviews. (cb59742, 8f56652)

### Validation and Scope

- All 610 Node tests passed on Windows, but not in a single run. Eleven tests need Git Bash and failed or were skipped when started from PowerShell, where `bash` resolved to WSL. They passed in Git Bash. Five more failed in that rerun while the PC was short of memory, and all 125 tests in the two affected files passed when run again one file at a time.
- The new installer checks reject the previous version of Aegis.
- `/aegis` has not yet been run against a real project with this version. Native macOS and Linux installations were outside this run.

## [8.4.0] - 2026-12-30

### Features

- **Input handling.** The server security contract now lists 14 places where input is used, including SQL, stored values that are read back later, HTML, templates, XML, redirects, server-side URL requests, shell commands and file paths. Each entry gives the server-side defense and the expected result. Most include a harmless value to send directly to the server in an isolated test environment. (3bddec6)
- **Database permissions.** Reviews check whether the application account can read or write server files or run operating system commands on MySQL, MariaDB, PostgreSQL and SQL Server. They read settings only and never create a file or run a command. (3bddec6)
- **Argos.** Full reviews now read the security categories that only diff reviews used before, including template injection, unsafe deserialization, and header and LDAP injection. XML external entities and open redirects are new. An empty pattern search no longer counts as evidence that the code is safe. (3bddec6)

### Upgrade Notes

- Update your checkout, run `install.bat` on Windows or `bash install.sh` on macOS or Linux, then restart your CLI. Existing control IDs such as `INPUT-SINK` and `DB-ACCESS` are unchanged, so no migration is required.
- The two ZIP assets contain the changed skills, Argos and Code Reviewer. Argos reads the contract from Code Reviewer, so update both. The installer does this for you.

### Documentation

- The workflow guide and the English, Korean, Japanese and Simplified Chinese READMEs explain the checks with a customer named `O'Brien`. (3bddec6, 7ca25ef)

### Validation and Scope

- On Windows, 595 of 608 Node tests passed on the first run. The other 13 all launch Bash and timed out or failed under heavy parallel load. All 151 tests in the five affected files passed when rerun at lower load with the original timeouts.
- The installer passed 15 checks across Claude Code, Codex, Antigravity CLI, Grok and OpenCode. The OpenCode adapter check used a simulated SDK.
- Small local examples confirmed that some of the values, including those for SQL, HTML attributes and shell commands, tell vulnerable code from safe code. The values for server-side URL requests, LDAP and XPath were not tried, and Argos has not yet been run against a real project with this version. Native macOS and Linux installations were outside this run.

## [8.3.0] - 2026-12-27

### Features

- **Dashboard totals.** Zephermine records the source, calculation, access rules and time window for each metric. Iris and Poseidon use controlled test data to check API responses and displayed values during implementation. A grand total should stay the same across pages and change when a filter excludes a payment. (99e7f81)
- **Query limits.** Check that the data source applies filters, date bounds, stable ordering and page limits. A short response can still hide a server that reads every row. The guidance covers offset and cursor pagination, oversized requests and reversed date ranges. (99e7f81)
- **Review and QA.** Aphrodite keeps preview values out of live screens. Argos checks whether the tests would catch a page subtotal presented as a grand total. Minos changes inputs independently and records missing database evidence as `NOT RUN`. (99e7f81)

### Upgrade Notes

- Update your checkout, run `install.bat` on Windows or `bash install.sh` on macOS or Linux, then restart your CLI. The checks use the existing acceptance checklist. No migration is required.
- The eight ZIP assets contain the changed skills. Use the installer to select the Poseidon adapter for your CLI and refresh the shared Zephermine guides.

### Documentation

- The workflow guide and the English, Korean, Japanese and Simplified Chinese READMEs explain how to test a filtered total when the first page stays unchanged. The API examples now keep request filters, returned rows and totals consistent. (99e7f81, 8b9f2b1)

### Validation and Scope

- On Windows, 601 of 608 Node tests passed on the first run. The seven shell tests that timed out passed on a sequential rerun with the original timeouts.
- The installer passed 15 checks across Claude Code, Codex, Antigravity CLI, Grok and OpenCode. The OpenCode adapter check used a simulated SDK.
- An isolated SQLite and Chrome example using the installed guides detected seven deliberately introduced faults. A separate cursor test covered 50,003 synthetic orders across 501 pages without duplicates or gaps. These tests used synthetic data. Production query performance and native macOS and Linux installations were outside this run.

## [8.2.0] - 2026-12-27

### Features

- **Zephermine and Poseidon** connect acceptance criteria to specific inputs, expected results and affected callers. When implementation reveals a new branch, exception or caller, update the plan before continuing. Link an existing test if it covers the case, or write the missing test alongside the change. Run focused checks at feature completion and verify the full suite at final integration. (f440d35)
- **Argos and Minos** review what the tests actually prove. Argos flags missing checks. Minos derives independent counterexamples from the original requirements to catch fixes that only work for the examples used during development. (f440d35)
- **Zeus** treats an item as unverified while its notes in `checklist-status.md` begin with `재검증 대기:` (recheck pending), even if the previous result still says `proved`. Clear the marker after verifying the new case and affected regressions. (f440d35)

### Upgrade Notes

- Update your checkout, run `install.bat` on Windows or `bash install.sh` on macOS or Linux, then restart your CLI. The workflow uses the existing checklist and requires no migration.
- The six ZIP assets contain the changed skills. The installer selects the Poseidon adapter for your CLI and updates the shared references and catalogs.

### Documentation

- The workflow guide and the English, Korean, Japanese and Simplified Chinese READMEs show how a separate shipping calculation for reorders changes the test plan. (f440d35, 112f945)

### Validation and Scope

- All 605 Node tests passed on Windows, including checks for pending revalidation and previously recorded evidence.
- The Windows installer passed 15 checks across Claude Code, Codex, Antigravity CLI, Grok and OpenCode. OpenCode's adapter check used a simulated SDK.
- The installed Zeus checker in Claude Code, Codex and Antigravity CLI passed both regression cases. The checks covered recorded evidence and pending items. Full interactive development sessions and native macOS and Linux installations were outside this run.

## [8.1.0] - 2026-12-27

### Features

- **Aegis** reviews security controls independently of a build, PR or full acceptance run. Use `/aegis` for the project, `/aegis DB uploads` to combine areas or `/aegis operations` for deployment, monitoring and recovery evidence. In Codex, use `$aegis`. (3a900bb)
- **Server controls** now share 14 identifiers across planning, development, QA and review. They cover authentication, access to records and fields, input handling, database privileges, session lifecycle and upload isolation. For signed-in JSON updates, the review distinguishes authorized changes, protection of other users’ data and absence of unintended changes after a denial. (3a900bb)
- **Security reporting** separates confirmed failures, missing evidence and checks that never ran. Relevant reviews connect official maintenance guidance to deployment records, alerts and recovery evidence. Aegis reads existing evidence without editing files or sending requests to the target service. (3a900bb)

### Upgrade Notes

- Update your checkout, run `install.bat` on Windows or `bash install.sh` on macOS or Linux, then restart your CLI. Aegis joins the default entry points. The shared `code-reviewer` module stays source-only.
- The 11 ZIP assets contain the changed skills. Use the installer to include shared references and the runtime catalogs. The Aegis ZIP alone does not include the review policies in `code-reviewer`.

### Documentation

- The English, Korean, Japanese and Simplified Chinese READMEs include invocation examples and installation counts. Olympus now ships 105 public skill sources, including 22 common entry points, six runtime adapters and 77 source-only modules. (9526cf7)

### Validation and Scope

- All 602 Node tests passed across the initial run and targeted reruns. On Windows, the three affected suites needed Git Bash or GNU grep on the test process PATH. All 354 Mnemo and Codex Python tests passed.
- The Windows installer passed 15 checks for Claude Code, Codex, Antigravity CLI, Grok and OpenCode. Aegis appeared in the live command or skill listings of the first four CLIs.
- OpenCode discovered Aegis and its command with an isolated configuration. The default local OpenCode 1.1.11 configuration hit a plugin loading error (`fn3 is not a function`). Its installation check uses a simulated SDK. No live application security assessment or native macOS or Linux installation was performed.

## [8.0.0] - 2026-12-27

### Breaking Changes

- **Orchestrator MCP server removed**, together with its `pmworker` terminals, SQLite task board, hard file locks and mixed Claude, Codex and Antigravity runs. `/agent-team` distributes work to the native workers of the CLI you are using. There is no replacement for running several CLIs on one task board. (25d6f10)
- **Daedalus (`workpm`) removed as a separate skill.** `/workpm` and `/daedalus` no longer exist, even with `--include-source-only-skills`. (25d6f10)
- `--register-mcp` now registers Playwright only. (25d6f10)

### Features

- **Poseidon free mode**: `/agent-team "add CSV export"` works without a design. It researches, recommends a plan, fixes the completion criteria and flow diagram, then runs the same waves as a planned build. Small, well-scoped changes skip the proposal and the diagram. Asking for Daedalus or `workpm` by name reaches Poseidon. (25d6f10)
- Zeus uses Poseidon for every implementation phase and falls back to sequential work in the main agent when native delegation is unavailable. (25d6f10)
- Reinstalling removes the old Orchestrator runtime and the MCP registrations that point to it. An `orchestrator` entry that starts another program is kept. (25d6f10)

### Bug Fixes

- The installer dependency on `better-sqlite3` is gone, so an installation no longer breaks when Node.js is upgraded. (25d6f10)
- The Claude and Antigravity hook setup now checks the names of the selected bundles instead of counting them, so removing a bundle cannot silently drop the file protection and loop hooks. (25d6f10)

### Upgrade Notes

- Update the checkout and rerun `install.bat` or `bash install.sh`, then restart open CLI sessions.
- Use `/agent-team "<request>"` where you used `/workpm` or `/daedalus`.
- The installer does not change your other projects. If you ran `skills/orchestrator/install.js` in one, its `.orchestrator/` task records, `.claude/commands/workpm.md` and `pmworker.md`, and the `orchestrator` entry in `.claude/settings.local.json` stay there. Delete them if you no longer need them.
- To keep using the Orchestrator server, stay on v7.24.0.

### Documentation

- The English, Korean, Japanese and Simplified Chinese READMEs, the setup guide and the workflow guide describe the single Poseidon path. The public skill count is now 104, with 77 source-only modules. The default active skills did not change.

### Validation and Scope

- 597 repository Node tests and 354 Mnemo and Codex Python tests passed.
- The Windows installation completed for the five CLI targets. It removed the old Orchestrator runtime from the Claude, Codex and Antigravity folders, and the existing MCP registrations and hook settings did not change.
- Removing an old registration and keeping a custom `orchestrator` entry were checked with stand-in CLIs in tests, because the release machine had no such registration left. The macOS and Linux installation was not run, and neither was a live free-mode build in a new session.
- The release includes 15 ZIPs, covering the skills changed since v7.24.0.

## [7.24.0] - 2026-12-26

### Features

- **Antigravity and Grok recovery**: two new commands save turns the live hooks missed, `skills/antigravity-mnemo/scripts/reconcile_antigravity_conversations.js` and `skills/grok-mnemo/scripts/reconcile_grok_conversations.js`. Without `--project-root <path>` they only count. With it they write one project's missing turns to the files of their original dates. The default range is 7 days; use `--days N` or `--all` for more. They build the same markers as the live hooks, so a rerun adds nothing, and records from before those markers are matched by role, text and date. (730af84)
- The Claude Code **SessionStart** hook now runs both commands for the current project's last 7 days, next to the existing Claude and Codex recovery. (730af84)
- **OpenCode recovery**: `node hooks/opencode-recover.cjs` counts turns that are missing from before the plugin was installed, and saves them with `--project-root <path>`. It is not run automatically. (778be42)

### Bug Fixes

- **Antigravity** answers could go unsaved when a background-task notice followed within seconds. The Stop hook now also saves finished answers to the same request that an earlier Stop missed. (730af84)
- **Claude Code recovery** skipped projects whose path contains spaces, dots or non-ASCII letters, because it computed a different transcript folder name than Claude Code does. (aa2e9af)

### Upgrade Notes

- Update the checkout and rerun `install.bat` or `bash install.sh`, then restart open CLI sessions.
- Opening a project in Claude Code can now add up to 7 days of missed Antigravity and Grok turns to its `conversations/` folder. Recovered turns are appended to the file of their original date, so entries in one file may not be in time order. Set `MNEMO_DISABLE=1` to turn recording and recovery off.
- Antigravity recovery needs Node.js 22.13 or later for `node:sqlite`.

### Documentation

- The English, Korean, Japanese and Simplified Chinese READMEs describe the recovery changes. The record storage contract lists the recovery command for each CLI.

### Validation and Scope

- 600 repository Node tests and 354 Mnemo and Codex Python tests passed. Two Node tests timed out while the suites ran in parallel and passed when run alone.
- Five of the 29 Orchestrator MCP server tests failed on the release machine because its installed `better-sqlite3` was built for an older Node.js version. The server code did not change in this release.
- The recovery commands were run on real history: 656 missed Antigravity turns were saved across 15 projects, existing text was unchanged, and a second count found none missing. Grok recovery was checked in tests and as a count only, not by writing to a real project.
- The Windows installation completed for the five CLI targets, and all installer checks passed. The macOS and Linux installation was not run.
- Recovery skips subagent sessions, cancelled turns, and Antigravity conversations that have no recorded workspace folder. OpenCode recovery reads the JSON session storage of OpenCode 1.1.11 and stops with an error on any other layout.
- The release includes nine ZIPs, covering the skills changed since v7.22.0: Agent Team, Iris, Orchestrator, WorkPM, Zephermine and four Mnemo packages.

## [7.23.0] - 2026-12-23

### Features

- **Skill safety check**: `scripts/skill-safety-check.js` scans every tracked file for eight markers taken from the December 2026 skills.sh campaign, in which cloned skills made the agent run a bundled script that unpacked a Windows infostealer. It fails on committed `node_modules`, binaries, scripts that decode, unpack and then execute code, encoded literals of 2,000 characters or more, run-on-install instructions, download-and-execute commands, skill installs that skip the confirmation prompt, and invisible Unicode tag or bidirectional-override characters. A GitHub Actions workflow runs it on every push and pull request. To screen a downloaded skill before installing it, run `node scripts/skill-safety-check.js --root <folder> --no-git`. (50c686b)
- **External skills** are reported as unverified candidates. The shared PM contract and Zephermine install one only after you approve that specific source. They keep the installer's confirmation prompt and do not run a bundled script only because a new `SKILL.md` asks for it. Unattended runs continue without external skills. (50c686b)

### Removed

- **Daedalus** (`workpm`) is no longer a default entry point. It is now a source-only module, so a default install does not register `/workpm` or `/daedalus`, and the `daedalus` alias is gone from the global rule templates and the OpenCode commands. Zeus still reads the shared PM contract for its implementation branch. (44e38a1)
- **find-skills** was deleted. No other skill referenced it. (44e38a1)

### Upgrade Notes

- To use Daedalus, ask for it by name, for example "use Daedalus to add CSV export". The agent finds `workpm` in the skill catalog and loads it. Install with `--include-source-only-skills` if you need the slash commands.
- Reinstalling removes the `daedalus` row from the managed rule block and moves `workpm` out of the active skill directories. A copy you edited is kept under `_olympus-preserved`.
- Counts are now 106 public skill sources, 21 user entry points, a default allowlist union of 27, and 23 or 24 active skills per integrated CLI. The number of source-only modules stays at 79. OpenCode registers 23 commands and seven aliases.

### Documentation

- The English, Korean, Japanese and Simplified Chinese READMEs carry the workflow badge and a [Skill safety check](https://github.com/Dannykkh/skill-olympus/blob/v7.23.0/README.md#skill-safety-check) section that lists the rules and their limits. The setup, quick-start, workflow and CLI guides describe Daedalus as a source-only module. (8c550e7, 44e38a1)

### Validation and Scope

- A pass from the safety check means the listed markers are absent. It is not a malware scan or an audit. It cannot detect a risky procedure described only in prose, and it does not cover third-party skills you install yourself. The last four rules skip `docs/`, where research notes quote other projects' install commands.
- The check allows one listed exception: the user-requested HyperFrames bundle update command in `skills/video-maker/references/hyperframes-engine.md`. A new exception needs an exact entry with a reason, and an unused entry fails the check.
- All 586 repository Node tests passed, including six new tests for the safety check and the rerun after the changelog update. The Mnemo Python suite passed 321 tests.
- The original `find-skills` instructions failed the `unattended-skill-install` rule. The earlier PM-contract wording was prose that no rule caught; it was corrected by review.
- The Windows installation completed for the five CLI targets. `workpm` was absent from the active skill directories of Claude, Codex and Antigravity and present in each source catalog, and the installed prompt hook pointed a request by name at the catalog path. Loading Daedalus in a fresh CLI session was not run.
- The release includes eight ZIPs for the skills changed in this release: Agent Team, Iris, Orchestrator, WorkPM, Zephermine and the three Mnemo packages whose rule templates changed.

## [7.22.0] - 2026-12-16

### Features

- **OpenCode** joins Claude Code, Codex CLI, Antigravity CLI and Grok Build in the default installation. To add OpenCode alone, run `install.bat --llm opencode` or `bash install.sh --llm opencode`. It shares the Claude skill directory and catalog, adds 24 commands and eight aliases, and preserves existing command definitions. (fc248ee)
- **Mnemo** records completed top-level OpenCode exchanges in `conversations/YYYY-MM-DD-opencode.md`. The plugin pairs each answer with its parent message, excludes subagent and tool output, and uses the shared journal for private-text masking, deduplication and retries. (fc248ee)
- **Ollama** users can select a locally installed model with `scripts/opencode-ollama.js`. On Windows, `scripts/opencode-local.ps1` launches a separate profile. Light mode disables delegation and automatic compaction. OpenCode MCP registration remains opt-in through `--register-mcp`. (fc248ee)

### Documentation

- Updated the English, Korean, Japanese and Simplified Chinese READMEs and added an [OpenCode setup guide](https://github.com/Dannykkh/skill-olympus/blob/v7.22.0/docs/opencode.md) covering installation, local models, diagnostics and removal. (afdde68)

### Compatibility

- OpenCode 1.1.11 failed to load `oh-my-opencode` 5.1.120 in the tested Windows configuration. The separate Ollama profile worked with the existing CLI. The installer leaves personal plugin versions and settings in place.
- When reusing an existing Orchestrator build after changing Node versions, check `better-sqlite3` compatibility with `node install-mcp-opencode.js --check` after MCP registration.

### Verification

- All 580 repository Node tests passed, including the version check rerun after the changelog update. The Mnemo Python suite passed 321 tests and 57 subtests.
- The Windows installation passed 15 checks across the five CLI targets and all five individual installer checks. The OpenCode installation probe uses a simulated SDK.
- In a separate live check, OpenCode 1.1.11 found all 22 common skills. Ollama's Gemma 4 loaded the translation skill and Mnemo saved exactly one exchange. OpenCode 1.19.6 also completed a native `explore` delegation. Both versions connected to Playwright and Orchestrator in isolated profiles.
- The release includes six ZIPs covering Agent Team and the five Mnemo packages that share recording code. Use the repository installer for OpenCode integration.

## [7.21.0] - 2026-12-14

### Features

- **Atlas and Mnemo** share file reviews in `codemap/atlas/ledger.json`. A handoff can record explicitly checked files with `validate_handoff.py --record-reviews`. Atlas reuses a review when the path, component assignment and content still match. Its default gap scan also finds pending files outside a previous component filter. (821b536)
- **Zeus** checks the current run's phase evidence, artifacts and QA results before reporting success. Callers can use `skills/zeus/scripts/check-run.js` to validate the result independently. (104f825)

### Bug fixes

- **Conversation capture** preserves turn order during retries, checks complete records when duplicate markers exist and retries pending observations. Handoff checks distinguish observed edits from additional Git candidates. Codex follows the public entry point to identify the implementation in use. (821b536)
- **CLI integration** preserves unrelated hook settings and user overrides. Claude limits workflow hints to explicit requests. Antigravity places the source catalog beside the modules its file reader can access. (ef7cb33)
- **Workflow execution** keeps loop state with the owning session, surfaces worker failures and checks evidence again when a repair invalidates a previous result. Zephermine and Aphrodite load detailed procedures from their reference files. (104f825)

### Documentation

- Updated the English, Korean, Japanese and Simplified Chinese READMEs, the workflow guide and the CLI compatibility report. (cfcfcc1)

### Verification

- Windows checks passed for 563 repository Node tests, 29 orchestrator tests, one Codex installer check and 397 Python tests. Tests that depend on a project outside the OS temporary directory or on installed helpers were rerun with those prerequisites.
- `install.bat --all` passed all 12 checks for managed rules, registrations and installed hook execution across Claude Code, Codex, Antigravity and Grok. The four Mnemo installer checks passed.
- The release includes one ZIP for each of the 21 changed skills. For the integrated installation, use `install.bat` or `bash install.sh` from the repository.

## [7.20.3] - 2026-12-04

### Bug fixes

- **aphrodite**: Fixed the evidence order from v7.20.2 and the gaps the third blind run found in resource composition (`site-benchmark-guide.md` section 8). (7088572)
  - The Experience Contract is drafted in 2-3, before the Layout Blueprint exists in 4-1. Phase 1-2 now records its check of each original in the brief under `## 원본 확인`, including originals it did not adopt, and `Evidence` points there.
  - The user's `ui` recipes, which Aphrodite looks up through `/recipe` in 0-1, are named as the one exception to "Aphrodite does not search for candidates". A recipe chosen that way is checked like any original the user provides.
  - An asset imported without a rights check goes to `Avoid` and to `Asset Provenance` with status `remove`. Its row is judged again after it is removed or a rights record arrives.
  - A row that becomes a result only because its reuse type was corrected after comparison is marked `사후 기록`.
  - "Where it is used" means the component or call site that actually uses the copied code or asset, not the path it was copied to.
- **zephermine**: Fixed the gaps the third blind run found in source tracing (`acceptance-checklist-guide.md`). (7088572)
  - The contract-change procedure adds the Test Scenarios entry along with a new AC. It also updates the source verdict and the section header marker before `checklist.md` is rebuilt. The verdict follows what the AC checks; the ledger tracks proof separately.
  - The undecided or unverified remainder of a `부분 반영` row is shown in the section header, like an undecided row.
  - Rows the AI dropped appear only in the spec table, the out-of-scope marker and the Step 24 line or completion report. They are not written to `integration-notes.md`.
  - The file table names post-hoc source tracing as the one exception to the rule that sections change only through a contract change.

### Documentation

- Updated the English, Korean, Japanese and Simplified Chinese READMEs. (3276961)

### Verification

- These fixes come from the third blind run (laundry pickup and flower delivery cases, expected verdicts written first). That run matched every planted defect. The fixed documents were not blind-run again.
- The full repository Node suite passed all 423 tests, including new assertions for each fix and for the contract-change order. `install.bat --all` finished with exit code 0 and passed 12 of 12 install checks. The changed Zephermine and Aphrodite files match in the Claude, Codex and Antigravity skill homes.
- Release assets are `zephermine.zip` and `design-plan.zip`.

## [7.20.2] - 2026-12-04

### Bug fixes

- **aphrodite**: Narrowed resource composition (`site-benchmark-guide.md` section 8) to what an Olympus install can run. (95c8068)
  - Olympus ships no design candidate library and no candidate search tool. The candidate tool that section 8 assumed exists only in another project, so the candidate-review and re-search steps could never start on a plain install.
  - Section 8 now applies when the user hands over per-screen originals: captures, library elements, components or `ui` recipes. Aphrodite opens each one and checks it against the screen's task. It does not adopt an original that does not fit or cannot be opened, tells the user, and marks screens without an original as new design without searching. Candidates from an external tool are checked the same way.
  - The 0-2 routing table sends only a whole designated site or app to reference-driven, so library captures no longer match both paths.
  - The mapping table, the paired source and implementation verdicts, the rights check and the composition counts are unchanged.

### Documentation

- Updated the English, Korean, Japanese and Simplified Chinese READMEs. (0ebfa46)

### Verification

- The third blind run (laundry pickup and flower delivery cases, expected verdicts written first) matched every planted defect in both documents. It ran against the v7.20.1 text and assumed that a tool had already sent candidates. That assumption is the gap this release removes; the narrowed section was not blind-run again.
- The full repository Node suite passed all 423 tests, including assertions that the candidate-search wording is gone. `install.bat --all` finished with exit code 0 and passed 12 of 12 install checks. The changed Aphrodite files match in the Claude, Codex and Antigravity skill homes.
- The release asset is `design-plan.zip`.

## [7.20.1] - 2026-12-04

### Bug fixes

- **zephermine**: Fixed gaps that the second blind run found in the source-tracing rules. (5cf6dee)
  - Rows the AI dropped count only as exclusions awaiting confirmation, not also as unassigned source rows.
  - A row left with only a verification gap (`검증 누락`) is `미결`, and its recommendation is the AC to add.
  - Step 23 confirms verdicts; Step 22A only copies them into `## 원문 추적`.
  - An AC that Step 23 adds during design comes with the Test Scenarios entry that checks it.
  - Step 23 checks that every `SRC` row reached its section's Requirements. When the table was missing, it re-runs Step 15 3, Step 20 6 and Step 22A 4 in that order.
  - A source sentence with two expected results becomes two rows.
  - A table written after implementation also covers the section Requirements and the out-of-scope markers.
  - A newly added AC enters the ledger as a `missing` row, and "검증 미정" is the single spelling for an unknown check.
- **aphrodite**: Fixed gaps in resource composition (`site-benchmark-guide.md` section 8). (5cf6dee)
  - A screen whose candidates are all rejected or could not be opened is searched again, and the candidate table lives in the brief for product-derived work.
  - Verdicts follow a fixed order. A row with no adopted source is new design. A wrong reuse type or an unlicensed asset is a mismatch even without a capture pair. A row with no capture pair is `NOT RUN`, and only then is the pair compared.
  - Code or asset reuse needs a recorded rights check, both to be used and to count as `반영`. A component that mixes copied assets with newly written code is split into two rows, and assets left out for rights reasons go to `Avoid`.
  - Composition results list post-hoc reasons separately and count reuse types over result rows only.
  - A screen with an unresolved mismatch is reported as a remaining issue rather than complete, together with skipped searches and `NOT RUN` rows.

### Documentation

- Updated the English, Korean, Japanese and Simplified Chinese READMEs. (0926bc5)

### Verification

- The second blind run used two new cases: a clinic booking app and a cafe ordering app. The expected verdicts were written before the workers' results arrived. Each worker read only the revised documents.
  - Zephermine matched all nine expected verdicts, including both AI-dropped rows as `미결`, the user-decided row as `제외`, the SMS-to-banner substitution as `부분 반영`, and an AC added during design.
  - Aphrodite matched every planted defect: the unopened candidate, the skipped search, the post-hoc variation, the unlicensed logo and a composition result of one row.
  - The gaps the workers reported are the fixes above. The documents were not run again after these fixes.
- The full repository Node suite passed all 423 tests, including new assertions for each fix. `install.bat --all` finished with exit code 0 and passed 12 of 12 install checks. The changed Zephermine and Aphrodite files match in the Claude, Codex and Antigravity skill homes.
- Release assets are `zephermine.zip` and `design-plan.zip`.

## [7.20.0] - 2026-12-03

### Features

- **zephermine**: A requirement row from a user-designated source document is `제외` only when the user decided it, with the time and source recorded. Rows the AI dropped (Step 15 trimming, interview reconstruction, scope generalisation) stay `미결` with the recommendation `제외 — <reason>` and the user as owner. The matching out-of-scope item is marked `사용자 확인 대기`. Step 23 demotes an exclusion backed only by AI trimming, and Step 24 lists exclusions waiting for confirmation without stopping the run. (355f1b7)
- **zephermine**: An implemented part that no acceptance criterion observes is named `검증 누락`. A row with no criterion at all is `미결` even when code exists. During design, Step 23 adds the criterion; after the ledger exists, it becomes a new-AC candidate under the contract-change approval. The guide and Aphrodite's section 8 examples now use a neutral library-loan domain. (355f1b7)

### Bug fixes

- **mnemo**: The edit hook that lists the decisions resting on a file now injects the five most relevant entries and one line with the remaining count and the `--file` command, instead of up to 21 lines. The anchor index orders each file's entries as CURRENT, then unlabelled, then SUPERSEDED, newest first, and the `--file` lookup uses the same order. The Claude/Grok PowerShell and Bash hooks and the Antigravity hook follow the same limit. (b1b9def)

### Refactoring

- **mnemo**: The rule blocks that the installer writes into `CLAUDE.md`, `AGENTS.md` and `GEMINI.md` keep only when to recall, record and hand off, plus the guarantees the installer tests pin. The step-by-step recall order, memory entry format and handoff contents moved verbatim to `references/memory-rules.md`, which ships with every adapter. The templates shrink from 21.3, 19.6 and 22.7 KB to 16.0, 14.3 and 17.4 KB. (7f17bb9)

### Documentation

- The skill-authoring reference moved from the root `AGENTS.md` to `docs/skill-authoring.md`. The cross-CLI authoring gate stays in `AGENTS.md`, and the retrieval-first principle stays as one Core Rules row. Release zips are built outside the repository at release time instead of inside `skills/`. (5244eef)
- Updated the English, Korean, Japanese and Simplified Chinese READMEs. (798a3f3)

### Verification

- The full repository Node suite passed all 423 tests and the Mnemo Python suite passed. New tests check the five-entry limit in the Bash, PowerShell and Antigravity hooks, the anchor index order, and the reference bundled with every adapter. They also cover the user-decision rule for exclusions and the `검증 누락` remainder.
- A read-only Codex review (codex-cli 0.172.0) that had not read this repository's memory compared the rule blocks before and after the move. It found no lost rule text. It did find one narrowed trigger: the short handoff line required continuity to be at risk after a compaction, while the original hands off as soon as compaction is detected. That condition is restored, along with the record-when-it-settles timing, the recall order and the past-behaviour trigger.
- `install.bat --all` finished with exit code 0 and passed 12 of 12 install checks. The installed `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md` and `~/.gemini/GEMINI.md` contain the new templates (16.1, 14.4 and 17.4 KB). All three skill homes include `memory-rules.md`, and the installed hooks match the repository.
- Not run: measuring how the smaller rule blocks change accuracy or cost.
- Release assets are `zephermine.zip`, `design-plan.zip`, `mnemo.zip`, `codex-mnemo.zip` and `antigravity-mnemo.zip`.

## [7.19.0] - 2026-12-03

### Features

- **zephermine**: When the user names a PPT, PDF or existing plan as the requirements baseline, Step 4 records it under `## Requirement Sources` in `research-decision.md` and copies each requirement into a `## 원문 대조` table in `spec.md` as an `SRC-<n>` row: who, when, what action and what result. Parts that cannot be read stay as rows with their location. Step 8 adds requirements that came up in conversation, Step 15 judges every row as `반영`, `부분 반영`, `제외` or `미결`, Step 20 carries the rows into section requirements and AC evidence, and Step 22A builds `## 원문 추적` in `checklist.md`. Step 23 fails a named source without a table, a row without a verdict, an excluded row missing from the out-of-scope list, and an AC that checks a substitute result. A notice shown when someone opens the app does not prove that a message reached a person who never opened it, so that row stays `부분 반영`. Step 24 prints the count of each verdict and the rows with no owning section. (25d82a9)
- **zephermine**: `acceptance-checklist-guide.md` owns the table format and the rules. An omission is `미결`, not `제외`. A table written after implementation started is marked `사후 작성` and only adds `SRC` ids to existing ACs, so ledger rows are not reset; new ACs still go through the contract-change approval. The completion report lists the rows that are not `반영` next to "M/N proved", and reports `원문 추적 없음 — 원문 지정됨` when a named source has no table. (25d82a9)
- **zephermine**: Competitor research (research-protocol 4.6) now covers new workflows in internal apps, because it checks how other products split a flow (for example, a notification that reaches the assignee versus an inbox the assignee has to open), not company policy. The decision records the method, such as reading official guides only. The writer adds a flow comparison, and the lead links each compared flow to the design decision it adopted, changed or dropped under `### 설계 영향`. Comparisons made after design are dated as `사후 비교` and are not written back as the original rationale. (25d82a9)
- **agent-team, agent-team-codex, workpm, clio**: Final reports add a source-tracing line next to the AC count. (25d82a9)
- **aphrodite**: A resource-composition path for screens built from the user's own design library (`site-benchmark-guide.md` section 8). Phase 1-2 opens each candidate's source capture and checks it against the screen's task, so tags alone do not decide (a camping-route menu suggested for an attendance home is rejected). Empty or unrelated results trigger a new search, and a screen with nothing left is marked `신규 설계`. Phase 4-1 adds a per-screen mapping table to the Layout Blueprint with the source path and element id, scope, adopted layout, change and reason, place, and reuse type (`시각 패턴 참고`, `코드·자산 재사용`, `신규 설계`). Phases 5-1 and 5-3 hand the rows to the builder and log the real call sites. Phase 6-1 and Gate E judge each row from a pair of source and implementation captures as `반영`, `의도한 변형`, `불일치`, `신규 설계` or `NOT RUN`. Comparisons between the team's own drafts and quality checks do not replace that pair. Composition results count only `반영` and `의도한 변형`, a component redrawn from a screenshot is never reported as code reuse, and Gate D's brand and asset limits still apply to library captures. The Source Mode stays `product-derived`. (25d82a9)

### Documentation

- Updated the English, Korean, Japanese and Simplified Chinese READMEs. (56a1cc2)

### Verification

- The full repository Node suite passed all 420 tests, the Mnemo Python suite all 282 and the Experience Contract validator suite all 27. A new contract test file checks the source table, its verdicts and the substitute-result rule. It also checks the Step 2 to 24 hand-offs, the competitor-research trigger, the harness report lines and the resource-composition rules.
- Two blind runs gave a worker only the revised documents and a sample case with planted defects. The Zephermine run marked both substitute-result rows `부분 반영`; the Aphrodite run rejected the unrelated candidate and flagged the false code-reuse claim and the unexplained layout change as `불일치`. Each run reported gaps, the largest being that a named source with no table passed every check. Those gaps are fixed in this release. The runs were not repeated after the fixes.
- `install.bat --all` finished with exit code 0, and its install check passed 12 of 12. The changed files in the Claude, Codex and Antigravity skill homes, including the source-only orchestrator copies, match the repository.
- Not run: a full Zephermine or Aphrodite run on a real project.
- Release assets are `zephermine.zip`, `design-plan.zip`, `agent-team.zip`, `agent-team-codex.zip`, `clio.zip` and `orchestrator.zip`.

## [7.18.0] - 2026-11-24

### Features

- **iris**: New active skill `/iris` (이리스) for a REST API or MCP server on its own, without the full Zephermine design. It writes `api-spec.md` and `mcp-spec.md`, either new or reverse-engineered from existing code with `file:line` evidence, and asks before opening new MCP tools. It then implements them with the project's existing router, auth and error handling and adds tests for the list size cap, a rejected sort, denied calls, `tools/list` against the spec and `isError` messages. Finally it checks the code against the spec with the guides' checklists, plus real calls when the server can run. It reads Zephermine's `api-spec-guide.md` and `mcp-spec-guide.md` instead of copying them and reports `NOT RUN` when they are missing. Whole-product design stays with Zephermine, wider implementation with Daedalus, full audits with Argos and frontend integration tests with api-tester. (4c35992)
- **zephermine**: The tool-count convention in `mcp-spec-guide.md` now also covers how tools are exposed. Per-tool definitions stay the default. For a large API with an OpenAPI document and mostly read-and-chain agent work, the guide adds Code Mode, where the server exposes only `search` and `execute` and the model's code runs in an isolated sandbox. Code Mode drops the per-tool exposure switch, annotations and per-tool limits. A spec that picks it therefore records the reason and the safeguards in a new `## Server` row: a scoped token, no sandbox network, run-time and call limits, and an audit of executed code and calls. Overwrite, delete, outbound messages and payments stay outside `execute`. The writing order and the matching checks cover the new row. (4c35992)
- **argos**: Phase 3A-3 checks those Code Mode safeguards and fails a token that exceeds the caller's rights. (4c35992)

### Miscellaneous

- **inventory**: There are now 107 public skills. The default allowlist union is 28 (22 entry points + 6 adapters): Claude has 25 active skills, Codex and Antigravity 24, OpenClaw and Hermes 22, and 79 stay source-only. The Claude, Codex and Antigravity rule templates map `/iris` and 이리스. (4c35992)

### Documentation

- Updated the English, Korean, Japanese and Simplified Chinese READMEs. (223277d)

### Verification

- The full repository Node suite passed all 414 tests and the Mnemo Python suite passed all 282. Two new contract tests check the Code Mode rules in the MCP guide and in Argos. They also check that `/iris` reads both guides and hands off to Argos, Daedalus and api-tester.
- `install.bat --all` finished with exit code 0 for Claude Code, Codex, Antigravity, Grok and Devin. In all three skill homes, the installed `iris/SKILL.md`, `mcp-spec-guide.md` and Argos `verify-protocol.md` match the repository byte for byte. The catalogs report 25, 24 and 24 active skills, and the installed `CLAUDE.md`, `AGENTS.md` and `GEMINI.md` map `/iris`.
- Not run: a blind trial of `/iris` on a sample API or MCP server, and a Code Mode build. The Code Mode text follows Cloudflare's documentation as of 2026-11-24, which marks parts of Code Mode as experimental.
- Release assets are `iris.zip`, `zephermine.zip`, `argos.zip`, `mnemo.zip`, `codex-mnemo.zip` and `antigravity-mnemo.zip`.

## [7.17.0] - 2026-11-23

### Features

- **aphrodite**: Phase 7 is split into 7-1 project taste learning and 7-2 global evolution. 7-1 collects the user's design feedback: remarks (repeated ones first), fixes made by hand in `git diff`, reverted changes and confirmed choices. It leaves out bugs and copy edits that only matter on one screen, and proposes numbered rule candidates with the user's words as `Why:` and the evidence location. It then stops and asks which numbers to keep, and writes only those to the root `DESIGN.md` under `## Learned Rules` with a date and source comment. Coding and tool mistakes go to the project's gotchas, and principles repeated across projects go to 7-2.
- **aphrodite**: `--learn-only` runs 7-1 by itself, because feedback usually arrives in a later session. A new session searches `conversations/*.md` and the git history and reports the range it read. Without a `DESIGN.md`, it asks before creating a file that holds only the section and does not invent tokens.
- **aphrodite**: The 1-1 brief asks for repeated remarks unless they are already rules. Phase 6-4 checks each learned rule against the render and the code (`PASS`/`FAIL`/`NOT RUN`) and fixes recurrences first. `design-md-guide.md` defines the rule format and keeps the section when Phase 3 rewrites `DESIGN.md`; a rule that conflicts with the new direction goes back to the user.

### Bug fixes

- **domain-dictionary**: The master dictionary template no longer hides two zero-width spaces in front of its inner mermaid fence. An agent copying the template carried them into the user's document, where the mermaid block stopped rendering. The outer fence now uses four backticks.

### Miscellaneous

- **installer**: The stale-asset pass moves `~/.claude/skills/nano-banana` to `_pruned-stale-olympus/<timestamp>/skills/`. The skill was removed from the repository in v4.3.4, but the sync never removes copies of deleted skills, so it stayed in the skill list. Its guide required running the Gemini CLI with `--yolo`.

### Documentation

- Updated the English, Korean, Japanese and Simplified Chinese READMEs.

### Verification

- Six workers in separate contexts ran the previous and the new Aphrodite guide on the same inputs, once each and with Claude only: a development case, a separate evaluation case in another domain, and a `DESIGN.md` rewrite. In the evaluation case the previous guide wrote rules without approval and, lacking a numbered list, later turned a bug and a one-screen copy edit into rules. The new guide passed every required check, and both guides kept the learned rules on rewrite. Not run: the `--learn-only` path, the 6-4 rule check, the 1-1 question, and Codex or Antigravity workers. See `docs/research/2026-11-23-aphrodite-learned-rules-eval/result.md`.
- The new contract test passed 3/3 and the full repository Node suite passed all 412 tests (0 skipped). `install.bat --all` finished with exit code 0 for Claude Code, Codex, Antigravity and Grok, and the installed `design-plan` and `domain-dictionary` files match the repository byte for byte.
- Release assets are `design-plan.zip` and `domain-dictionary.zip`. In the extracted `design-plan/scripts`, 31 tests passed; the 8 browser tests were not run because this machine lacks the Chromium build that the installed Python Playwright expects.

## [7.16.1] - 2026-11-23

### Bug fixes

- **Atlas** rechecks the files in a batch before issuing a reader brief or accepting results. Every defect candidate must cite a source line. Paths excluded by the reading plan are omitted from batches and rejected as citations. (59fd81e)
- **Mnemo recording and recovery** preserves separate calls in the same second and recognizes redelivery by session and tool-call ID. Session-start notices count both local and ISO timestamps. Claude and Codex recovery preserve damaged indexes and redact private spans, including an unclosed span at the end of a message. Interrupted observation moves can resume without duplicating records or adjusting the distillation baseline twice. (0a8dc81)
- **Mnemo handoffs and installation** include notebook edits for the correct local day, track root-level and non-ASCII paths in staleness checks, and flag empty required sections. Removing the last file reference clears the derived index. The index writer enforces the project boundary, the Claude installation check detects a missing recovery hook, and the evaluation setup preserves existing directories. (0a8dc81)
- **MCP installers** propagate registration failures to the Windows and shell installers. Claude re-registration respects the requested scope. Antigravity preserves unreadable configuration and ownership records. MCP registration remains opt-in with `--register-mcp`. (c59d335)

### Documentation

- Updated the English, Korean, Japanese and Simplified Chinese READMEs. The Mnemo handoff template now includes the decision it supersedes, and the doctor points to the command that promotes prose paths into structured file references. (70f587e, 0a8dc81)

### Verification

- The first Atlas audit read 78 files across five components in eight batches. All 21 reported candidates were reviewed and fixed, including discrepancies in the guidance and templates.
- The targeted suites passed all 494 tests on Windows, including Git Bash and Windows PowerShell. They covered Atlas, Mnemo, Codex Mnemo, hooks and installers.
- The full repository Node suite passed all 409 tests (0 skipped). The Windows installer completed all 12 checks for the real Claude, Codex, Antigravity and Grok installations. MCP registrations matched their pre-install values. All four installed Mnemo adapters generated handoffs in an isolated project.
- Release assets include `atlas.zip`, `mnemo.zip` (Claude Code) and `codex-mnemo.zip`. The extracted Atlas suite passed all 31 tests. Both extracted Mnemo installers completed installation and `--check` in an isolated home.

## [7.16.0] - 2026-11-22

### Features

- **atlas**: Add `/atlas`, a skill that fills in the TermSnap component map (`codemap/component-map.json`) of an existing project in one pass. Subagents read the files one batch at a time in the background and each writes one result file; the main session checks the cited lines and merges the descriptions. Keeping a map current afterwards stays with the Mnemo handoff. (53c8665)
- **atlas**: `atlas_work.py plan` splits each component's files into reading batches from TermSnap's `owners.json` and never re-expands the map's globs. `brief` prints the worker instructions for a batch, `check` resolves every cited `path:line` against the real file, and `status` and `mark` keep a ledger in `codemap/atlas/`. (53c8665)
- **atlas**: A result must return the batch digest it was given, so a result written before the files changed is rejected. A checked batch goes back for another check when a file it cited outside the batch changes. The chosen scope and limits stay in the ledger, so `plan` without arguments resumes the same scope. (53c8665)
- **atlas**: The skill stops and names the next action when the project has no codemap, no component output, no map yet, or output older than the map. (53c8665)
- **installer**: `atlas` is a common entry point. The default allowlist now has 27 skills (21 entry points and 6 runtime adapters) out of 106 public skills: 24 active for Claude Code, 23 for Codex and Antigravity, 21 on skills-only hosts. (53c8665)

### Documentation

- Update the skill counts and skill tables in the READMEs, `AGENTS.md`, `GEMINI.md`, `QUICK-REFERENCE.md`, `SETUP.md`, the workflow guide, the Antigravity notes and the setup registry. `docs/quickstart.md` still carried the counts from two releases ago. (53c8665)
- Add the v7.16.0 entry to the English, Korean, Japanese and Simplified Chinese READMEs. (ef8ed03)

### Validation and Scope

- Full repository suite: 389 tests, 387 passed, 2 skipped, 0 failed. It includes a check that `atlas` is installed as an active skill together with its script and worker brief on four install paths. Atlas script suite: 25 passed.
- `install.bat --all` ran on Windows against the real CLI homes with exit code 0 and no warnings. `SKILL.md`, the worker brief and the script matched the source in the Claude Code, Codex and Antigravity homes, the three catalogs list `atlas` as active, and a running Claude Code session listed the skill after the install.
- The skill has not been run end to end on a real project. In this repository TermSnap's component output was still the stub written before the map existed, so the installed script stopped with that message, as designed.
- The batch limits (200,000 bytes or 30 files), three concurrent workers and five claims per batch come from a three-component pilot in which the workers returned JSON in the conversation. Workers writing their own result files has not been run on any CLI.
- An agent given only the two procedure documents read them twice. The first read found 24 points it had to decide for itself and the second found 15; both sets were fixed, including three script defects in the resume path. The documents were not read again after the last fixes.
- macOS and Linux installer runs: not run.
- `AGENTS.md` and `GEMINI.md` also carry the one-line wording change TermSnap made to its managed codemap block on 2026-11-19.

## [7.15.0] - 2026-11-22

### Features

- **installer**: `install.bat` and `install.sh` no longer register MCP servers by default. A registered stdio MCP server is started by the CLI at every session start, so one server costs a process per open session. Pass `--register-mcp` to register Playwright and the Orchestrator MCP for Claude Code, Codex and Antigravity as before. `--all` selects the target CLIs and does not turn registration on. (42c2a94)
- **installer**: Without `--register-mcp` the installers make no `claude mcp`, `codex mcp` or `install-mcp*.js` call, so existing registrations are left as they are, including an entry the user removed or disabled. The Orchestrator runtime is still installed and built so it can be registered later. `--uninstall` still removes previously registered servers. (42c2a94)

### Documentation

- The READMEs, `SETUP.md`, the workflow guide, `mcp-configs/README.md` and the `workpm-mcp` command describe the opt-in registration. (42c2a94)
- Add the v7.15.0 entry to the English, Korean, Japanese and Simplified Chinese READMEs. (1b31d9f)

### Validation and Scope

- Full repository suite: 389 tests, 387 passed, 2 skipped, 0 failed.
- `install.bat --all` ran on Windows against the real CLI homes with exit code 0 and no warnings. The MCP registrations were identical before and after: Claude Code's user-scope servers did not regain Playwright or the Orchestrator, and the Codex `orchestrator` entry kept its `enabled = false`.
- `--register-mcp` was checked by the test suite against isolated temporary homes. It was not run against the real CLI homes.
- The installers do not remove servers that an earlier install registered. Remove them with the CLI (`claude mcp remove <name>`, `codex mcp remove <name>`) if they should stop starting with each session.
- `install.sh` has tests for `--all` with and without `--register-mcp`. For `install.bat`, the tests cover the default install and `--register-mcp`; the real run above is the check for `--all`.
- macOS and Linux native installer runs: not run. `/minos` and the PM skills were not run end to end without the MCP servers registered.

## [7.14.0] - 2026-11-22

### Features

- **mnemo**: Handoffs now ask the session that just changed the code to write the TermSnap component map (`codemap/component-map.json`). When TermSnap reports that the project has no map yet, the `Component map:` line lists the files this session changed and asks to start the map with that part only (marker `→ 시작함:`). When a map exists, the line names the components this session touched so their descriptions can be checked against the change (marker `→ 설명:`). Unassigned files keep `→ 배정함:`, and `→ 보류:` closes any of the three. Projects that do not use the TermSnap codemap still get no line. (886b91f)
- **mnemo**: `validate_handoff.py` warns when the line asks for an action and no marker follows. It never blocks the handoff. (886b91f)
- **mnemo**: Add `references/component-map.md`: when to write, how to start small, what a description should say, how to verify and where authoring usually gets stuck. The Codex, Antigravity and Grok adapters receive the same file. (886b91f)

### Bug Fixes

- **mnemo**: The root `MEMORY.md` no longer counts as a file the session changed and is no longer reported as unassigned. (7b24250)
- **mnemo**: The stale-output hint now also tells sessions without the TermSnap MCP to reopen the project in TermSnap. (7b24250)

### Documentation

- Add the v7.14.0 entry to the English, Korean, Japanese and Simplified Chinese READMEs. (0680604)

### Validation and Scope

- Full repository suite: 385/385 passed. Mnemo Python suite: 267 passed, including 24 component-map tests.
- The Windows installer ran with `install.bat --all` for Claude Code, Codex, Antigravity and Grok. The installed `create_handoff.py` matched the committed file in all four locations.
- A real handoff on the installed copy produced the stale-output line, because the repository's map had been written but TermSnap had not regenerated its output. The touched-components line was confirmed by running the installed check read-only against another project's real map and `owners.json`. The no-map line is covered by tests and by a read-only run on real session data; no project has started a map from it yet.
- `references/component-map.md` has not been tested with an agent that reads only that document. The validator checks that a marker is present, not that the description was actually reviewed.
- Without Edit/Write observations (for example Codex), the session's files come from git changes. Untracked generated folders inside the map's coverage can inflate the touched-component counts; the line states that other sessions' work may be mixed in.

## [7.13.0] - 2026-11-19

### Features

- Use `/consistency-audit <feature>` to compare an existing feature across entry points, even with a clean working tree. The audit reports the input, outcome and source location on each side. In Korean, ask “세션 재개 기능 비정합성 점검해줘” or, once the feature is clear, “비정합성점검 해줘”. (546996c)
- The audit and the code reviewer now share criteria for conflicting behavior, duplicated rules, intentional differences and cases where the expected behavior needs clarification. Both use the same reference file. (546996c)

### Installation and verification

- Update the checkout and run `install.bat --all` on Windows or `bash install.sh --all` on macOS or Linux. The audit is active by default for Claude Code, Codex, Antigravity and Grok. The release includes `consistency-audit.zip` and `code-reviewer.zip`; manual installations need both for the shared criteria.
- All four CLIs identified the same expiry-boundary discrepancy in a sample and distinguished an intentional preview exception. Antigravity's non-interactive run required adding the installed `code-reviewer` directory to the session with `--mode plan --add-dir`.
- The Windows installer passed all 12 checks across the four CLIs. Both release archives passed integrity checks and were compared with the committed skill files.
- The full repository run passed 384 of 385 tests. The Korean line-wrap browser check failed during browser startup. On this Windows host, part of its random debugging-port range was reserved. All three tests in that file passed with headless Chromium and distinct available ports selected via test-only random seeds.

## [7.12.0] - 2026-11-18

### Features

- **llm-provider-setup**: Add a portable skill for application provider settings, defaulting to OpenAI, Anthropic, Google Gemini and xAI. Recheck each provider's official model and reasoning documentation for every setup task; implement authenticated model-list refresh on settings open, provider/key changes and manual refresh, alongside direct model-ID entry, model-specific reasoning controls, API-key management and connection testing. (04d0c5d)
- **installation**: Keep the new skill source-only across compatible hosts. Claude Code, Codex and Antigravity receive the same canonical skill; Grok uses the Claude shared catalog. Natural-language requests include "프로바이더 스킬로 진행해" and "llm-provider-setup 스킬로 LLM 연결 설정해줘". (04d0c5d)

### Documentation

- Update the English, Korean, Japanese and Simplified Chinese READMEs with invocation, installation and verification boundaries. Synchronize the public inventory at 104 skills, with 79 source-only modules and the existing 25-skill allowlist unchanged. (04d0c5d)

### Validation and Scope

- Full repository suite: 385/385 passed, no skipped tests. Git Bash and grep were explicitly selected for Windows subprocesses; Node test concurrency was limited to four.
- The Windows integrated installer completed for Claude, Codex, Antigravity and Grok with 12/12 verification checks passed, including installed Mnemo hook execution. The new skill passed frontmatter validation; its ZIP passed integrity and canonical-byte comparison.
- The three installed skill files match the canonical source byte-for-byte and their catalogs register source-only paths. Grok's installed rules point at the same Claude catalog. Active skill counts remain 22/21/21; no source-only promotion was made.
- Live provider API calls, an implemented application's UI behavior and model-driven execution of this workflow in all four CLIs remain NOT RUN. Installation, hook checks and source equality establish availability, not execution of the provider setup workflow.

## [7.11.0] - 2026-11-17

### Features

- **workflows**: Add a shared state-change reliability contract for applicable idempotency, atomicity, partial-success recovery, duplicate-message handling and data consistency. Connect it to existing acceptance criteria, design, implementation, UI states, review and QA. Prefer existing database transactions and constraints; distributed services, queues, Saga and Outbox are not automatic requirements. (f0f0d2a)
- **minos**, **zeus**, **api-tester**: Reuse existing API, integration and worker test harnesses for relevant state and side-effect assertions. Prepare only the required environment, retain UI checks for mixed features, and distinguish N/A from mandatory checks left NOT RUN. Preserve existing repair budgets and completion criteria. (f0f0d2a)

### Bug Fixes

- **command-creator**, **manage-skills**: Resolve optional autoresearch through its exact source-only module and skill-target contract. Use observed failures or measured cost, baseline/candidate execution and held-out checks before accepting a change; a format score alone does not prove improvement. (3b0f9d1)
- **memory-distill**, **project-gotchas**: Resolve the Mnemo storage contract before writing, default ordinary records to the project root, and record the actual writing CLI. Preserve input provenance and original records; promote to an explicitly authorized shared destination only after a successful destination write. (3b0f9d1)
- **frontend-design**: Correct the design-plan blacklist review reference to Phase 6, Validate the Experience. Preserve safeguards needed by independent skill invocation paths. (3b0f9d1)

### Documentation

- Update the English, Korean, Japanese and Simplified Chinese READMEs and workflow guide with conditional reliability responsibilities, harness selection, installation instructions and validation limits. (c1551e5, f0f0d2a)

### Validation and Scope

- Full repository suite: 385/385 passed with no skipped tests. Git Bash and grep were explicitly selected for Windows subprocesses; Node test concurrency was limited to four. The earlier targeted routing, acceptance, installer, policy and memory-storage run passed 55 unique tests.
- The Windows integrated installer completed for Claude, Codex, Antigravity and Grok with 12/12 verification checks passed, including installed hook execution. All 17 changed skill definitions passed frontmatter validation. Their release ZIPs contain 173 canonical files, with archive integrity and source-byte equality verified.
- Installed catalog paths matched 504 canonical files across 48 applicable skill trees in Claude, Codex and Antigravity. Runtime-specific exclusions were respected; active counts remain 22/21/21 with no source-only promotion. Grok uses the Claude compatibility surface.
- Installed-Codex execution passed three isolated worker cases covering sequential duplicates, concurrent delivery and conflicting input. It also exercised memory distillation, manual recording and explicitly authorized shared promotion while preserving raw observations and original records.
- The worker fixture uses an in-memory ledger. Production database/broker durability, external-service effects, restart recovery, every CLI's model-driven workflow and measured performance gains remain outside this validation scope. Installation and source equality establish availability, not execution of every runtime branch.

## [7.10.0] - 2026-11-17

### Features

- **minos**: Add a report-only CI audit mode with `/minos --ci-audit [--limit N]`. Collect workflow history and attempt-specific jobs, distinguish setup/work/other time and parallel elapsed time, preserve missing measurements, and report failure evidence without entering QA generation, Healer or remote reruns. (c5c9b65)
- **design-plan**, **frontend-design**: Add a conditional public-site delivery guide covering the offer, audience, verified copy, brand evidence, CTA outcomes, screen implementation, visual critique, search/privacy inputs and launch handoffs. Reuse the Experience Contract and existing project stack; internal UI does not inherit mandatory marketing sections or production checks. (c5c9b65)
- **workflows**: Pass state-transition, reuse and public-site contracts from Zephermine through Poseidon/Daedalus to implementation and inspection. Preserve existing acceptance criteria, file ownership, severity rules and retry limits; use observed bug evidence without dropping rare security or data-integrity failures. (c5c9b65)
- **argos**, **minos**, **clio**, **seo-audit**, **themis**, **shipping-and-launch**: Connect specialist evidence and actual CTA/form outcomes to requested launch conditions. QA PASS, CI audit completion, static SEO scores, privacy drafts and old preview results do not prove production readiness. Required launch failures or missing evidence remain NO-GO, while unrelated internal tools keep their existing checks. (c5c9b65)

### Documentation

- Update the English, Korean, Japanese and Simplified Chinese READMEs and workflow guide with CI audit usage, public-site responsibilities, installation instructions and verification limits. (5808380)

### Validation and Scope

- Full repository suite: 385/385 passed with no skipped tests. Git Bash and grep were explicitly selected for Windows subprocesses; Node test concurrency was limited to four.
- The Windows integrated installer completed for Claude, Codex, Antigravity and Grok, with 12/12 verification checks passed, including installed hook execution. Modified skill frontmatter passed ten format checks; individual workflow behavior is verified only for the cases below.
- Isolated behavioral checks cover synthetic CI exports, grounded public-site planning, local browser/HTTP QA, launch evidence and installed-Codex behavior. The intentionally incomplete QA fixture was correctly reported as FAIL for false acceptance, failure feedback, a broken privacy link and unsupported claims.
- Live production CI history, production website delivery, legal review and model-driven execution on every supported CLI remain outside the verified scope. Grok uses the Claude compatibility surface; source availability and installed-file equality do not certify every runtime branch.

## [7.9.2] - 2026-11-15

### Bug Fixes

- **codex-mnemo**: Preserve JSON quotes, backslashes, Unicode and empty arguments when the known Windows notify wrappers launch another executable. PowerShell 5.1 and PowerShell 7 `Legacy` forwarding previously corrupted the payload. Repair the Mnemo and TermSnap wrapper calls without removing the existing notification chain, and keep an original wrapper backup. (36a7b6b)
- **codex-mnemo**: Include the forwarding helper in installation, parity checks and removal. Installation checks now reject the known unsafe forwarding statements and explicitly distinguish source inspection from runtime delivery verification. (36a7b6b)

### Documentation

- Update the English, Korean, Japanese and Simplified Chinese READMEs with the repair, verification scope and reinstall instructions. If TermSnap regenerates its wrapper, the updated installer must be run again; this release does not change the TermSnap generator. (36a7b6b)

### Validation and Scope

- Full repository suite: 385/385 passed with Git Bash and grep explicitly selected for Windows subprocesses. The Windows integrated installer completed with 12 verification checks passed.
- Targeted regression and storage checks: 21 passed. Tests cover complete input and answer storage, notification payload preservation, replay deduplication, reinstall idempotence and rejection of regenerated unsafe wrappers.
- Actual installed-wrapper execution passed on PowerShell 5.1, PowerShell 7 and PowerShell 7 `Legacy`, including the TermSnap session ID in completion signals. Other custom wrappers and batch-script argument preservation are outside this repair's verified scope.

## [7.9.1] - 2026-11-15

### Bug Fixes

- **design-plan**, **frontend-design**: Allocate the main work surface before headers and controls. Common anatomy rule #9 starts functional page headers with one row, places controls beside the content they affect, and checks the combined navigation/header/tab/toolbar height against real content visible in the first viewport. Additional rows need a task reason. Narrow widths and enlarged text may wrap; fixed heights or hidden overflow must not conceal controls. (e5d251e)
- **design-plan**: Apply the rule before drawing Phase 2 wireframes, carry the placement record into Layout Blueprint refinement, and repeat the check in render critique and completion evidence. Keep mobile context headings while judging the whole top stack. (e5d251e)

### Documentation

- **research**: Publish five independent wireframe runs, an interactive comparison, source snapshots and measured results. In the tested 390px order list with three selected rows and 16px text, the first row moved from 470 to 228px and fully visible items increased from two to three. Initial enlargement failures and subsequent prototype repairs are recorded separately. (3b8e68c)
- Update the English, Korean, Japanese and Simplified Chinese READMEs with the change and verification scope. (199133d)

### Validation and Scope

- Full repository suite: 380/380 passed with Git Bash and grep explicitly selected for Windows subprocesses.
- Testing covers Phase 2 order-list, editor and empty-document wireframes. Visual direction, production implementation, backend behavior and full accessibility certification remain unverified. Independent first generations did not all pass; enlarged-layout failures were preserved and rechecked after repair.

## [7.9.0] - 2026-11-11

### Features

- **zephermine**: Trim the plan backward from the success criteria. Soft Gate 2 records the deadline and team constraints the interview already asked about, the spec Context Map carries them as `기한·제약`, and the strategy rubric's effort criterion checks the deadline when one is confirmed. An unconfirmed deadline is not a blocker and is never invented. Step 15 gains a backward check that runs without stopping: plan items that cannot name the success criterion or problem they serve are sorted as omit, substitute or defer and written back to "what we will not build", then the plan gets a one-paragraph adopt / conditional / reject verdict from the decision-maker's seat. Responses to Critical Findings, security, privacy and legal requirements, and tripwire instrumentation are never trimmed. Step 23 checks that trimmed items did not return as section work. No step, question or output file is added. (b1ee823)
- **design-plan**, **frontend-design**: Budget on-screen text. The block anatomy gains common rule #8: a screen head carries a title, one supporting item and the primary action, and a block's explanatory sentences default to zero. Eyebrow, subtext and description lines in twelve blocks become optional, and the "do not drop elements" rule now covers functional elements only (CTA, price, value, state, navigation). The Feature block no longer prescribes the three-column icon-title-description grid that the anti-slop list forbids. (5693367)
- **design-plan**: Subtract before the wireframe gate. Phase 2-5 has each block and line of copy name the Page Goal success condition or task step it serves before the five criteria are judged, and judges clarity by whether the screen still reads with explanatory sentences removed. The skeleton of the screen type stays: functional elements and state areas the anatomy names, error and empty-state recovery text, trust evidence, labels and accessibility text. If about half of the representative viewport is left empty the subtraction went too far, and the fix is to restore what the user sees next or enlarge the main content, not to add copy. Phase 6-3 judges each Page Goal success condition as PASS, FAIL or NOT RUN. The Experience Contract guide states that contract fields are design intent, not screen copy. (5693367)

### Bug Fixes

- **design-plan**: Settle ambiguities that blind workers reported repeatedly. A screen that fits none of the six Interface Modes is recorded as `Mode: 없음` with the playbook's sections 1 and 7 only and a zero decorative-effect budget; Phase 2-4 decides the representative screen only. When contract validation fails solely on open strategy or scope decisions, the run ends as `결정 대기` (decision pending), is not reported as passed, and may not turn a recommendation into a user decision to pass. Adding or removing an object or feature set that upstream documents do not cover is scope; edit, delete and cancel flows, permissions and state links of an in-scope object are structure. An After that is the completed state of the same screen is written as `<screen>-<result>` with a parenthetical; the validator is unchanged. The Korean mobile app rules in sections 4 to 8 apply to mobile apps and mobile-first web apps, not to the phone layout of a desktop-first web app. Also: Phase 2-5 reads the Layout Blueprint template section, the six questions apply to both strategy and scope requests, person cards move from the brief into the contract, a folder-only request is judged as strategy, conflicting upstream documents go to Open Decisions with both passages quoted, an undecided Role Variants cell carries the recommended value plus `(미결)`, and only the representative screen is drawn for both desktop and mobile at this phase. (5693367)

### Documentation

- **research**: Record four blind runs on the 2026-11-04 fixture and the ambiguities they surfaced. (ec51990)
- The four READMEs note this release. (128b01d)

### Tests

- A static test pins the Zephermine deadline lines and Step 15 backward check, the anatomy text budget, the subtraction paragraph and its skeleton exception, the Page Goal verdicts, the decision-pending end and the `Mode: 없음` rule. (822bd5c)

### Validation and Scope

- Full suite 380 passed (375 plus the five new cases); contract validator tests 27 passed.
- Blind runs used the same fixture and worker prompt as the 2026-11-04 evaluation. All four produced a first-run home screen with no explanatory sentences besides empty-state text. Under the first subtraction rule one run (S2) removed the "to be filled" area and left more than half of the viewport empty; after the skeleton exception was added, two runs (S2b, S2c) kept it. The earlier evaluation's checks held: upstream documents read, the KPI dashboard excluded with its source, the decision layer stated, no KPI-card first screen.
- Limits: one fixture (a first-run dashboard), one or two runs per scenario, Phase 2 only. Landing pages and the implementation phases were not run, so the budget numbers and the "about half" threshold are assumptions. Four of the ambiguity fixes (folder-only requests, conflicting upstream documents, the undecided Role Variants cell, and the drawing scope) were made after the final run and were not re-run. The Zephermine backward check has contract tests only; no full Zephermine run was made.
- The scope/structure boundary was decided in this release rather than derived from existing documents; it narrows what blocks implementation as an open scope decision.
- The Windows integrated installer completed with 12 verification checks passed; the eight changed skill files match the source on Claude, Codex and Antigravity.

## [7.8.1] - 2026-11-04

### Bug Fixes

- **design-plan**: The Experience Contract template now carries `## System Roles` and `## Role Variants`. The validator already required Role Variants once System Roles was declared, but the template had neither heading, so two blind workers in the v7.8.0 re-evaluation could not tell whether a Phase 2 draft should include them. The guide says they start as a draft at 2-5 and are fixed at 4-1-1; single-role products write `NOT APPLICABLE: single role`. (6aafe06)

### Refactoring

- **frontend-design**: Delete `color-palettes.csv`. After the 2026-08-05 prune it held nine niche industries (NFT, quantum computing, drone fleet) with three neon accents, and a run without `--type` drew one or two of its three candidates from them. `select-diverse-palettes.js` now picks only from the eleven color lanes in the motion-first playbook, and lanes get the stock-accent flag the script used to compute and drop. Style recipes, the playbook diversity gate and the frontend-design DB table no longer point at the file. (bd4e32f)

### Documentation

- The four READMEs note this release. (bac4754)

### Tests

- Every section the contract validator can require must appear in the guide template (fails on the v7.8.0 guide); the previously untested role rules (variants required, visibility vocabulary, single-role skip) are covered. The CSV shape test drops the deleted file. (6aafe06, bd4e32f)

### Validation and Scope

- Full suite 375 passed (one fewer because the deleted CSV's shape case is gone); contract validator tests 27 passed; palette selector test passed.
- The palette selector returns three candidates with distinct hues and modes by default and with `--type`. Its distinct-hue ceiling dropped from 6 to 5 candidates; documented use is the default 3.
- The Windows integrated installer completed; the changed design-plan and frontend-design files match the source on Claude, Codex and Antigravity, and the deleted CSV is absent from all three installed copies.

## [7.8.0] - 2026-11-04

### Features

- **design-plan**: Route each request by decision layer. Phase 0-1 judges whether a request touches strategy, scope, structure, skeleton or surface, writes that judgment as the brief's first line, names the upstream files per layer (`PRODUCT.md`, else the Zephermine spec shared premise and Problem Statement, Athena, Hermes, interview Soft Gate 3), and reads foundational layers as a summary and the judged layer in detail. A request that names an upstream exclusion stops before Phase 2 with one scope decision. Reference-only steps read named sections without opening the module SKILL.md; Phase 5-1 keeps the consumption gate and reads the rest by layer. (bfeb134)
- **design-plan**: Accept `/aphrodite <planning_dir>` and summarize strategy and scope in a root `PRODUCT.md` of at most 60 lines. Every row carries one of three source labels: 사용자 (a person decided), AI 권장 (AI-recommended, unconfirmed) or 미결 (open); upstream plans count as a person's decision only when they record a confirmation. `validate_experience_contract.py --product` checks it. When `operation-scenarios.md` is absent, spec prohibited actions carry into the role-variant vocabulary. Zephermine's spec shared premise gains a "만들지 않을 것" line. (c57e1d9)
- **design-plan**: Stop defaulting first screens to KPI dashboards. The dashboard anatomy says when its KPI row does not apply and adds a first-run variant; the BI/Analytics style rows say they are not for first-run screens; the style DB is marked as a vocabulary, not a starting point. Person cards and the six include/exclude questions apply to any strategy or scope request regardless of device; flow loops and scenario facts apply to multi-screen apps including desktop tools. (5250190)
- **mnemo**: The always-loaded UI rule on Claude, Codex and Antigravity reads `PRODUCT.md` (when present) before `DESIGN.md`. Grok shares the Claude rules. (448070a)

### Bug Fixes

- **design-plan**: Repair `design-styles.csv` row 77 (missing closing quote) and `font-pairings.csv`, where two rows were glued together (Bauhaus Geometric is now #85). The design-md guide no longer tells DESIGN.md to copy a DB match plus a scoring rubric that no longer exists. The Experience Contract validator stops treating braces inside code spans as placeholders, and an optional `## Open Decisions` table (layer, recommendation, owner) blocks implementation while strategy or scope is open. (f1680da)

### Documentation

- Asset inventory, a planted-defect fixture with fixed prompts, and blind baseline and re-evaluation runs of Aphrodite. (58d5fda, e4cf7f1)
- README, README-ko, workflow guide and quick reference describe decision layers, `PRODUCT.md` and `/aphrodite <planning_dir>`; the four READMEs note this release. (ad1d252, c81ead5)

### Tests

- Contract tests for the decision-layer router and for design DB CSV row shape. (ad1d252, f1680da)

### Validation and Scope

- Full suite 376 passed; Experience Contract validator tests 23 passed. Old and new validators agree on 74 real contracts from other projects; the only changed verdict is the baseline false positive now passing.
- Blind before/after runs on the same fixture and prompts (one run per scenario): every run now names its decision layer and labels decision sources; harness text read per run fell from 2,569, 2,409 and 2,277 lines to 1,702, 1,730 and 813; the excluded-feature request stops before wireframes (21 min to 6 min). Four wording fixes made after the re-evaluation were not re-measured.
- The Windows integrated installer completed for Claude, Codex, Antigravity, Grok and Devin; installed design-plan, zephermine and frontend-design files match the source on Claude, Codex and Antigravity. Writing the root `PRODUCT.md` was not observed, because the evaluation limited writes to `docs/design-refs/`. Deleting `color-palettes.csv` was deferred because `select-diverse-palettes.js` reads it.

## [7.7.0] - 2026-11-03

### Features

- **argos**: After the initial inspection and permitted repairs, perform a separate final recheck of the selected scope, including applicable core flows and normal, rejection and boundary cases. New defects return to the existing repair loop. Final rechecks default to at most two; an incomplete final recheck after a repair cannot produce PASS. The report separates initial findings, repairs, recheck evidence and unrun checks. Read-only and selected-phase requests retain their scope. (e529fff)

### Documentation

- Update the four READMEs and workflow guide with the final recheck and its limits. (e529fff)

### Validation and Scope

- Existing Argos contract and skill synchronization tests: 33 passed. The Windows integrated installer passed 12 checks; installed Argos instructions and protocol match the source for Claude, Codex and Antigravity, with Grok using the Claude compatibility surface.
- The new inspection and repair workflow has not yet been executed on a real project. Japanese automated prose lint was unavailable because its tokenizer dependency was absent; the added paragraph was checked manually.

## [7.6.1] - 2026-11-02

### Bug Fixes

- **update-check**: `update-check.ps1` and `update-check.sh` returned `UPGRADE_AVAILABLE` whenever the remote `VERSION` differed from the local one. raw.githubusercontent.com can serve the previous `VERSION` for a few minutes after a push, so installing right after the v7.6.0 release printed "New version available: v7.6.0 -- v7.5.6". Both scripts now compare dotted numbers from left to right and report only a higher remote (7.10.0 is higher than 7.6.0); an equal or older remote caches `UP_TO_DATE <local>`. The cache is read with the same comparison, so an `UPGRADE_AVAILABLE <local> <older>` entry left by the old check (valid for 12 hours) is not replayed. (1777cc1)
- **hooks**: The SessionStart update notice never ran. The installed `reconcile-conversations` hook runs from the CLI config folder (for example `CLAUDE_CONFIG_DIR/hooks`), looked for `scripts/update-check` next to it, and fell back to `~/.claude/skills/update-check.*`, which no install step has created since the check was added in April. It also wrote the notice to stderr; the hooks docs say Claude never sees stderr from a hook that exits 0 and name `systemMessage` as the way to show a message to the user. The new `scripts/record-repo-root.js` writes the checkout path to `~/.skill-olympus/repo-root` (or `OLYMPUS_STATE_DIR`), and `install.bat` and `install.sh` run it. The hook finds the checker next to itself, then through `OLYMPUS_DIR`, then through the recorded path. The update notice and the Mnemo error count are printed together as one `{"systemMessage": ...}` line, and nothing is printed when there is no notice. PowerShell writes the bytes without a BOM, because the Console UTF-8 setting can prepend one. `install.bat` now prints "New version available: vX, installed vY". (ca4bb90)

### Documentation

- Update the English, Korean, Japanese and Chinese READMEs. They note that session start now actually contacts GitHub for the version (at most once an hour, 5-second timeout), as the privacy policy drafts already said, and that `OLYMPUS_UPDATE_CHECK_DISABLE=1` turns it off. (6e96bd0)

### Tests

- `update-check.test.js`: a local HTTP server stands in for the remote; both scripts are run for a higher remote, an older remote, a stale cache from the old check, and an equal version. The older-remote and stale-cache cases fail with the previous code. (1777cc1)
- `session-start-update-notice.test.js`: the hooks are copied into a temporary config folder to reproduce an installed hook. Checks the recorded path, a single BOM-free `systemMessage` JSON for a newer version, empty output when up to date, and the Mnemo error notice joined into the same message. Three cases fail with the previous hooks. (ca4bb90)

### Validation and Scope

- Full Node suite: 367 of 367 passed. Mnemo Python: passed.
- Windows integrated installation passed all 12 checks and recorded the repository path. The installed SessionStart hook, run with the real environment, finished in under a second with no output and cached `UP_TO_DATE 7.6.0`. Whether Claude Code shows the `systemMessage` in its UI has not been observed yet; it will be on the next release.
- Claude only: Codex and Antigravity do not register this hook, and Grok and Devin exit at its first line.

## [7.6.0] - 2026-11-02

### Features

- **design-plan**: Aphrodite measures Korean line breaks. `scripts/wrapcheck.mjs` comes from hanmariyang/giting-skills hangul-wrap v0.2.2 (commit 131a8b3, MIT; notice in `scripts/LICENSE-hangul-wrap.txt`). It drives a Chromium-family browser over the DevTools protocol, rebuilds each line from the on-screen rect of every glyph, and reports words split across two lines, overflow and orphan lines. With `--text` / `--zoom` at 200% (WCAG 1.4.4) it also reports clipped button text and taps that land on another element. Exit codes are 0 (clean), 1 (issues) and 2 (could not run). It needs Node 22+ and Chrome, Edge or Chromium, with nothing to install. Four changes from upstream, listed in the file header: Windows Edge, per-user Chrome and Linux Edge candidates; `--font-timeout` (default 3000 ms) around `document.fonts.ready`, which never settled with a font that never loads (gotcha 056); a wait for the load event (at most 15 s) and then `--wait` (default 1200 ms); help text for both options. `references/korean-line-break.md` says when to measure (Phase 3-2, 5 and 6-4), gives a rule per role (headings `keep-all` + `text-wrap: balance`, body `keep-all` + `text-wrap: pretty`, no `keep-all` in narrow cells, `overflow-wrap: anywhere` for code and URLs, never `break-all`) and the report format. Phase 6-4 item 7 measures at 360, 390, 768 and 1280 px and one phone width with `--text 200 --zoom 200`, and Completion Evidence asks for the counts before and after, or `NOT RUN`. The fixture pages use system fonts, so their counts differ by OS: on Windows Chrome and Edge `before.html` gives 9 splits at 360 and 390 px, while the upstream README shows 11 splits and 2 overflows. (522933b)
- **design-plan**: Rules for multi-screen mobile apps, adapted from vmc-inner-circle/k-style-ui-ux v0.18.1 (commit e8a9616, MIT; notice in `references/LICENSE-k-style-ui-ux.txt`). `references/korean-mobile-app.md` covers a flow loop per object (Create, View, Edit, and After = the result screen of the action), person cards whose questions set each screen's information order (without turning screens into Q&A blocks), one scenario-facts table that every screen quotes, 7 home, 6 detail and 6 list archetypes chosen by the first-viewport protagonist (the upstream study classified 296 screens of 37 Korean apps and 57 mobile sites), Korean app rules for bottom buttons, button wording pairs, one meaning per badge color, selection states and accent colors, market conventions followed only when two or more apps share them, six keep/cut questions, and a P0/P1 checklist. `SKILL.md` reads it at Phase 1-1, 1-2, 2-1, 2-3, 2-5, 5-1, 6-2 and 6-3 and in Completion Evidence. Market research does not change Source Mode; it goes into the brief. The plugin's scripts, brand palettes, image search, token and component files, icon and avatar packs and voice presets were not imported, and section 9 of the reference says why. (522933b)
- **design-plan validator**: The Experience Contract gains optional `## Object Flows` and `## Scenario Facts` sections. When Object Flows is present and not `NOT APPLICABLE`, `validate_experience_contract.py` requires the Object, Create, View, Edit and After columns, a Create, View and After screen in every row (an `n/a` with a reason still counts as missing), an Edit screen or `n/a — reason`, an After that is not the row's View or Create screen, and a Scenario Facts section. Upstream v14 passed its own flow check by writing list screens in the last column; this rejects that. A contract with neither section validates as before. (522933b)

### Bug Fixes

- **mnemo reconcile**: Session-start recovery rewrote every Codex conversation file and the index on each start, resume, clear and compaction. `reconcile_to_directory` loads every existing `*-codex.md` date into `file_state` and called `write_text` for each one unconditionally, so the modified time of 72 files and `.mnemo-index.json` changed with identical bytes (a staging rerun matched 72 of 72). Day files are now written only when the composed UTF-8 bytes differ, and both `reconcile_codex_conversations.py` and `reconcile_conversations.py` skip the index when its JSON value is equal. The index has three writers with different formats, so the comparison is on the parsed value, not the text. (18b4f37)

### Documentation

- `design-md-guide.md` gains a line-break rule slot in the Typography template, and the `corporate-trust` recipe notes that body-wide `keep-all` also reaches narrow cells. `experience-contract-guide.md` documents the two new sections and how Scenario Facts differ from Product Facts. (522933b)
- Update the English, Korean, Japanese and Chinese READMEs, with a "Korean screens" line in the English and Korean Aphrodite sections. (481fe0d)

### Tests

- `design-plan-wrapcheck.test.js`: the license and notice are present; the checker exits 1 on `before.html` and 0 on `after.html` (skipped when no browser is found); a page whose web font never loads finishes in under 30 s, which fails with the upstream script. (522933b)
- `design-plan-korean-mobile-app.test.js`: the MIT notice and source pin, links from each phase that reads the rules, the two template headings, and no leftover plugin paths or script runs in the reference. (522933b)
- Six validator tests: a complete flow passes; a flow ending on its own list screen, a reasoned `n/a` in After, a bare `n/a` in Edit with a missing Create, and a missing Scenario Facts section fail; `NOT APPLICABLE` skips the checks; and the reference's own examples pass. (522933b)
- Mnemo: the Codex recovery test pins modified times to an old value and checks that a second run leaves files and index untouched while a new turn rewrites only its day file (it fails with the previous code); `test_reconcile_index_write.py` checks the same for the Claude recovery's index. (18b4f37)

### Validation and Scope

- Full Node suite: 353 of 353 passed. Experience Contract validator tests: 13 of 13. Mnemo Python: 261 passed; Codex Mnemo Python: 22 passed. The 8 `test_measure_web_motion` browser tests still error because the Playwright Chromium build is missing (gotcha 113), the same as before this release.
- Windows integrated installation passed all 12 checks, and the installed `design-plan` copies for Claude, Codex and Antigravity match the source byte for byte. After the fix, recovery on this repository left the 72 Codex conversation files untouched.
- Known limit: a literal `NOT APPLICABLE — {reason}` under Object Flows passes, as it already does under System Roles.

## [7.5.6] - 2026-11-02

### Bug Fixes

- **mnemo reconcile**: Sessions before 2026-10-12 have no record marker, so an input counts as saved when the same day's conversation file has a User record with the same text. The check looked for `] User`, one blank line and the text, and missed records that older hooks wrote with extra blank lines after the heading. A 10-02 input already in the log looked missing, and a full-period run (`--all`) would have saved it a second time. `backfillInputs` in `claude-event-store.js` now compares whole User record bodies, ignoring spaces and line breaks; a prompt that only matches the start of another record still counts as new. On this repository the `--all` dry run went from 1 user write to `user_written=0`. (798a2ea)

### Removed

- **mcp**: Delete the optional `mcp-configs/chrome-devtools.json` and `github.json`. `install-mcp.js`, `install-mcp-codex.js` and `install-mcp-antigravity.js` no longer list them or install them by name, and their `--all` no longer installs Chrome DevTools (GitHub MCP needs an API key, so `--all` never included it). The main installers already registered only Playwright by default. Existing registrations are not touched; the full uninstall still removes an old `chrome-devtools` registration by name (`LEGACY_MCP_SERVERS`). (51f4405)

### Documentation

- Drop GitHub MCP from `QUICK-REFERENCE.md`, `SETUP.md`, `mcp-servers/README.md` (section 6 removed, later sections renumbered), `docs/smart-setup-registry.json` and `docs/resources/` (`github-mcp.md` removed). The READMEs, `SETUP.md` and `mcp-configs/README.md` name only Context7 as an optional MCP. `docs/references.md` still lists github-mcp-server among the projects consulted. (51f4405)
- Update the English, Korean, Japanese and Chinese READMEs. (fb66b0e)

### Tests

- A regression test in `mnemo-save-integrity.test.js`: a legacy User record with extra blank lines after the heading counts as saved, while a prompt that only matches its start is still backfilled. It fails with the previous check. (798a2ea)

### Validation and Scope

- Full test suite: 347 of 347 passed. With `MNEMO_TEST_INSTALLED=1`, the 18 save-integrity tests passed against the installed hooks.
- Windows integrated installation (`install.bat --all`) passed all 12 checks, and its MCP list shows only `context7`, `fetch` and `playwright`. Neither Chrome DevTools nor GitHub MCP was registered in any CLI on this machine, so no registration changed.
- Claude only: saving in the other CLIs is unchanged.

## [7.5.5] - 2026-11-01

### Bug Fixes

- **mnemo**: Save Claude Code messages typed while an answer is still running. Since v7.0.5 (94ae631), `claude-event-store.js` drops a prompt whose `prompt_id` equals the previous input's without comparing the text. Such messages most likely arrive with the in-flight turn's `prompt_id`. This is an inference: the hook docs describe `prompt_id` as the prompt currently being processed and don't say when a queued message triggers `UserPromptSubmit`. Sessions after 10-12 lost 8 of 9 mid-turn or queued messages; earlier sessions on the same Claude Code 2.1.286 saved all 15. The Stop hook now reads the transcript after the last Stop for human inputs (`promptSource` typed/suggestion_accepted/queued, and `queued_command` attachments with `origin.kind: "human"`). It saves the ones not yet in the log, before the answer and at their original time. Prompt lines reuse the hook's identity (session + `promptId`), so nothing is saved twice; hook saves made without a `prompt_id` are matched by text within the same Stop window. The prompt hook also logs `same prompt_id with a different prompt` to `.claude/mnemo-errors.log`, so the next mid-turn message confirms or refutes the cause. (ef9ec4a)
- **mnemo reconcile**: `reconcile_conversations.py` now scans `CLAUDE_CONFIG_DIR` as well as `~/.claude`; before this, a TermSnap account folder reported `assistant_turns=0`. Missed human inputs are recovered through `claude-event-store.js backfill`, which shares the Stop hook's filter and record marker. For legacy sessions without markers, an input counts as saved when that day's file already has a User record with the same text. Answers are recovered as each finished turn's final answer only, not every assistant text line. A turn ends at `stop_hook_summary` or the next prompt, and progress notes between tool calls are skipped. An open last turn in a transcript changed within 10 minutes is left for the next run, because SessionStart also fires on compaction. The summary line adds `user_inputs`, `user_written` and `user_error`. On this repository the 7-day dry run went from 145 assistant writes to 0 and found 3 missed user inputs. (ef9ec4a)
- **mnemo hooks**: The stdin watchdogs in `save-conversation.ps1`/`.sh` and `save-response.ps1` log `stdin-timeout` or `stdin-empty` instead of exiting silently. The comments claiming that SessionStart reconcile backfilled lost prompts are corrected. (ef9ec4a)

### Tests

- Five regression tests in `mnemo-save-integrity.test.js`:
  - Stop catch-up under PowerShell and under Bash: a missed input is saved once, before the answer.
  - A hook save without a `prompt_id` is not duplicated.
  - Reconcile reads `CLAUDE_CONFIG_DIR` and backfills with the hook marker, skipping progress notes and open turns.
  - The prompt hook's stdin watchdog writes a log line.

  With the previous `claude-event-store.js`, 3 of them fail. (ef9ec4a)

### Documentation

- `skills/mnemo/SKILL.md` and `docs/global-agent-rules.md` describe the Stop catch-up, the `CLAUDE_CONFIG_DIR` transcript path and final-answer-only recovery. (ef9ec4a)
- Update the English, Korean, Japanese and Chinese READMEs. (9ef2b7a)

### Validation and Scope

- Full test suite: 346 of 346 passed. With `MNEMO_TEST_INSTALLED=1`, the 17 save-integrity tests passed against the installed hooks.
- Windows integrated installation (`install.bat --all`) passed all 12 checks. The hooks, `reconcile_conversations.py` and `SKILL.md` in `~/.claude` and in the `CLAUDE_CONFIG_DIR` account folder match the repository.
- Claude only: Codex, Antigravity, Grok and Devin saving is unchanged. `save-response.sh` still has no stdin watchdog.
- Inputs lost more than 7 days ago are outside the automatic window. To recover them, run `reconcile_conversations.py --project-root <project> --days <n>`.

## [7.5.4] - 2026-11-01

### Build System

- **plugin**: Remove the Claude Code plugin manifests (`.claude-plugin/marketplace.json`, `.claude-plugin/plugin.json`) and `scripts/build_plugins.py`, which only read them and had no callers. The plugin route, added in 90c0e34 and never documented in the README, installed a different product than `install.bat` / `install.sh`: a plugin loads every `skills/*/SKILL.md`, so all 103 public skills became active as `/skill-olympus:<name>` (the installer activates only the entry-point skills and keeps 78 as source-only modules), and it brought no Mnemo hooks, MCP servers or `CLAUDE.md` rules. The manifests only cost a version bump per release and once fell behind (stuck at 6.14.1 while releases moved on). Anyone who added this repository with `/plugin marketplace add` keeps the plugin copy already cached on their machine, but it receives no further updates; remove it in `/plugin` and use the installer. (3024e64)
- **release**: `scripts/bump_version.py` bumps `VERSION` only, and the release files are `CHANGELOG.md` and `VERSION`. (3024e64)

### Tests

- `version-sync.test.js` now checks that `VERSION` matches the newest `## [x.y.z]` heading in `CHANGELOG.md` and that no root `.claude-plugin/` manifest ships. The two manifest wording asserts in `source-only-module-routing.test.js` are removed. (3024e64)

### Documentation

- Update the English, Korean, Japanese and Chinese READMEs. (0830166)

### Validation and Scope

- Full test suite under Git Bash: 341 of 341 passed (the version test file went from one test to two).
- `scripts/bump_version.py patch` was run on a scratch copy before the release and wrote `7.5.4` with an LF line ending.
- Windows integrated installation (`install.bat --all`) passed all 12 checks, and `skills/mnemo/install.js --check` passed. The installer never read the removed files, so installed skills, hooks and MCP settings are unchanged.
- No skill, hook, MCP or Mnemo behavior changed.

## [7.5.3] - 2026-10-31

### Bug Fixes

- **mnemo**: Retry state-file renames that Windows rejects while another process has the target open. Storage validation runs before the write lock and briefly opens each file under `conversations/`, so when the lock holder renamed a temp file over a state file such as `.grok-events.json` at that moment, Windows returned `EPERM` and the hook exited with an error. The record was already queued in `.mnemo-pending` and was written by the next save, but the state-file update for that event was skipped. `atomicJson` now retries on `EPERM`, `EACCES` or `EBUSY` on Windows with 5/10/20/40/80/160 ms waits and rethrows if the target stays open. The shared module is used by the Claude, Codex, Antigravity, Devin and Grok adapters. (e524997)
- **mnemo install**: Make `skills/mnemo/install.js --check` compare the `CLAUDE.md` rules block with the template. `install.bat` and `install.sh` write `~/.claude` and reach `CLAUDE_CONFIG_DIR` (for example a TermSnap account folder) only through the repair install that runs when this check fails, and the check looked only for the block markers. A release that changed the template but no Mnemo hook therefore left the old rules in `CLAUDE_CONFIG_DIR`. The check now reports DRIFT when the block body differs from the template (ignoring line endings and surrounding whitespace) or appears twice. Text outside the block is preserved. (215f4c0)

### Tests

- Pin `CLAUDE_CONFIG_DIR` and `DEVIN_CONFIG_DIR` in fake-home tests. Tests that swapped only `HOME` and `USERPROFILE` inherited `CLAUDE_CONFIG_DIR` and `APPDATA`, which the Mnemo, Grok-Mnemo and Devin-Mnemo installers read before `HOME`. Passing install tests wrote to the real Claude and Devin config, and `Mnemo rule reinstall replaces managed content once and preserves user settings` failed because it checked an untouched temp file; earlier releases listed it as a preexisting failure. A new `isolatedHomeEnv()` helper sets both variables, 16 environments in 9 test files use it, and a guard test rejects hand-built `USERPROFILE` environments. (447c68e)

### Documentation

- Update the English, Korean, Japanese and Chinese READMEs. (e997985)

### Validation and Scope

- The Grok concurrent-delivery test, run 120 times in 4 parallel streams, failed 9 times before the fix and 0 times after. In a separate run of 3,000 renames with three processes continuously checking the target, 742 failed with `EPERM` without retries and 1 failed with five retries, so the retry reduces but does not eliminate the failure under sustained checking.
- New regression tests: a state file that another process holds open for 100 ms is replaced, and one held for 1.5 s fails with `EPERM` without leaving a temp file (Windows only); a stale or duplicated rules block fails `--check`, passes after reinstall, and text outside the block survives. Both tests failed before the fix. A block written by `install-claude-md.js` passes the new check.
- Full test suite under Git Bash: 340 of 340 passed. During the run, none of the 2,433 managed files in the real Claude (`~/.claude` and `CLAUDE_CONFIG_DIR`), Codex, Gemini, Grok and Devin config folders changed.
- Windows integrated installation (`install.bat --all`) passed all 12 checks. The Mnemo check found the old `mnemo-record-store.js` in `CLAUDE_CONFIG_DIR` and repaired it. The installed `mnemo-record-store.js` matches the source in the Claude, Codex, Antigravity, Grok and Devin hook and skill directories, and `--check` passes for both `~/.claude` and `CLAUDE_CONFIG_DIR`.

## [7.5.2] - 2026-10-30

### Bug Fixes

- **mnemo**: Stop rejecting the project root while another process deletes a pending file or lock folder on Windows. Windows can report such an entry as `EBADF` (`realpathSync.native`) or `EPERM` (`readdirSync`) instead of `ENOENT`, and storage validation treated it as unsafe. In the 13-process concurrent-save test, 5 of 60 rounds (about 8%) failed with "Unsafe Mnemo storage" before the pending file was written, so the failed turn was not queued for retry. `EBADF` and `EPERM` are now rechecked three times with 5/10/20 ms waits, and an entry that is still present is rejected. A still-present entry is rejected in place instead of being thrown to its parent, and a recheck rolls back the visited marks of the failed attempt; previously a parent rescan could skip an unchecked child folder. The shared module is used by the Claude, Codex, Antigravity, Devin and Grok adapters. (8f03136)

### Documentation

- Update the English, Korean, Japanese and Chinese READMEs. (302d432)

### Validation and Scope

- The concurrent-save harness (13 processes per round) passed 100 rounds with no failure, and the original concurrent test passed 20 repeated runs. New regression tests cover a pending file reporting `EBADF` and a lock folder reporting `EPERM` while being deleted, and an entry that keeps reporting `EPERM`, which is still rejected.
- Full test suite under Git Bash: 336 of 337 passed. The remaining failure, `Mnemo rule reinstall replaces managed content once and preserves user settings`, is preexisting. The intermittent concurrent-save failure noted in 7.5.0 did not occur in this run.
- Windows integrated installation (`install.bat --all`) passed all 12 checks. The installed `mnemo-project-root.js` matches the source in the Claude, Codex, Antigravity, Grok and Devin hook and skill directories.

## [7.5.1] - 2026-10-30

### Bug Fixes

- **humanizer**: Include the upstream MIT license notices. The skill adapts blader/humanizer (English patterns) and epoko77-ai/im-not-ai (Korean module) but only linked them, although the README states that vendored components keep their upstream license files. Both LICENSE files are added unchanged as `LICENSE.upstream-humanizer` and `LICENSE.upstream-im-not-ai` (im-not-ai at the synced commit `b37e020`), and the Reference section points to them. Skill rules are unchanged. (f26d73a)

### Validation and Scope

- Both files match their upstream Git blob hashes. Windows integrated installation (`install.bat --all`) passed all 12 checks, and the two license files and `SKILL.md` match the source in the Claude, Codex and Antigravity source-only copies.
- Full test suite: 333 of 334 passed. The remaining failure, `Mnemo rule reinstall replaces managed content once and preserves user settings`, is preexisting and also fails on the v7.4.3 tree.

## [7.5.0] - 2026-10-30

### Bug Fixes

- **humanizer (Korean)**: Resync the Korean module to `epoko77-ai/im-not-ai@b37e020` (main, 2026-10-12, after v2.3.2). The reference file had stayed at the June v2.0 taxonomy, and several of its examples now turned hedges into assertions, recast obligations as suggestions, broke up three-item lists, or added facts that were not in the source. Hedges and obligations now keep their mood: a repeated form is varied or moved rather than converted. Medical, legal, policy and negotiation text keeps its hedges. Expressions that people use more than AI (`~에 대해`, `~를 통해`, `~을 위해`, `것이다`, pronouns, sentence-initial conjunctions) are changed only when they cluster. Pronouns are judged by antecedent context rather than frequency. (fb008d6)

### Features

- **humanizer (Korean)**: Add the strongest measured signal, C-8 negative/symmetric parallelism ("A가 아니라 B", 9~12× in the upstream corpus), plus 18 more patterns (A-20~A-24, C-4, C-6, D-8~D-14, E-5, E-6, F-7, I-7), for 84 listed patterns plus one held. Add content anchors, a rule against reintroducing tells while fixing others, and a general ban on inserting stock phrases. Self-checks now compare counts of hedges, obligation markers and connective commas, and confirm that one parallelism and every anchor remain. A new section lists human-writing markers to preserve and AI signals that may only be observed, because fixing them would mean inventing content. Upstream scripts and multi-agent routing were not ported; the module remains a single-pass rulebook. (fb008d6)

### Documentation

- Update the English, Korean, Japanese and Chinese READMEs, and credit blader/humanizer and epoko77-ai/im-not-ai in the English and Korean ecosystem sections. (159c4a7)

### Validation and Scope

- Full test suite: 332 of 334 passed. No code changed since v7.4.3, and both failures are preexisting: `Mnemo rule reinstall replaces managed content once and preserves user settings` also fails on the v7.4.3 tree, and `concurrent Codex processes store complete records and deduplicate replayed turns` is intermittent ("Unsafe Mnemo storage", one failure in three isolated runs).
- Windows integrated installation (`install.bat --all`) passed all 12 checks. The humanizer `SKILL.md` and Korean reference match the source in the Claude, Codex and Antigravity source-only copies.
- The worked example's change rate (about 47%) was computed by edit distance. No rewrite-quality evaluation against the upstream corpus and no blind comparison were run.

## [7.4.3] - 2026-10-29

### Bug Fixes

- **planning / delegation**: Present research evidence, a recommended approach and tradeoffs before unresolved user decisions. Reuse answers and question budgets across phases and resumes. Keep worker context focused on exact references, acceptance criteria and ownership; preserve the original run, dependency boundaries and repair budgets. (a5e37ce)
- **review / debugging**: Preserve staged, unstaged, untracked and task-specific review scope, including distinct index and worktree baselines. Connect Argos and Minos to the shared root-cause procedure, retain test-only and report-only boundaries, and verify the original symptom and affected regressions. Correct `find-polluter` failure and preexisting-artifact handling. (a5e37ce)
- **zeus**: Aggregate final Argos/Minos grades, exploratory QA failures, unexecuted checks and spent repair budgets. Recover legacy state without losing the original run; distinguish a verified recovery copy from conflicting or changed state. Permit honest blocked reports without converting them to successful completion. (a5e37ce)
- **chronos**: Separate proved completion, parked work and exhausted limits. Stop owned fallback loops as incomplete when work is parked. Recognize a Blocked header only on the first nonblank report line, so code examples and later subheadings cannot stop an active loop. Read Windows PowerShell transcripts explicitly as UTF-8. (a5e37ce)
- **skill evaluation**: Require demonstrated task failures or measured costs before adding rules, reject unsupported tied candidates, and keep evaluation feedback out of final acceptance evidence. Distinguish body execution from catalog or parent-harness entry testing. (a5e37ce)

### Documentation

- Update English, Korean, Japanese and Chinese READMEs, the workflow guide and two detailed validation reports. Replace the misleading description of Zephermine as a 26-step interview with its research and design workflow. Normalize machine-specific paths in public evidence records. (a5e37ce, 9dec96e)

### Validation and Scope

- Earlier implementation checks: 71 related regression checks passed; Git review-scope fixtures, debugging-tool behavior and five Zeus report/resume cases are documented in the linked reports.
- Pre-release Chronos checks reproduced 14 false terminations before the final header correction; all 56 source cases and all 56 installed-path cases passed afterward. Codex continuation was exercised through dry-run prompt generation, without restarting the live CLI.
- Version/policy checks: 12 passed. Localized README check: one passed. Windows integrated installation (`install.bat --all`) passed all 12 final checks; all 123 applicable changed installed files match their canonical sources. Grok shares the Claude surface; the detected Devin-Mnemo adapter was also installed.
- No full product pipeline, browser E2E or native-goal runtime test was performed for this release. Shorter interviews and general quality, speed or cost gains have not been established.
- Details: [workflow and debugging validation](docs/research/2026-10-28-superpowers-olympus-improvements.md), [planning, resume and terminal-state validation](docs/research/2026-10-28-olympus-proposal-first-improvements.md).

## [7.4.2] - 2026-10-26

### Bug Fixes

- **installer**: Register only Playwright by default for Claude, Codex and Antigravity. Context7 remains available by explicit installation and through the standalone MCP scripts' `--all` option. Normal reinstalls preserve existing Context7 registrations; full uninstall still recognizes the previous default. Grok continues to share the Claude surface. (bc0628c)
- **zephermine**: Remove the Context7 requirement from generated implementation sections. Check project dependency versions and existing code, then consult the matching official documentation; use Context7 optionally when installed. Mark its setup-registry recommendation as optional. (bc0628c)

### Documentation

- English, Korean, Japanese and Chinese READMEs explain the optional Context7 policy. Update setup instructions, MCP guides, resource documentation and the workflow guide. (bc0628c)

### Validation and Scope

- Installer, policy, portable-frontmatter and module-routing regression checks: 53 passed. Release version-synchronization and installation-policy checks: 12 passed. Skill-format validation, Bash syntax validation and whitespace checks passed.
- Windows integrated installation (`install.bat --all`) passed all 12 final rule, registration and installed-hook execution checks. The installed Zephermine section template matches its canonical source at all three catalog-resolved paths: Claude, Codex and Antigravity. Grok uses the Claude compatibility surface; the detected Devin-Mnemo adapter was also installed and its configuration check passed.
- Git Bash default and `--all` installer paths were tested with isolated runtime homes and CLI shims. Native macOS/Linux execution and live Context7 documentation queries were not run. Devin runtime turn capture was not retested.

## [7.4.1] - 2026-10-25

### Bug Fixes

- **agent-team / agent-team-codex / workpm**: Keep the main agent responsible for task allocation, dependency coordination, evidence checks and final integration. Workers own implementation and related tests. Replace fixed worker, task and file counts with coherent responsibilities, available capacity and useful parallelism. Related fixes and retests stay with the same worker; dependent tasks use one worker or sequential assignments. Direct implementation by the main agent remains an explicit fallback for unavailable or failed delegation. Remove nested worker creation and separate workers for individual search, installation or test commands. Preserve ownership rules, acceptance criteria, retry budgets and MCP locks. (7422984)
- **agent-team / zeus / orchestrator**: Resolve conflicting task-state instructions by making the lead own state updates after checking worker evidence. Connect Wave transitions to the existing review and tripwire gates. Zeus uses the same sequential assignment rules and loads the common PM contract for workpm; only the MCP contract is conditional. Missing required contracts remain blocked. (7422984)

### Documentation

- English, Korean, Japanese and Chinese READMEs describe PM responsibilities, worker reuse, sequential assignments and validation limits. Update the workflow guide and orchestrator references to match. (7422984, 2e27d32)

### Validation and Scope

- Workflow validation: 73 regression checks and five skill-format checks passed. After the final role, Wave and Zeus wording changes, the affected subset of 39 checks passed again. Independent allocation scenarios covered related files, limited slots, retests, unavailable delegation, required-lock failures and sequential Zeus assignments; the identified document conflicts were corrected and rechecked.
- Release validation: 12 version-synchronization and installation-policy checks passed. Windows integrated installation (`install.bat --all`) passed all 12 final rule, registration and installed-hook checks. All 26 applicable changed files match their catalog-resolved installations: Claude 9, Codex 8 and Antigravity 9. Grok uses the Claude compatibility surface.
- Allocation scenarios were instruction-level reviews, not product execution or controlled performance comparisons. Product quality, speed and cost improvements have not been measured.

## [7.4.0] - 2026-10-22

### Features

- **agent-team / agent-team-codex / workpm**: Classify failures from commands, outputs and partial changes before retrying. Clear implementation defects use direct fixes; evidence of missing context, poor decomposition or tool ordering can trigger one bounded comparison through the shared `orchestrator/references/execution-adjustment.md` policy. Baseline and candidate runs use the same starting code, inputs, environment and limits. Task recovery is recorded separately from `accepted`, `rejected`, `unverified` or `not-run` adjustment evidence. A successful recovery under different conditions remains unverified. The current engine, ownership rules, MCP locks and completion gates remain in force. Mnemo receives evidence and applicability conditions at handoff; no new runtime engine or active skill is added. (6de5f4c)
- **zephermine / argos**: Preserve demand-validation uncertainty and the user's architecture constraints. Define deterministic-code versus model-inference boundaries and reproducible AI evaluation conditions in the existing plan and section acceptance criteria. Argos distinguishes UI/API test success from AI-quality evidence and reports incomparable or missing evidence explicitly. (6de5f4c)
- **workpm**: Use one execution plan when the scope or direction is already decided, and compare alternatives only when a meaningful choice remains. Small changes that leave the flow unchanged use existing contracts and regression evidence without new proposals, diagrams or dictionaries. Native, sequential and MCP paths share the same scope and approval rules. (6de5f4c)

### Bug Fixes

- **minos**: Choose implementation or test repairs against current requirements, acceptance criteria and API specifications instead of treating the observed response as the expected behavior. Keep assertions and rejection cases intact; implementation defects in `--fix-test-only` remain unresolved. Require affected regression checks and record the contract evidence for expectation changes. (6de5f4c)
- **agent-team / workpm**: Worker replacement, task splitting, final-report retries and sequential fallbacks no longer grant a fresh retry budget for the same failure. An adjustment performed in an MCP workflow keeps its Worker, task ledger and lock path. (6de5f4c)

### Documentation

- English, Korean, Japanese and Chinese READMEs explain execution adjustment, contract-based repairs and validation limits. The workflow guide links the shared policy. Synthetic evaluation fixtures and original results are included under `docs/research/`. (6de5f4c, 24b5a67)

### Validation and Scope

- Workflow validation before release: 56 targeted Node checks and four skill-format checks passed. Two synthetic execution-adjustment scenarios ran three times, including a fresh agent using the installed Codex catalog path; each run passed its three existing tests, preserved read-only inputs and kept recovery separate from unverified strategy effects.
- Release checks: 12 version-synchronization and installation-policy tests passed. Windows integrated installation (`install.bat --all`) passed all 12 final checks; 15 changed skill files in each of the Claude, Codex and Antigravity installations match the source. Grok uses the Claude compatibility surface.
- Earlier Builder comparisons retain their original failures, transport-helper correction and coverage gaps. These are bounded synthetic observations, not evidence of general quality, speed or cost gains. Actual product workflows, controlled candidate acceptance/rejection, and execution-adjustment tasks on Claude, Antigravity, Grok or MCP were not exercised.
- Details: [execution adjustment validation](docs/research/2026-10-22-execution-adjustment-validation.md), [Builder workflow comparison](docs/research/2026-10-22-builder-workflow-implementation-validation.md).

## [7.3.0] - 2026-10-20

### Features

- **zephermine**: Plans carry a `### 트립와이어 (Tripwires)` block under `## 전략 선택`, defined in the new `references/tripwire-guide.md`. Each objective metric has a definition, a measurement location, a judgment cadence, a baseline and a judgment window (`구현 중` or `출시 후`); conditions are split without gaps or overlaps into continue, early signal, revise and stop review, and each stage has an action row with an owner. Every number carries `검증됨: <출처>` or `가정: <근거> → 검증: <방법·시점>`; a threshold chosen from a measured baseline is still an assumption. Rate metrics state a minimum sample, a judgment without enough data is recorded as `데이터 없음` (two in a row count as an early signal), revise rows include at least one scope-reduction option, and safety and legal metrics are switched off at once instead of waiting for review. The riskiest assumption is split into a dependency-free section so it is judged in Wave 1, and its section number is backfilled into the plan's `위험 가정:` line. Step 23 checks the block, and the external review prompt asks reviewers for metrics that cannot be measured, thresholds that overlap or leave gaps, and `검증됨` numbers without a real source. (a4ebf4e)
- **agent-team / agent-team-codex**: A Wave-boundary tripwire check (Step 5A) runs after each Wave's code review and before the next Wave. Build-time metrics are judged; a revise or stop-review hit reports to the owner without starting the next Wave, after reflecting the finished Wave's evidence in `checklist-status.md`. The leader assigns the stage and does not lower it because a fix might help; the owner decides; one line goes to the fire record, and a stage already reached is never erased by recalibration. The final report gains a tripwire line. (a4ebf4e)
- **workpm / workpm-mcp**: Phase 1 fixes the tripwires (from `plan.md`, or one to three build-time tripwires written into the proposal and the activity log) and names the risky-assumption task. That task runs first and is judged before the remaining tasks are dispatched (in the MCP flow, before they are even created, because workers claim any unblocked task), and the tripwires are judged again before the final process check. (a4ebf4e)
- **auto-continue-loop (Chronos)**: When `plan.md` has tripwires, each cycle's LOG step judges them. A revise or stop-review hit parks the remaining in-scope issues as `제품 결정` and ends through the existing exit, so the loop still has only two ways to end. The log and final report record the judgments. (a4ebf4e)
- **zeus**: A tripwire hit does not stop the pipeline. It is recorded in the `[ZEUS-AUTO:taste]` decision ledger for after-the-fact approval, and a stop-review hit goes to the top of the Phase 6 report. (a4ebf4e)
- **ceo (Athena)**: GO and CONDITIONAL GO verdicts carry review conditions in the same format, with at least one continue and one stop-review condition on business metrics; the output template points at the zephermine guide instead of copying its catalogs. (a4ebf4e)

### Documentation

- English, Korean, Japanese and Chinese READMEs describe the change under Recent changes. (92e9317)

### Validation and Scope

- Node: 272 of 272 passed, including the new `tripwire-contract.test.js` (7 tests), which checks that the guide defines the five elements and the evidence labels and that all six build harnesses point at its `## 구현 중 판정` procedure.
- Blind runs on the guide and the harness wiring: one authoring run that surfaced 10 ambiguities, then audits of execution logs with planted defects that caught 7 of 7, 5 of 5 and 5 of 5, including a baseline lowered after a hit. The guide was revised after each run; the final wording edits were not re-run blind.
- Windows integrated installation (`install.bat --all`) passed all 12 final checks, and the installed copies of the changed files for Claude Code, Codex and Antigravity match the source.
- Not yet exercised on a real project plan run through agent-team, workpm or Chronos.

## [7.2.1] - 2026-10-18

### Bug Fixes

- **design-plan**: The DESIGN.md guide and the `ui-ux-auditor` typography check no longer treat `document.fonts.check()` as evidence that a web font loaded. It returns `true` for a family name that no `@font-face` declares, even while the text falls back, which let the Pretendard mistake fixed in 7.2.0 through; computed `font-family` only echoes the declaration. Both documents now say to copy the family name from the loaded CSS (Pretendard v1.3.9: variable `'Pretendard Variable'`, static `Pretendard`, GOV `'Pretendard GOV'`, checked against the CSS files) and to judge loading with `document.fonts.load()` plus a render-width comparison against the stack without the checked font. The guide includes a runnable snippet, the example stacks use the variable family, and the auditor grep pattern also catches the lowercase jsDelivr URL and `@font-face`. (513ba47)
- **design-plan**: The guide pointed to `font-pairings.csv` rows #74–82 with Pretendard bodies; the Korean rows are #74–84 and none is Pretendard, which is not on Google Fonts. (513ba47)

### Documentation

- English, Korean, Japanese and Chinese READMEs describe the fix under Recent changes. (15866bd)

### Validation and Scope

- Node: 265 of 265 passed.
- The snippet was run verbatim from the guide in Chromium with Space Grotesk and the Pretendard variable CSS loaded, on a page without Korean text: the right name loaded 5 faces and reported the font applied; a wrong name loaded 0 faces and reported fallback.
- A blind run gave a worker only the revised sections. It caught a planted defect (variable CSS, a `"Pretendard"` stack and a note claiming `check()` returned true) and wrote the variable family into the stacks. It also exposed a false positive in the first snippet: with a Latin font first and a spaced sentence measured against `sans-serif`, a wrong name still reported the font applied. This was reproduced and fixed before the commit.
- Windows integrated installation (`install.bat --all`) passed all 12 final checks, and the installed copies of both documents for Claude Code, Codex and Antigravity match the source.
- Not measured on a machine with a locally installed static Pretendard.

## [7.2.0] - 2026-10-18

### Features

- **video-maker**: Brief types choose which stages run and where approval happens, independent of the engine: `narrated` (default), `motion-short` (unnarrated, about 10 s, Voice and Captions `SKIPPED`, at most one question, still-preview approval) and `app-promo`. `app-promo` runs a new Capture stage before Script (`references/app-promo.md`). Launch films go capture → tokens → storyboard approval → scene build → contact sheet; real app demos go `demo-steps.json` → deterministic replay → post-hoc virtual camera, recorded with Playwright on either engine. A failed capture stops the run instead of faking UI, and HyperFrames `capture` returning `ok:false` or `BLOCKED.md` is a hard stop. (77243bb)
- **video-maker**: Korean narration defaults. Kokoro has no Korean voice and is not used; Typecast uses word and character timestamps (`granularity`, `ssfm-v30`); Gemini TTS is added as a provider (Korean is in the official language table; no word timestamps). When the TTS script is known, forced alignment (WhisperX `ko`, Qwen3-ForcedAligner) comes before free transcription, and Parakeet and `gpt-*-transcribe` are not used for Korean. (77243bb)
- **video-maker**: Render QA measures frozen frames (`freezedetect`) and loudness (`ebur128`), repeats contact-sheet checks and records a provenance Hash column for generated and captured assets. Generative B-roll is an optional stage, off by default, cost-approved, and `NOT RUN` without a connector. (77243bb)
- **frontend-design**: `corporate-trust`, a Korean adaptation of the design-taste corporate-trust pack (MIT), is added as a draft style recipe. It is only a conditional candidate for the clean and dashboard presets when the audience is regulated, B2B or public procurement and real figures, certifications or customers exist; public-sector sites follow KRDS. It adds a control-border token for 3:1 non-text contrast and Korean trust signals (certification chips, VAT-exclusive prices, business-registration footer). Trust-first screens may use an intentional `system-ui` stack or a Pretendard 500–600 display (H1 up to about 2.8rem) when DESIGN.md Typography records the reason, and design style #26 Trust & Authority moves from pulsing metrics and certificate carousels to near-zero motion. (183095a)

### Bug Fixes

- **frontend-design**: Recipe font stacks name `Pretendard Variable` before `Pretendard` in 36 stacks across 10 recipes. The jsDelivr variable CSS declares only the `Pretendard Variable` family, so stacks that named `Pretendard` never used the web font and Korean text fell back to the system Gothic on machines without a local install (the same sentence measures 446.8 px in Malgun Gothic, 389.3 px in Pretendard Variable). `document.fonts.check()` and computed `font-family` both miss this; the new `style-recipes-contract.test.js` fails a recipe that loads the variable CSS without naming the variable family first. (dceb84e)
- **video-maker**: The HyperFrames engine reference follows bundle v0.8.168 (upstream `main` `b18b3e9`, now including `hyperframes-studio`). `storyboard-format.md` and `script-format.md` moved to `hyperframes/references/`, and the module table and routing test lock the new paths. CLI runs set `HYPERFRAMES_SKIP_SKILLS=1` because `init` now ignores `--skip-skills`; `validate`, `inspect` and `layout` are deprecated aliases of `check`. Installed workflow skills such as `general-video` are still not used as entry points, and a user-run bundle refresh procedure is documented. (77243bb)

### Documentation

- English, Korean, Japanese and Chinese READMEs describe both changes under Recent changes. `AGENTS.md`, `README.md`, `README-ko.md` and `QUICK-REFERENCE.md` list the video-maker brief types and TTS providers. The research report and notes these choices cite are added under `docs/research/`. (77243bb, 64376b9)

### Validation and Scope

- Node: 265 of 265 passed. The video-maker routing test now covers brief types, Capture, app-promo hard stops, Korean defaults and QA checks. `style-recipes-contract.test.js` was confirmed to fail all 10 recipes at the previous commit, naming the same 36 lines.
- The corporate-trust sample page rendered at 1280 and 390 px with Pretendard Variable loaded, equal-width tabular figures, no horizontal overflow and 13 px smallest text. The compiled DESIGN.md snippet has no broken references or orphan tokens, and all six text pairs reach 4.5:1. `design.md lint` was not run (the CLI is a no-op without a TTY).
- Windows integrated installation (`install.bat --all`) passed all 12 final checks. The installed `video-maker` copies for Claude Code, Codex and Antigravity and the source-only `frontend-design` copies match the source, and the separately installed HyperFrames bundle was left unchanged.
- No video was rendered with the new brief types, and Capture, the TTS providers and the QA measurements were not run end to end. These changes are procedure and reference documents checked by the routing test.

## [7.1.1] - 2026-10-17

### Bug Fixes

- **mnemo**: Doctor and recall read metadata lines and entry names through one shared rule in `mnemo_markdown.py` (`meta_line`, `entry_names`). Bold headers such as `- **Date**:` no longer split an entry into its subsections, and legacy `### NNN-slug` heading links resolve in lifecycle, status and `depends-on` checks exactly as recall opens them. Entry files saved with a UTF-8 BOM, which both tools skipped entirely, are read again; bold or backticked `superseded-by`/`supersedes` fields are read too. (1986d78)
- **mnemo**: Decision lineage finds replacement reasons written a few content lines below the status line, counts `depends-on` targets that do not exist, keeps statuses per entry inside legacy multi-entry files, and names a `CURRENT` entry that still depends on an entry it fully replaced (a partial replacement of a live entry is not flagged). Entry metadata warns on numbered files that split into several entries and on Korean field names, which are reported rather than accepted because recall and the other CLIs read only standard names. The size check ignores derived dot-files and backup folders. Lifecycle `--fix` and `--promote-structure` back up original bytes and preserve CRLF line endings. (1986d78)

### Documentation

- English, Korean, Japanese and Chinese READMEs and `skills/mnemo/docs/memory-hygiene.md` describe the corrected Doctor checks and the shared rule. (1986d78)

### Validation and Scope

- Python: 260 passed, including 16 new shared-rule tests; the first 14 were confirmed to fail on the previous code. Node: 251 of 252 passed; the one failure, a Grok concurrent-delivery test that does not touch the Doctor or recall, passed 3/3 when run alone.
- On the reporting project (read-only diagnosis): missing tags/date/source 1/1/1 -> 0/0/0, unresolved lifecycle targets 13 -> 0, reasonless replacements 16 -> 0, shaky `CURRENT` entries 0 -> 3 (two depend on an entry they replaced), missing `depends-on` targets 0, and the largest-file hint now points at `architecture.md` instead of the derived anchor index. Entries rose 467 -> 468 because a keyword index is no longer counted and two BOM entries became visible. Restoring that project's backups into a copy reproduced 21 missing `depends-on` targets and 8 split numbered files.
- Windows integrated installation passed all 12 final checks. The installed Mnemo scripts for Claude Code, Codex, Antigravity and Grok match the source, Devin uses Claude's copy, and each installed Doctor and recall returned the same results. No memory files were rewritten by `--fix` or `--promote-structure` on real projects; those paths were verified by tests. An exclusive entry-number allocator for concurrent sessions was deferred.

## [7.1.0] - 2026-10-13

### Features

- **codex-mnemo**: Read-only PM-to-worker history lookup finds direct and nested subagents by an exact PM session ID within one project. It reads active and archived rollouts and returns worker messages, tool calls, arguments, outputs and reports with source paths and line numbers. Inherited parent history, system context and reasoning are excluded; private content and recognizable secrets are masked. Search, pagination and JSON character budgets keep queries reviewable. The existing adapter packages, installs, checks and removes the query tool. (8c6abe6)

### Bug Fixes

- **codex-mnemo**: User-created `/fork` sessions are saved instead of being classified as subagents solely because they carry `forked_from_id`. PowerShell, Bash and the Node rollout fallback use the first session metadata for classification. Reconciliation keeps fork lineage separate from actual parent-agent metadata and imports only the user fork's own turns, excluding inherited completed and aborted turns. Actual subagent turns remain outside the user conversation mirror. (8c6abe6)

### Documentation

- English, Korean, Japanese and Chinese READMEs describe the Codex-only tracing feature and the distinction from v7.0.5's shared conversation-saving fixes across Claude Code, Codex, Grok, Antigravity and Devin. (8c6abe6)
- Plugin descriptions reflect the current 103 public skill sources and native-agent policy, replacing retired custom-agent counts.

### Validation and Scope

- Targeted Windows/Git Bash Node checks: 53 passed. Python reconciliation and tracing: 21 passed. Installed-hook execution verified user-fork fallback storage, replay deduplication and subagent exclusion; installed queries read worker execution evidence. A real PM lineage returned three workers with inherited parent turns excluded.
- Windows integrated installation passed all 12 final checks, including installed-hook execution for the four integrated CLI surfaces. Devin's adapter was also installed. Subsequent installed-adapter storage and project-boundary checks passed 15 tests, including Devin's input and delayed-response handling. Codex's installed query modules match the source. Existing local ZIPs were preserved and excluded from the release.
- Worker-history tracing is Codex-only. This release does not add equivalent tracing to the other four CLIs or bulk-repair their historical conversations. The shared v7.0.5 saving changes remain in place. macOS execution and a fresh user-fork UI interaction were not run; fork metadata, both shell hooks and installed-hook execution were checked.

## [7.0.5] - 2026-10-12

### Bug Fixes

- **mnemo adapters**: Claude Code, Grok, Antigravity and Devin now use the same pending-record writer as Codex. Claude and Grok retain short answers; Claude preserves identical new inputs and registers transcript UUIDs only after the answer is confirmed in Markdown. Antigravity stores all unrecorded user inputs, including steering messages before one answer. Failed writes remain recoverable on the next event. Devin queues input before DB lookup and retains delayed-answer reads with a prompt-scoped row boundary. Old leading markers are accepted only with their complete body. (94ae631)
- **codex-mnemo**: Completed turns keep every actual user input, short answers, literal backslashes and code blocks. The shared Node writer saves each full turn under a project lock, rolls back partial writes, and retains failed turns in a private-redacted pending queue for the next notification. Failed writes no longer emit a successful `saved` trace. Concurrent storage validation rechecks disappeared files and Windows NTFS deleted-object paths while still rejecting external storage links. Completion is confirmed under the project lock when a duplicate delivery republishes a pending filename. (94ae631)
- **mnemo packages**: Installed adapter modules include their current installer, hooks, templates and runtime scripts. Reinstalling from an installed module no longer restores obsolete conversation writers. Recall recognizes the new record-end markers while retaining follow-up input with its answer. (94ae631)
- **codex-mnemo**: The Bash `save-turn` hook reads JSON from stdin when invoked without arguments. Previously, the last-argument expression expanded to the script's own path and the hook silently skipped the turn. (de64a9a)
- **installer verification**: Installed-hook checks pass JSON through a file descriptor on stdin. A disabled hook can exit without reading its input; a pipe could intermittently report `EPIPE` despite a successful opt-out check. Payload and exit-status checks remain intact. (de64a9a)
- **release tooling**: `bump_version.py` tells users to update CHANGELOG.md and stage and commit only the four release files. The former `git commit -am` instruction could include unrelated tracked changes; path-specific commits also exclude other staged changes. (21f986c)

### Documentation

- English, Korean, Japanese and Chinese READMEs describe the saving fixes and shared recovery contract. All five adapters require Node.js; Devin assistant capture also requires Python 3. (94ae631)

### Validation and Scope

- Windows Node suite: 250 passed, no failures or skips. Installed adapter storage and project-boundary checks: 24 passed. Packaging and standalone-install checks: 13 passed. Concurrent storage: 13 processes per burst, 10 successful bursts. Python recall and Codex reconciliation: 46 passed.
- WSL Ubuntu 22.04 / Node 22 / Bash: 34 passed, 19 platform-dependent checks skipped, no failures. Native Claude Code 2.1.286, Grok 1.0.50, agy and Devin 3000.11.3 each saved one user input and an `OK` answer in a new isolated session.
- The v7.0.5 Windows integrated installation passed all 12 final checks; the subsequent installed-adapter suite passed 24 checks. TermSnap's notify wrapper and connection were preserved.
- Failed pending records require a later saving event to reach Markdown. This release does not bulk-repair historical records for every CLI or certify every provider's native session/UI storage. macOS execution was not run. Unrelated local skill ZIPs are excluded.

## [7.0.4] - 2026-10-11

### Bug Fixes

- **mnemo**: The PowerShell Stop hook no longer drops the other CLIs' sections of `conversations/.mnemo-index.json`. The index is shared: the Claude hooks write `claude`, and the Codex reconcile tool writes `codex` and `codex_aborted`. `Add-UuidToIndex` rebuilt the file with only `version` and `claude`, so on Windows every saved Claude answer removed the Codex sections. It now updates `claude` and keeps every other top-level key as it is, including keys it doesn't know. When the index can't be parsed or its root isn't an object, the hook logs `index-read` to `.claude/mnemo-errors.log` and leaves the file untouched instead of overwriting it with an empty index. The conversation itself is still saved. This matches the Bash hook, which already kept other keys and skips the write when jq fails. No conversation records were lost: the Codex reconcile tool rebuilds its sections from the `*-codex.md` markers on every run. (fe37c62)

### Documentation

- The READMEs' recent changes gain a v7.0.4 entry. (f393b9b)

### Validation and Scope

- `scripts/tests/mnemo-claude-hook-inputs.test.js` gains two tests per shell. One checks that the Stop hook keeps `codex`, `codex_aborted` and an unknown nested section while adding its uuid. The other checks that a truncated index stays byte-for-byte unchanged and the error is logged. Against the previous hook the two PowerShell tests fail and the Bash ones pass. With this release all 10 tests in the file pass, and the full Node suite passes (228, no failures or skips). Python tests were not run; no Python code changed.
- Windows full installation passes all 12 runtime checks, and the installed `~/.claude/hooks/save-response.ps1` matches the source. The fix has not yet been observed on a real Claude session's Stop event.
- `install.sh` was not run on macOS or Linux; the Bash hook did not change.
- Unrelated skill zip files in the working tree are excluded from this release.

## [7.0.3] - 2026-10-11

### Bug Fixes

- **codex-mnemo**: `save-turn` no longer saves subagent turns as conversation turns. Codex runs the legacy `notify` hook when a subagent finishes a turn too, and the payload has nothing that marks a subagent: a captured subagent payload carried the subagent's own `thread-id`, empty `input-messages` and no `client`. The hook now finds the session file for the notify `thread-id` (`sessions/yyyy/MM/dd/rollout-…-<thread-id>.jsonl`; for UUIDv7 ids it looks only in the id's date folder and the day on either side, and it searches everything only for other ids). It skips the turn when the first `session_meta` marks a subagent, using the reconcile tool's `is_subagent` rule (an object `source`, `agent_path`, `parent_thread_id`, `forked_from_id`, or `thread_source: "subagent"`). Skipped turns also skip observations, the status notice and the Chronos continue loop, which could otherwise start `codex exec resume --last` while the parent turn is still running. The hook bridge still checks changed files. Turns without a session file, such as `codex exec` runs that keep no session, are saved as before. (b22f213)
- **codex-mnemo**: Injected context is no longer saved as the User turn. `save-turn` drops `input-messages` entries that start with the reconcile tool's `USER_INJECTION_PREFIXES` (AGENTS.md instructions, `<environment_context>`, `<turn_aborted>` and similar) and keeps the last remaining one. The Windows fallback runs when `input-messages` is empty or the answer is shorter than 5 characters. It now reads the thread's own session instead of the newest session in the folder, skips subagent sessions and ignores injected user messages. Before, it often picked a subagent session and saved its AGENTS.md instructions as the User text. (b22f213)

### Documentation

- `skills/codex-mnemo/SKILL.md` shows the subagent skip in the flow diagram and corrects the reconcile examples. The default run covers session files from the last 7 days, not just today. `--dry-run` skips the merge, so its removed and added counts are always 0; preview a full run with `--all --staging-dir <folder>`. The READMEs' recent changes gain a v7.0.3 entry. (b22f213, dfa2a2c)

### Validation and Scope

- New `scripts/tests/codex-save-turn-subagent.test.js` runs the PowerShell and Bash hooks against a temporary `CODEX_HOME`. It covers subagent sessions (current and `source`-only forms, UUIDv7 and other ids), injected `input-messages`, a session outside the date folders, a turn with no session file, and the PowerShell fallback. Against the previous hooks 5 of its 9 tests fail (the subagent, injection and fallback tests). With this release all 9 pass, and the full Node suite passes (224 including the codex-mnemo install check; no failures or skips). The Bash hook's python3 path (no jq) was checked by hand. Python tests were not run; the reconcile tool did not change.
- Windows full installation passes all 12 runtime checks, and the installed `save-turn.ps1|sh` match the source. A real `codex exec` that spawned one subagent ran through the installed notify chain. It logged `skip: subagent turn` for the subagent, and the parent's fallback read the parent's own session.
- `install.sh` was not run on macOS or Linux. To find the date folder, the Bash hook tries BSD `date -r` before GNU `date -d @`.
- Unrelated skill zip files in the working tree are excluded from this release.

## [7.0.2] - 2026-10-11

### Bug Fixes

- **mnemo**: The Claude Code Stop hook saves the `last_assistant_message` field from its hook input instead of the last assistant text line in the transcript. Claude Code writes the transcript in batches, so a hook that ran before the final line was flushed saved an earlier progress note and lost the final answer (1 of 310 Stop events in this project since 09-01). Older CLIs without the field still read the transcript. The transcript line's uuid is indexed only when that line holds the same answer, so a repeated call or `reconcile` matches the turn by its 80-character fingerprint and does not save it twice. (539407b)
- **mnemo**: The Claude Code UserPromptSubmit hook no longer saves machine-injected prompts as User turns: it skips `source: "system"` (task notifications, peer or channel messages, auto-continuation) and prompts that start with `<task-notification>`, since payloads may still omit `source`. Prompts with `user`, `sdk`, `loop_wakeup` or `schedule_wakeup` are kept. Notification turns saved before this release are left as they are. (539407b)

### Documentation

- Update the hook flow in `skills/mnemo/docs/memory-system.md` and add the v7.0.2 entry to the READMEs' recent changes. (539407b, e0f3c46)

### Validation and Scope

- New `scripts/tests/mnemo-claude-hook-inputs.test.js` runs the PowerShell and Bash hooks on a transcript that has not caught up, on input without `last_assistant_message`, and on system and notification prompts. Against the previous hooks 4 of its 6 tests fail (the 2 fallback tests pass). With this release all 6 pass, and the full Node suite passes (214; no failures or skips). Python tests were not run; no Python code changed.
- Windows full installation passes all 12 Claude, Codex, Antigravity and Grok runtime checks. The installed Claude hooks match the source and keep their Grok and Devin guards.
- Only the Claude Code hooks change. Codex `save-turn` already uses notify's `last-assistant-message` and Grok `save-turn` uses Stop's `lastAssistantMessage`. Antigravity's Stop input has no answer text, so it keeps reading the transcript. Devin reads its session database with retries.
- Unrelated skill zip files in the working tree are excluded from this release.

## [7.0.1] - 2026-10-11

### Bug Fixes

- **release-notes**: Stop running `git add -A` before the release commit, which could pull unrelated edits and untracked files (build output, archives, local settings) into it. The skill now stages `CHANGELOG.md` and the version files it updated and commits them with a pathspec, so changes already staged for other paths stay out of the commit and remain staged. Annotated tags pass `--cleanup=verbatim`; the default cleanup mode treated the CHANGELOG `###` section headings as comments and dropped them from the tag message. (201eab0)

### Documentation

- Add the v7.0.1 entry to the READMEs' recent changes. (f743126)

### Validation and Scope

- The full Node suite passes (208; no failures or skips), including version synchronization.
- In a scratch repository, the new commit step committed only the version file and a new `CHANGELOG.md` while a file staged beforehand stayed staged and an untracked archive stayed untracked; `--cleanup=verbatim` kept `### Features` in the tag message, which the default mode removed.
- Windows full installation passes all 12 Claude, Codex, Antigravity and Grok runtime checks, and the installed `release-notes` copies (including the source-only copies) carry the new commands with no `git add -A`.
- Unrelated skill zip files in the working tree are excluded from this release.

## [7.0.0] - 2026-10-10

### Breaking Changes

- **install**: Remove the custom-agent install pipeline; no custom agents ship. Native subagents handle delegation and skills own their procedures. The two skill-owned compatibility prompts (`chronos-worker`, `gotcha-analyzer`) are deleted, since their delegation rules already live in their skills, together with the agent-only scripts (`agent-catalog.js`, `agent-files.js`, `agent-install-policy.js`, `sync-claude-agents.js`). `--include-source-only-agents`, `--include-project-agents`, `--include-passive-agents` and `--include-broad-coding-agents` are accepted with an "ignored" warning. Install and uninstall now move agent files that match the 52 stale agent names (for example `~/.claude/agents/architect.md`) and `agents/references` to a timestamped backup folder, remove an emptied `agents/` folder, and delete the generated `AGENTS-CATALOG.md` (only when it carries the generator banner) and `.claude-agents-sync-manifest.json`. The Codex and Antigravity syncs read the previous manifest: recorded agent copies whose hash still matches are deleted, and edited ones are kept in `_olympus-preserved`. The three global rule templates no longer mention `AGENTS-CATALOG.md`. (165f741)

### Other Changes

- **agents**: Remove the 33 standalone reference agents under `agents/` and `agents/references/mermaid-patterns.md`. Since the entrypoint-only runtime (v5.0.0) none was installed, read by a skill or script, or spawned. Their names, plus `ai-ml` and the six same-name agents removed in v6.17.0, join `STALE_AGENT_FILES` so installs older than v5.0.0 clean them up. (c371a89)
- **mermaid-diagrams**: Move the `stateDiagram-v2` syntax that only `mermaid-patterns.md` carried into `skills/mermaid-diagrams/references/state-diagrams.md`; all eight diagrams render with Mermaid 11. (c371a89)

### Documentation

- Update the agent policy, counts and lists in AGENTS.md, both READMEs, QUICK-REFERENCE.md, SETUP.md, `docs/skill-registry-migration.md`, `docs/workflow-guide.md` and `docs/smart-setup-registry.json`, and add the v7.0.0 entry to the READMEs' recent changes. (c371a89, 165f741, 7272086)

### Validation and Scope

- The full Node suite passes (208; no failures or skips), including version synchronization. New tests cover legacy manifest cleanup (matching copies deleted, edited copies preserved, unrecorded user files kept), pruning of pipeline leftovers and ignored flags, and guard that no custom agent prompt ships again.
- Windows full installation passes all 12 Claude, Codex, Antigravity and Grok runtime checks. After the pipeline removal no CLI keeps `AGENTS-CATALOG.md` or `.claude-agents-sync-manifest.json`, the installed CLAUDE.md, AGENTS.md and GEMINI.md no longer mention the agent catalog, and no agent folder is created.
- NOT RUN: `install.sh` on macOS or Linux (checked only with `bash -n` and `install-sh.test.js`) and the Python suite (no Python code changed).
- `skills/*/agents/openai.yaml` (Codex skill UI metadata) and the non-agent `conversations/` and `memory/` folders under `~/.codex/agents/` are left alone. Unrelated skill zip files in the working tree are excluded from this release.

## [6.21.1] - 2026-10-10

### Other Changes

- **agents**: Remove the unused `ai-ml` agent source and its only reference file `agents/references/ai-code-patterns.md`. Since the entrypoint-only runtime (v5.0.0) it was never installed, no skill or agent read it, and no session spawned it; its Gemini "latest pattern" still taught `google.generativeai`, whose support ended on 2025-11-30. LLM API work follows the project SDK and official provider docs — the built-in `claude-api` skill in Claude Code, `openai-docs` in Codex and context7 for other libraries. The source-only policy drops it (redundant specialists 21 → 20), leaving 35 agent sources (33 top-level + 2 skill-owned), none registered by default. (0f6c8ea)

### Documentation

- Update agent counts and lists in AGENTS.md, both READMEs, QUICK-REFERENCE.md and `docs/smart-setup-registry.json`, and add the v6.21.1 entry to the READMEs' recent changes. (0f6c8ea, f0ba72a)

### Validation and Scope

- The full Node suite passes (208; no failures or skips), including version synchronization.
- Windows full installation passes all 12 Claude, Codex, Antigravity and Grok runtime checks. No installed skill, agent directory or catalog references `ai-ml` or `ai-code-patterns`, and the agent catalog still lists 0 installed agents.
- The local, untracked `claude-code-guide.html` still mentions `ai-ml`; it is not distributed. Unrelated skill zip files in the working tree are excluded from this release.

## [6.21.0] - 2026-10-06

### Features

- **aphrodite**: Connect website motion creation, reference capture and replication to the existing design workflow. The conditional motion engineering guide covers engine selection, frame timing, physical response, cleanup and reference measurement; scenes define their own input, intermediate-state and settling criteria. Reuse CSS/DOM, existing Motion/GSAP and Canvas/WebGL according to the scene, and replace universal spring settings and unsupported performance claims with scene-specific choices and actual measurement. No new skill entry point or registry change. (f9a5670)
- **motion measurement**: Add an original Python Playwright recorder for real pointer, drag, wheel, click and keyboard input, with input events and DOM or optional page state on the same timeline. Scene-specific `range`, `final`, `visits` and `settled` checks distinguish continuous transitions from dead interactions and immediate jumps. Missing or non-finite metrics fail; captures without criteria remain `UNVERIFIED`. Numeric results accompany visual, mobile and reduced-motion review. (f9a5670)

### Documentation

- Update the English and Korean READMEs and workflow guide. Publish the motion-web comparison, adoption boundaries, primary technical sources and reproducible validation results. The guide and recorder are independently authored; upstream text, code and assets are not included. (f9a5670)

### Validation and Scope

- The full Node suite passes (208; no failures or skips), including version synchronization. On Windows the test process uses Git Bash and GNU grep ahead of WSL in PATH.
- The installed Codex Aphrodite Python suite passes (18), including real Chrome input, continuous transitions, dead and jumping controls, scroll coordinate separation, Canvas state and reduced-motion checks.
- Windows full installation passes all 12 Claude, Codex, Antigravity and Grok runtime checks. All 39 changed skill files match their canonical sources. The `design-plan.zip` and `frontend-design.zip` release packages pass integrity and source-content checks.
- Upstream examples, real product websites, complete design runs in each native CLI and physical touch devices were not tested. Helper and installer execution evidence is distinct from those workflows.

## [6.20.0] - 2026-10-06

### Features

- **recipe**: Add `/recipe`, a user entry point that harvests something built well — a UI piece, a backend flow, an MCP tool, an infra script — as a recipe: `recipe.md`, the explanation an LLM reads to rebuild it (what people call `llm.md`: when to use it, the contract, the decisions and the traps), plus a sample that runs on its own. The library lives outside this public repository and outside projects (`CODE_RECIPES_DIR`, default `~/code-recipes`) and is shared by every CLI. Harvesting asks only for the reuse scope, strips the source project (brand values, real APIs, secrets, personal data, local paths), runs the sample and records the result, can have a context-free worker rebuild it, then checks and indexes it with `recipe-lib.js`. Aphrodite, frontend-design, Zephermine sections and Daedalus look recipes up and reference them as `recipe: <id>@<version>` instead of copying them. The common allowlist grows from 18 to 19 entry points (Claude 22 active, Codex/Antigravity 21, skills-only hosts 19). (ca7a608, 18a58b7)
- **mnemo**: Recall original questions and responses through existing tags, entry IDs, replacement decisions and evidence links, without vectors or added LLM calls (`recall.py`). The Doctor gains an explicit, backed-up `--upgrade-memory` mode for existing memories, the shared tools are bundled for every CLI adapter including Devin through the Claude package, and Devin's Korean assistant messages decode as UTF-8. (e7c913b)

### Bug Fixes

- **codex-mnemo**: The Codex install check accepts the renamed rules heading "과거 대화·결정 검색" as well as the older ones; the rename had made the install verification fail with "past search: no". The compatibility audit matches all three headings. (7acef01)

### Documentation

- Describe `/recipe` in the English and Korean READMEs (v6.20.0 highlight, workflow row, Reuse section) and name Devin's worker role (`run_subagent` profile `subagent_general`) in the recipe skill, with a contract test for all five CLI roles. (1c91acb)
- Explain conversational recall and the five-CLI memory upgrades. (aa6585e)
- Update the skill inventory counts across the docs and refresh the TermSnap CodeMap rules block. (18a58b7, 5879b6f)

### Validation and Scope

- The full Node suite passes (208) and the Mnemo Python suite passes (243). Windows full installation passed all 12 installed runtime checks, and the installed Claude, Codex and Antigravity skill homes carry `recipe`, Zephermine's `mcp-spec-guide.md` and Argos Phase 3A; Grok and Devin read the Claude home.
- The first harvested recipe (`infra/working-python-runtime`, from this repository's hooks) passed its sample tests, the library check and a context-free rebuild in Node.
- Local skill zip files are excluded from this release.

## [6.19.0] - 2026-10-05

### Features

- **zephermine**: Add a separate MCP contract, `mcp-spec.md` (Step 17A), so programs are designed to be driven by an LLM as well as by people. It is written for web, server and local programs (libraries and static sites record why not), while `api-spec.md` stays the HTTP contract. The spec starts from an agent-task table built on what the agent knows (an email or a shop name, not an id; derived from screen actions and flagged as an open question when the interview has no agent use cases), fixes the server (transport, process, auth, call limits, audit) and defines each tool. Exposure is off by default. Tools wrap REST endpoints by name and parameter names instead of copying schemas, and local programs without REST wrap the internal commands the UI also calls, never the database. The conventions cover MCP annotations (the spec defaults to the most dangerous values), per-tool limits and duplicate guards for outbound sends, an agent-invoked marker with a write audit log, model-facing error text, and change review (opening a tool or lowering its risk needs user confirmation). `api-spec.md` gains Frontend Caller `mcp` and a `MCP Tool` summary column, and tables with no screen now get only their data-entry paths. (70f7163)
- **workpm**: Daedalus fixes the MCP conventions in Phase 1, reviews them, and decides in the proposal whether a new human-facing feature opens as a tool. (70f7163)
- **argos**: Phase 3A audits implemented MCP tools against `mcp-spec.md`. Tools only in code are unapproved exposure; bypassed targets, credentials broader than the caller, unlimited outbound sends, missing confirmation text and returned masked personal data also fail. Unverifiable items are reported as `UNVERIFIED`, and missing spec criteria as design follow-ups. (70f7163)

### Documentation

- Describe the MCP contract, Daedalus MCP conventions and Argos Phase 3A in the English and Korean READMEs. (9a7c55e)

### Validation and Scope

- Blind runs on toy projects caught every planted trap: a web library with REST (9), a local Electron+SQLite ledger without REST (8), and a seeded-defect MCP server for Argos (6 defects plus one clean control tool). The gaps the runs reported are folded into the guides; the runs were not repeated afterwards.
- On the committed tree the node suite passes except the 9 Mnemo root/hook tests that fail in any temporary worktree (the previous release fails the same 9 there). In the working copy those pass. The one installer check that failed there, codex-only `install.bat`, comes from uncommitted Mnemo edits by another session: it passes on the previous release and with only this change applied.
- Unrelated uncommitted Mnemo edits, local rule edits and skill zip files are excluded from this release.

## [6.18.1] - 2026-10-03

### Refactoring

- **zephermine**: Make `schema-design-guide.md` the single source of the DB-First rules. v6.17.0 had moved the database-schema-designer agent's rules into `skills/database-schema-designer/references/db-first-design.md`, but most of that content already lived in the zephermine guide. The parts only the copy had (the extended DB matrix with partial-match search, IP, timestamp, audit-trigger and migration-tool rows, the audit-column template and the ERD relationship notation) are merged into the guide, `db-first-design.md` is deleted, and database-schema-designer now points at the zephermine guide instead of keeping a copy. (71f481b)

### Validation and Scope

- The full test suite passes (190). Windows full installation passed all 12 installed runtime checks, and the installed skills no longer reference the deleted file.
- Existing unrelated local rule edits and skill zip files are excluded from this release.

## [6.18.0] - 2026-10-03

### Features

- **workpm**: Apply zephermine's API conventions on the Daedalus path, which builds without a zephermine spec and so never passed through the section files that carry them. Once a proposal is approved, Phase 1 fixes the conventions: the planning dir's `api-spec.md` if present, otherwise the `## Conventions` of zephermine's `api-spec-guide.md` (paginated lists with a size cap and sort allow-list, one coded error format, naming and dates). List APIs get their pagination behaviour as acceptance criteria, worker briefs carry the conventions, the review checks pagination, N+1 queries, filter/sort indexes and the error format, and tests cover the size cap and a rejected sort. The MCP path also gains the "fix completion criteria" step the native path already had. (2e1c953)

### Documentation

- Note in the English and Korean READMEs that Daedalus API work follows the same list and error conventions. (2e1c953)

### Validation and Scope

- A new contract test keeps both Daedalus paths pointed at the single rule source; the full test suite passes (190). Windows full installation passed all 12 installed runtime checks.
- Existing unrelated local rule edits and skill zip files are excluded from this release.

## [6.17.0] - 2026-10-03

### Features

- **zephermine**: Make acceptance criteria a contract between design and build. Every section's criterion carries a stable ID (`AC-NN-k`), an observable behaviour, a trace (problem, screen, endpoint, role) and a verification. Step 22A collects them into `checklist.md`; Step 23 checks that every problem has an AC, every AC can be verified, QA references exist and no two AC contradict, and fixes gaps while still in design. Poseidon (Claude and Codex), Daedalus (native and MCP) and Chronos record progress in one `checklist-status.md` ledger with `proved`/`weak`/`missing`/`contradicted` and executed evidence; only an all-`proved` ledger counts as done. Argos Phase 4A re-runs the evidence and separates contract defects from unbuilt work, Clio counts unmet AC as a NO-GO blocker, and Zeus logs the proved ratio. (4ac9869)
- **zephermine**: Derive `api-spec.md` from a screen data-requirements table instead of the DB schema alone. Every list endpoint is paginated (offset `page`/`size` + `total` by default, cursor for feeds, size cap, sort allow-list), errors use one coded envelope `{ error, message, details }`, list filter/sort columns, including server-fixed conditions, are backfilled into the index table and DDL, and Step 23 checks screen-to-API coverage. Section files carry these conventions and a Quality Gate for pagination, N+1 queries, indexes and error format; api-tester requires pagination and sort checks for list APIs. (d0b4bfd)
- **autoresearch**: Judge final acceptance on 1-2 holdout inputs that an isolated keeper creates and runs and the optimizer never sees. The same grader scores the holdout baseline and each gate; a 20%p gap to the optimization score is treated as overfitting, a drop below the holdout baseline restores the original skill, and any leaked holdout content forces new inputs before the next gate. (a341c48)

### Bug Fixes

- **agent-team**: Check file ownership against a baseline recorded before Wave 1 (`git stash create`, or HEAD when clean, plus the pre-existing untracked files) instead of `git diff HEAD~{N}`, which was undefined because the team never commits mid-run and missed new files. Changes are classified as `CONFLICT` (same Wave), `SHARED` (sequential Waves), `UNOWNED` or `UNREPORTED`, and the Codex adapter gained the same check. (4bb8fcc, 4ac9869)
- **release**: `scripts/bump_version.py` reads and writes the plugin manifests as UTF-8 and keeps LF endings, so it no longer crashes on Korean Windows. The manifests, stuck at 6.14.1 since 6.15.0, are synced to this release. (58f427c)

### Refactoring

- **agents**: Remove six custom agents that duplicated same-name skills (`api-tester`, `code-reviewer`, `database-schema-designer`, `dotnet`/`fullstack`/`wpf-coding-standards`). The DB-First rules moved to `skills/database-schema-designer/references/db-first-design.md` and the coding-standard rules to each skill's `references/rules.md`. Agent sources drop from 42 to 36, and a test now forbids an agent that shares a skill's name. Users who opted into source-only agents lose these six; the same guidance remains in the skills. (7d5073b)

### Documentation

- Update the four language READMEs, setup guide and workflow guide for the acceptance contract, API conventions, team checks and agent counts. (1dcad36, 7d5073b, d0b4bfd, 4ac9869)

### Validation and Scope

- Each change was run end to end with blind executors on toy projects. The API-spec guide produced screen tables, paginated list endpoints, coded errors and partial/trigram index backfill, and surfaced six spec gaps before implementation. The ownership check classified nine files correctly where `HEAD~1` failed and `HEAD` gave a false positive. The holdout gate blocked a success claim when a first-line length rule did not generalize. The acceptance contract caught an unowned problem, an unverifiable AC and a dangling QA reference; the Lead refused completion at 4/5 with a contradictory AC parked; Argos caught a regression slipped in after the ledger was written. Gaps found in these runs were fixed before release.
- The full test suite passes, including the version-sync check that had failed since 6.15.0. Windows full installation passed all 12 installed runtime checks.
- Still open: overlapping retry counts in Poseidon, confirmations when no user can answer, and branches for environment-caused test failures. Existing unrelated local rule edits and skill zip files are excluded from this release.

## [6.16.0] - 2026-09-29

### Features

- **devin**: Add native `UserPromptSubmit`, `Stop`, and `SessionEnd` Mnemo hooks for Devin CLI. Reuse Claude skills, save project conversations to `conversations/*-devin.md`, read assistant replies from Devin's local session database, and avoid duplicate Claude hook writes. The default installer configures the adapter when Devin is detected. (ce4bf05)

### Documentation

- Document Devin's Claude skill compatibility, Mnemo installation and verification, and the limits of its support tier in the four language READMEs and setup guide. Update the public skill inventory to 102 sources, including 78 source-only modules. (ce4bf05)

### Validation and Scope

- A live Devin CLI 3000.11.3 turn on Windows saved one user prompt and one assistant reply without a duplicate Claude record. The related Devin, source-only policy, and portable-host tests passed (21); installer tests passed (29). `node skills/devin-mnemo/install.js --check`, `bash -n install.sh`, and `git diff --check` passed.
- macOS and Linux runtime capture is not yet verified. Existing unrelated local rule edits and skill zip files are excluded from this release.

## [6.15.0] - 2026-09-29

### Features

- **aphrodite**: Add a low fidelity wireframe decision gate before visual exploration. Render desktop and mobile screens, then record evidence for hierarchy, structure, flow, consistency, and clarity. Visual candidates that change the primary action or information order return to this gate. Wireframes use readable sample content and simple shapes, without requiring a separate image for each element. (2474807)

### Documentation

- Update the four language READMEs and workflow guide. Add a coffee ordering example with a decision record, interactive HTML wireframe, and mobile and desktop captures. (2474807)

### Validation and Scope

- Windows full installation passed all 12 installed runtime checks. The Aphrodite skill passed validation, six Experience Contract tests and ten source only routing tests passed, and browser interaction checks confirmed adding a product and navigating from a sold out item to an alternative. `git diff --check` passed.
- The coffee example is a wireframe demonstration; search, category filters, and final checkout are layout only. Existing unrelated local changes were excluded from this release.

## [6.14.1] - 2026-09-27

### Bug Fixes

- **hooks**: The edit-time anchor index rebuild in `save-tool-use.ps1`/`.sh` looked only for `python`, so it never ran where `python` is the Windows Store alias (a name that exits 9009), and likely not on macOS, which ships only `python3` by default (not measured on a Mac). It now uses the first of `python`, `py`, `python3` whose `--version` succeeds, the same rule the reconcile hook and `install.js` already used. The PowerShell hook also quotes its arguments; `Start-Process` split project roots with spaces such as `Visual Studio 2022`. (a11c81e)
- **hooks**: `validate-api.ps1`/`.sh` picked `python3` first, so on a PC with the Store alias every `.py` file under `api/` or `routes/` was reported as a syntax error. The same probe now chooses a working interpreter. (a11c81e)
- **mnemo**: `install.js --check` now names the commands it tried, points out names that exist but do not run (likely Store aliases, with where to turn them off), and gives install commands for Windows, macOS, and Linux. Python is still optional and never counted as an install failure. (c2b6183)

### Documentation

- **mnemo**: The handoff memory reference and the four Mnemo `SKILL.md` files tell the agent to try `python`, `py`, then `python3`, and to report `NOT RUN — Python 없음` only when all three fail. A session that tested only `python` reported the handoff tools as unavailable on a PC where `py` may have worked. (cc2c89f)

### Validation and Scope

- New `mnemo-python-stub.test.js` puts failing `python`/`python3` stubs first on PATH and checks both anchor hooks rebuild the index for a root with spaces and both API hooks accept a valid file and still reject a broken one; all four fail on the previous hooks. `mnemo-optional-runtime.test.js` runs the health check with the real Store alias folder first on PATH (finds `py`) and alone (prints the guidance). Node tests passed (155 plus the Codex Mnemo install check). Windows full installation completed with 12 installed-runtime checks passing, and `install.js --check` reports no drift.
- Not run: `installers.test.js` (no skill count change), a macOS run of the anchor hook, and an end-to-end check on the PC that reported the Store alias.

## [6.14.0] - 2026-09-27

### Features

- **mnemo**: In projects with a TermSnap component map (`codemap/component-map.json`), `create_handoff.py` adds a `Component map:` line to Session Memory Review. It reads only TermSnap's `codemap/components/owners.json` contract and reports this session's files with no owning component, files that need the map regenerated, a contract older than the map, and map errors. Projects without a map get no line; a map without a readable contract gets `NOT RUN`. The skill never edits the map or re-implements TermSnap's source rules. (e58271e)
- **mnemo**: A file in neither `owners` nor `uncovered` counts as needing regeneration only when its top-level folder and extension appear in the contract, and mnemo records (`memory/`, `conversations/`, `docs/handoffs/`) and `codemap/` are excluded, so a handoff's own edits do not trip it. Renames are judged by the old path because `git mv` keeps the modification time. Session files come from observed Edit/Write; git untracked files are the fallback when there are no observations, and the line says so. (e58271e)
- **mnemo**: `validate_handoff.py` warns, without blocking, when the line's findings carry neither `→ 배정함:` (assigned) nor `→ 보류:` (deferred). (e58271e)

### Bug Fixes

- **mnemo**: Record paths lost the dot of dot folders. `lstrip("./")` removes a character set, so `.github/ci.yml` became `github/ci.yml` and `../x` became the root file `x`; observed edits under dot folders dropped out of Files Modified and anchor lookups for them never matched. Only leading `./` and `/` segments are stripped now, and paths that climb out of the root are dropped. The same fix applies to `scripts/build_plugins.py`. (28b13e1)
- **mnemo**: `python -m unittest tests.x` failed on machines where another package had installed a top-level `tests` package into site-packages. The Mnemo and Codex Mnemo test folders are now regular packages; running from the project root with `discover -s` works as before. (270258e)
- **mnemo**: Handoffs created from the Codex and Antigravity installs skipped the anchor index rebuild (`SKIPPED — build_anchor_index 없음`) because `build_anchor_index.py` was never in the shared adapter file list. It now ships to every adapter, and the adapter install test checks that a handoff reports `Anchor index: RAN`. (7816815)

### Documentation

- Update the handoff memory reference with the agent's assign-or-defer procedure, the manual handoff template, `SKILL.md`, and the four language READMEs. (e58271e)

### Validation and Scope

- Mnemo Python tests passed (199, 21 new), including a git rename fixture, a case where memory, handoff, and map edits made in the same session are not reported, and Windows and macOS path forms for the dot-folder fix (the three path tests fail on the previous code). Both `discover -s` from the root and `python -m unittest tests.x` from `scripts/` pass on a machine with a shadowing site-packages `tests`. Routing, sync-policy, and Mnemo Node tests passed (90). Windows full installation completed with 12 installed-runtime checks passing; the installed Claude, Codex, and Antigravity copies of the generator, validator, and references match the source, and Grok reads the Claude copy.
- Against the real linuxserverai `owners.json` (2,829 owners, 0 uncovered), both the observation path and the git fallback report OK with no false regeneration.
- Known limits: end-to-end use needs a TermSnap release that writes `owners.json`; until then such projects show `NOT RUN`. A brand-new top-level source folder is not flagged until the map is regenerated, which then reports it as unowned.

## [6.13.0] - 2026-09-24

### Features

- **mnemo**: Warn at handoff validation when a memory entry the current session touched never reached that session's tag lines, or was written as `arch-057` instead of the colon form. Reserved fields now include `learned:NNN` and `gotcha:NNN` alongside `arch:NNN`, and entry files are named `NNN-slug.md` so every entry has a key. The warning never blocks a handoff. (49dc8f6)
- **mnemo**: Scope the check to the handoff's own session. The session ID comes from the origin evidence (`session <uuid>` or `Session ID: <uuid>`); touched entries come from that session's observed Edit/Write plus entry files changed inside its time window (Bash-made edits included); tag lines come from the same window. Without a session ID, or without observations (Codex), the whole day is used and the warning says so. `create_handoff.py` likewise fills Files Modified from only that session's observations when the origin evidence names a session. (49dc8f6)

### Documentation

- Update the Claude, Codex, and Antigravity rule templates, the handoff memory reference, and the four language READMEs. (49dc8f6)

### Validation and Scope

- Mnemo Python tests passed (178), including a two-session same-day reproduction; routing and Mnemo Node tests passed (66). Windows full installation completed with 12 installed-runtime checks passing, and all four installed validator copies match the source.
- Against real handoffs: the 2026-09-23 handoff reports its missing `learned:031` and the `arch-057`/`arch-056`/`learned-031` spellings; an earlier same-day session is not blamed for this session's entries.
- Known limits: Claude conversation files carry no per-turn session marker, so sessions that overlap in time can mix tag lines. Codex has no per-tool observation and falls back to file modification times.

## [6.12.1] - 2026-09-23

### Bug Fixes

- **installer**: Install only `context7` and `playwright` by default for Claude, Codex, and Antigravity. Chrome DevTools MCP remains available by explicit request; uninstall still recognizes older installer registrations. (dcd3376)

### Documentation

- Update the four language READMEs, setup guide, and MCP guide with the new default and per-CLI optional installation commands. Correct the Chrome DevTools package name and Claude scope example. (dcd3376)

### Validation and Scope

- Windows full installation completed with 12 installed-runtime checks passing. Chrome DevTools MCP remained absent from Claude, Codex, and Antigravity after reinstall. Installer and version tests passed (30 tests); `install.sh` syntax and `git diff --check` passed.
- Existing Chrome DevTools registrations are not removed by a normal reinstall. Explicit `install-mcp*.js --all` still includes the optional server.

## [6.12.0] - 2026-09-22

### Features

- **mnemo**: Bundle Mnemo-owned session learning, project-local skill candidate selection, and bounded comparative evaluation in all four adapters. Standalone installation no longer needs the shared skill-evolve, autoresearch, or memory-distill procedures; their existing callers remain unchanged. Handoffs record candidates without starting an optimization loop. (eb31dc7)

### Bug Fixes

- **mnemo**: Require paired `--origin` and `--origin-source` evidence for handoff origins. Leave unconfirmed origins as TODO and link previous handoffs only through explicit `--continues-from`, avoiding unrelated prompts from combined daily conversations. (eb31dc7)
- **installer**: Load the improvement bundler only when synchronizing a Mnemo adapter, preserving minimal skill libraries that do not include Mnemo. (eb31dc7)

### Documentation

- Update English, Korean, Japanese, and Chinese README guidance with installation, the dedicated improvement workflow, and remaining implementation boundaries. (eb31dc7)

### Validation and Scope

- 29 installer, routing, policy, and version tests passed; all four skill frontmatter checks passed. Handoff Origin regression tests passed (21 tests).
- All four actual local Mnemo installations passed installation diagnostics; 40 key files matched their canonical sources. Installed-tool checks passed (4 tests), including handoff generation from all four adapters without a source checkout.
- Project instruction-block auto-initialization and doctor integration for improvement candidates remain unimplemented. Live LLM improvement quality has not been measured. No Jev API is used.

## [6.11.1] - 2026-09-20

### Bug Fixes

- Prevent Windows SMB network timeout on UNC and protocol-relative paths in `mnemo_doctor.py`. When inspecting memory entries, tokens starting with `//` (such as `//github.com/...` or `//developers.openai.com/...`) and `\\` were treated as absolute file paths and triggered `os.path.exists()` calls, causing Windows to attempt SMB network resource lookups with severe connection timeouts (30-60 seconds per token) and hanging doctor diagnosis. Early guards in `_is_absolute_text` and `_canonical` bypass UNC lookups, reducing diagnosis run time from minutes to 3 seconds on Windows while keeping all 39 tests green.

## [6.11.0] - 2026-09-20

### Features

- Keep decisions open. `CURRENT` only ever meant "not yet replaced", never "still true", so a decision nobody thinks to refute quietly becomes a habit: of 56 live architecture entries only 4 stated what would change their mind, and one carried a claim contradicted by its own runtime's documentation for 165 days without anything noticing. Entries now carry `reopen-when:` - not an expiry date, but the condition that would reopen the argument, so the next person starts from that point instead of from zero. `none - <reason>` is a valid answer and is itself an open record.
- Separate the two ways a decision decays. Our own design ages when its stated condition changes, which `reopen-when:` already covers. A decision resting on an external fact - another runtime's behaviour, a vendor's documentation - ages while we do nothing at all, so entries citing external sources also carry `last_verified:`, the day the fact was last measured. `mnemo_doctor.py` gains a 17th check that lists live entries with no reopening condition and external entries whose verification is missing or older than 90 days.
- Correct the record the new check was built to catch: entry 013's line "neither Codex nor Gemini has PostToolUse" is superseded by measurement - Antigravity documents `PostToolUse` and Grok loads Claude's `post_tool_use` hook directly. Only that line is replaced; Codex's structural limit (a single turn-level `notify`) remains current, and today's entries carry their own reopening conditions and verification dates.

## [6.10.0] - 2026-09-20

### Features

- Give memory a thread back to its evidence. A memory entry is a claim and the conversation is its evidence, but nothing linked them: across 260 entries only 2 carried an evidence line, 45 links no longer opened, and 97 named their code anchors in prose that no index can read. Entries now hold `evidence:` (conversation file + turn time), `alternatives:` (what lost, on what argument, and what would bring it back), `depends-on:`, `sources:` and `files:`, written at the moment a decision crystallizes rather than afterwards - the moment you know both the old and the new state is the only one. The rule lands in the Claude, Codex and Antigravity rule templates; Grok inherits it through Claude compatibility.
- Answer the far more common opening move. Memory is indexed by meaning, which serves "didn't we do this before?" but not "this broke, fix it" - that request carries no words to search with, only a target. `build_anchor_index.py` derives the reverse index from `files:` lines (falling back to prose anchors, so entries written before the contract still resolve) and answers `--file <path>` by rebuilding live, so the lookup itself can never be stale.
- Deliver that lookup without being asked. Right after a file is edited, a hook hands the model the decisions resting on it, once per file per session. Three runtimes, three mechanisms, one experience: Claude uses `PostToolUse` `additionalContext`; Grok loads the same Claude hook and accepts the same schema, so the `GROK_HOOK_EVENT` guard was narrowed to let `post_tool_use` through while conversation saving stays with `grok-mnemo`; Antigravity cannot inject from `PostToolUse` (its output must be an empty object), so the existing `PreToolUse` safety hook records the path and a new `PostInvocation` mode replays it through `injectSteps`. Codex has only a turn-level `notify` and keeps the rule and the scaffold instead.
- Fill the handoff fields nobody could remember. `Origin` is taken from the session's first user turn (marked as an estimate - 4 of 37 handoffs had ever carried one), `Files Modified` from the observation log as well as git so it survives in a repository without git, and the entries resting on the files you touched are offered as supersede candidates - the scaffold proposes, it never claims. The scaffold also rebuilds the anchor index, which is what keeps the lookup fresh on the CLIs that have no per-tool hook.
- Make the doctor a returning physician rather than a first visit. `--chart` appends the visit to `memory/.mnemo-doctor-chart.md` and the next one reports only what changed; days judged irrelevant can be closed there and are not raised again. Three checks join: entry evidence, decision lineage (a `SUPERSEDED` with no reason, a `CURRENT` entry resting on a superseded one) and unattached conversations - of 145 recorded days, 98 reach no trunk at all and the 31 richest in decision vocabulary are ranked for review. A handoff now runs the doctor when the last visit is over 30 days old, not only when architecture memory is missing, because on a mature project that condition never fired.
- Gate what belongs to this session at the handoff and leave the backlog to the doctor. `validate_handoff.py` blocks a supersede target that does not exist and warns when a session recorded decisions but touched no memory entry that day.

### Notes

- A plain diagnosis still writes nothing and `--fix` still repairs only the same three mechanical things; recording a visit and promoting prose anchors into `files:` lines are separate flags (`--chart`, `--promote-structure`), and promotion preserves each file's line endings and never infers a lifecycle from a `SUPERSEDED` marker in the body.
- Hook budget, measured on Windows: an empty process costs 172 ms, the same work inside an already-running hook costs 6 ms, and a full index rebuild costs 400 ms. So the lookup rides hooks that already run, rebuilds only when an entry changes, and never calls a model - `memory/architecture/057` carries the numbers and the conditions that would reverse the decision.

## [6.9.0] - 2026-09-18

### Features

- Record paths inside Mnemo records relative to the project root. Storage *location* was already re-resolved on every hook call, but the stored *content* copied tool input verbatim, so files inside the project were logged as `D:\git\...` and handoff headers carried the machine-specific root. `hooks/save-tool-use.sh|ps1` now relativize `file_path`/`notebook_path`/`path` before writing the tool log and observation input (paths outside the root and `command`/`content` bodies stay untouched), `create_handoff.py` writes `Project: <folder name>`, and `check_staleness.py` derives the root from the handoff file location instead of the header. Only Claude hooks record path fields; Codex, Antigravity and Grok hooks never did.
- `mnemo_doctor.py` gains a 13th check, "absolute paths inside records", and a third mechanical `--fix`: handoff `Project:` headers, tool-log Edit/Write lines and observation path fields under the current root are rewritten relative (per-file `.bak-<stamp>`, observation line count preserved). The root is the current root only - headers that point elsewhere (a nested repo split out later, a predecessor project inherited by folder copy, a discarded worktree) are reported and kept, and annotation text after the path survives. Memory prose is reported, never rewritten.
- Tests: `scripts/tests/mnemo-relative-paths.test.js` runs the shipped bash and PowerShell blocks (roots are passed via stdin JSON because Git Bash rewrites POSIX-looking arguments), plus handoff-root and doctor cases; docs updated in `memory-hygiene.md`, `SKILL.md`, `README*.md`.

## [6.8.0] - 2026-09-17

### Features

- Add the Mnemo memory-hygiene tools under `skills/mnemo/scripts/`: `mnemo_doctor.py` (12 checks; `--fix` repairs only the distill baseline and tag-name lifecycle links rewritten to `[[NNN-slug]]` when exactly one entry matches), `harvest_lineage.py` (per-file when/why/how derived from handoffs - the file path is the lineage key), `check_memory_anchors.py` (anchor existence with CodeMap move candidates and structural context classes), `split_memory_file.py` (an oversized `memory/X.md` becomes `X/NNN-slug.md` plus `index.md`, with backups and link rewiring) and `reclassify_observations.py` (moves observations the old hook misfiled while preserving the distill delta). Memory rots silently because `memory/`, `docs/` and `codemap/` sit outside git; these turn that rot into visible, mostly mechanical work.
- Add an `Origin` section to the handoff contract - why the work started - required for feature-bearing sessions like the composition diagram and pre-filled from `--continues-from`. `create_handoff.py` now runs the doctor conditionally when no architecture memory exists; the shared procedure lives in `references/handoff-memory.md`.
- Restructure `skills/mnemo/SKILL.md` into four functions (store, index, handoff, hygiene), move tool details to `docs/memory-hygiene.md`, add a "what runs when" workflow table to the README, and make `install.js` report Python as an optional runtime instead of treating its absence as a failed install.

### Bug Fixes

- Classify tool observations by error shape at the start of a line instead of any `error|fail` word anywhere in the output. Edit and Write responses echo the edited file and Bash output carries whatever `cat` printed, so a successful edit touching a `Failed(` call or an `Error` enum was filed as a failure - 98-99% of recorded errors in two projects. Replayed on 4,736 observations, the old rule flagged 1,049 and the new one 27.
- Preserve the distill baseline across observation-log rotation in all six Claude, Codex and Grok hooks (negative baselines are valid), so a rotation no longer silences the distillation reminder by pushing the delta below zero.
- Stop the save hooks from recreating a flat `memory/X.md` scaffold when the split `X/index.md` already exists; the stub and the split copy were coexisting with no canonical version.

## [6.7.1] - 2026-09-14

### Bug Fixes

- Scan the whole project in Hestia instead of `src/ app/ lib/`. Every phase was pinned to those three roots, so a `services/`, `packages/` or non-JS layout reported zero dead code, zero LOC and an empty simplification-debt ledger while looking like a clean result. One SCAN_ROOT - the path argument when given, the whole project otherwise - and shared ripgrep type and exclude sets now drive every phase.
- Exclude `node_modules` explicitly, since ripgrep only skips it when a `.gitignore` says so, and pass file lists NUL-separated. ripgrep prints Windows paths with backslashes, xargs consumed them as escapes, and the suppressed error turned a total measurement failure into a plausible `0 total`.

## [6.7.0] - 2026-09-14

### Features

- Apply the minimal-implementation ladder - YAGNI, then codebase reuse, the standard library, native features, existing dependencies, and only then minimal new code - as an always-on rule in the four-CLI global instruction surfaces. It previously lived in an invoke-only reference and stopped applying once custom agents dropped to zero under the entrypoint-only runtime.
- Record a deliberate shortcut with `// minimal: <cap> - <upgrade trigger>` under the same always-on rule, so the marker gets written without calling a skill. Claude, Codex and Antigravity carry the rule in their own canonical template; Grok inherits it through the shared Claude rules rather than a copied body.

### Bug Fixes

- Widen Hestia's minimal-marker harvest from `src/ app/ lib/` to the whole project with rg, so markers under `scripts/`, `services/`, `packages/` or a non-JS layout still reach the simplification-debt ledger. HTML comment markers are now matched by the file-type filter as well.

## [6.6.0] - 2026-09-14

### Features

- Split Zephermine sections by feature rather than by layer, so one section owns that feature's data, API, screen and tests and can be opened and fixed on its own. Layer splits are rejected unless an existing codebase forces them, and the reason is recorded.
- Allow shared-foundation sections only for what two or more feature sections genuinely share, recorded with the sharing list. A common module with a single consumer goes back into that feature.
- Give each section a Module Contract stating Provides, Consumes, Owns and Composition Point. The existing Dependencies list is relabelled as build order, while the contract owns runtime composition.
- Record the runtime harness in the section index: the composition point, how each module registers, the interface it satisfies, and where that contract is tested. Use the project's existing router, DI container, plugin registry or event bus, and build a new harness only when none exists.
- Route roles whose screen column says "separate screen" into their own section, and replace the layer-based example index with a feature-based one in which every feature section is parallelizable.
- Ask interview questions in the industry's own vocabulary rather than system terms, which is distinct from the existing rule about explaining jargon in plain words. Vocabulary comes from the user's own wording first, then research, then the global domain dictionary read-only, because domain experts and the dictionary only exist after the interview.

### Verification

- Verify at step 23 that the harness exists, every feature section filled all four contract fields, no two sections claim the same Owns, and any layer split has a recorded rationale.
- Confirmed by running a plan through steps 19 and 20: six feature-vertical sections registering into the existing router. The contract check surfaced a consumed symbol that no section declared in Provides, which a dependency list alone cannot detect, and three planted defects were each caught: overlapping Owns, emptied Provides, and one module registered from two sections.

## [6.5.0] - 2026-09-14

### Features

- Ask for system roles during the Zephermine interview (block C-R): which principals sign in, what each one does, what it must never do, and whether a role needs a separate screen or only different permissions on a shared one.
- Treat the screen-separation answer as a critical question, because separate screens change section count and implementation scope.
- Apply role defaults without asking and mark them inferred: one full-access superadmin, higher roles inheriting lower permissions, owners reading and editing their own data, a guest role when public pages exist, and a service account when scheduled work exists.
- Record the answers in the Soft Gate 1 summary and the interview transcript with an answered/inferred column, and widen the spec Role Inventory to main duties, forbidden actions and screen handling.
- Route roles marked "separate screen" into their own section during section splitting.
- Read the Zephermine Role Inventory and RBAC matrix from Aphrodite phase 0-1 so role IDs and denial behaviour are inherited instead of invented. The two skills previously shared no path reference.
- Draw per-role wireframes in Aphrodite phase 4-1-1: shared-screen roles get an element by role variant grid valued visible, hidden, disabled or read-only, and separate-screen roles get their own layout blueprint file.
- Keep hidden and disabled distinct, since hidden conceals that a permission exists while disabled admits it and blocks, and check whether removing a role empties the screen or removes its CTA.

### Verification

- Require a Role Variants section in the experience contract validator whenever System Roles is declared and not NOT APPLICABLE, and reject a variant grid that states no visibility operation. Verified against five fixtures covering no roles, missing variants, wrong vocabulary, a correct grid, and NOT APPLICABLE.

## [6.4.0] - 2026-09-14

### Features

- Add a Role Inventory table to the Zephermine spec Context Map as the single source of role IDs for every downstream artifact. It is kept separate from the stakeholder table, which includes people who never sign in and omits system-only principals such as anonymous visitors, batch service accounts and superadmins.
- Replace the single role table in operation scenarios with role definitions, an RBAC matrix (role x resource x CRUD) and a denial-behaviour table covering hidden, disabled, read-only, 403 and 404-masked outcomes.
- Draw role lanes in process flow diagrams with permission branches and denial paths carried through to a terminal node.
- Generate two conditional diagram types alongside the mandatory flowchart: stateDiagram-v2 for entities with three or more transitions, with the acting role named on each transition label, and sequenceDiagram for external ecosystem integrations.
- List allowed roles per API endpoint, add a Roles table and an allowed-role column to the endpoint summary, and document the 403 response.
- Ask in the interview which stakeholders actually authenticate, and probe for system-only principals, so the Role Inventory is not left empty.

### Verification

- Check role-name consistency at Zephermine step 23 across spec, DB schema, API spec, flow diagrams and operation scenarios. A role found only in a downstream document is treated as a missing-role signal and backfilled into the spec, so the check still holds when the domain dictionary is NOT APPLICABLE.
- Skip every RBAC artifact for single-role or unauthenticated projects by recording NOT APPLICABLE: single role, leaving CLI and library plans unchanged.

## [6.3.0] - 2026-09-14

### Features

- Add optional Korean GS certification preflight with separate grade 1 and grade 2 profiles, official source references, and ISO/IEC 25023, 25041, and 25051 context.
- Execute reviewed project assertions through a Python evidence runner; keep missing criteria, unexecuted cases, and open defects out of readiness claims.
- Connect GS-specific Clio document review and Argos evidence audits only when GS preparation is requested.

### Security and QA

- Require direct API authorization, ownership/tenant, business-flow, input/boundary, and writable-field checks in relevant reviews and tests.
- Check storage and side effects after denied requests; do not equate a rejection response or a successful command with verified security.
- Add loopback HTTP defect/regression tests and evidence-gate tests. Crash recovery and database restore still need product-specific tests.
- Allow Windows Git Bash installer regression tests up to 120 seconds while preserving all functional assertions.

### Documentation and installation

- Document Korean GS certification, ISO scope, grades, installation, invocation, outputs, and validation limits in the Korean and English READMEs; link translated READMEs.
- Publish 101 public skill sources, with 77 source-only modules. Default active entry points are unchanged.
- Install through `install.bat --all` or `bash install.sh`. GS remains source-only across Claude, Codex, Antigravity, and Grok's Claude compatibility surface.

### Scope

This is certification preparation tooling, not an official GS assessment or full ISO conformance certification. Product-specific criteria, tests, equipment, and evidence remain required.

## [6.2.6] - 2026-09-13

### Bug Fixes

- **Codex 기본 애니메이션 유지**: 설치·재설치 시 `tui.animations=true`, `tui.whimsy=false`를 적용해 스피너 등 일반 애니메이션을 켜고 Astra 별 장식을 끈다. 이전 설치의 `animations=false`도 갱신하며 `tui.notifications=false`는 유지한다. (ceeaa65)

### Documentation

- README 4개 언어와 설치 안내를 새 기본값으로 갱신했다. 별 효과를 다시 켜는 방법, 이전 설정의 갱신과 제거 후 유지 동작을 설명한다. (ceeaa65)

### Tests

- 신규 설정·기존 dotted key·`[tui]`·재설치·기타 설정 보존을 포함한 관련 검사 12개 통과. 전역 설치본으로 생성한 TOML과 Codex 0.154.0의 설정 로드를 검증했다.
- Windows에서 `install.bat` 기본 통합 설치를 실행했고, Claude·Codex·Antigravity·Grok의 규칙·훅 등록·설치된 훅 실행 검사 12개가 통과했다.

### Upgrade Notes

- `install.bat` 또는 `bash install.sh`로 재설치한 뒤 Codex를 재시작한다. 일반 애니메이션은 켜지고 별 장식은 꺼진다.
- 실행 중 TUI를 재시작한 뒤의 시각 확인과 다른 운영체제의 전체 설치는 NOT RUN.

## [6.2.5] - 2026-09-13

### Bug Fixes

- **네 CLI의 프로젝트 저장 경계 통일**: Claude·Codex·Antigravity·Grok의 Mnemo 훅이 같은 루트 해석기를 사용한다. 실제 파일 트리의 Git/worktree 경계를 확인해 상속된 `GIT_DIR`·`GIT_WORK_TREE`나 오래된 실행 경로가 대화·기억을 다른 프로젝트로 보내지 못하게 했다. 확인되지 않은 cwd, 모호한 다중 workspace, 프로젝트 밖으로 연결된 저장 junction/symlink에서는 자동 저장을 건너뛴다. (3ca4ebf)
- **복구·핸드오프 경로 고정**: Python 복구와 핸드오프 생성·조회·점검도 공통 해석기를 사용한다. 하위 디렉터리에서 실행해도 프로젝트 루트에 모이며, 비-Git 프로젝트는 명시한 workspace와 이동 가능한 `.mnemo-root`로 유지한다. (3ca4ebf)
- **설치본의 공통 도구 보존**: 활성·source-only Mnemo 패키지에 공통 경로 도구와 핸드오프 스크립트를 포함하고, Claude 재설치의 정리 단계가 공통 파일을 지우던 문제를 수정했다. 어댑터 설치 검사에 공통 도구의 누락·변경 확인을 추가했다. (3ca4ebf)

### Documentation

- 네 CLI가 참조하는 프로젝트 저장 규약을 한 문서로 통합하고 README·전역 규칙·스킬 안내를 연결했다. (3ca4ebf)

### Tests

- Windows에서 설치·정책·라우팅·인코딩 검사 45개와 Python 핸드오프·복구 테스트 17개가 통과했다. 기존 Antigravity 인용부호 형식을 고정하던 테스트도 현재 명령 형식에 맞췄다. 전역 설치본 검사 12개 및 프로젝트 이동·Git 환경 오염·네 어댑터 핸드오프 실행 회귀 검사 6개를 통과했다. (3ca4ebf)

### Upgrade Notes

- 실행 중인 CLI를 재시작한다. Git이 없는 프로젝트는 명시적 workspace 또는 루트의 빈 `.mnemo-root`가 필요하며, Python 복구·핸드오프 도구에는 Node.js도 필요하다.
- 검증 범위는 Mnemo 훅과 제공 도구다. CLI가 관리하는 원본 세션은 고유 위치에 남으며, 기존에 흩어진 기록을 자동으로 이전·삭제하지 않는다. 대화형 CLI 자체의 이벤트 전달과 다른 운영체제의 전체 실행 검증은 NOT RUN.

## [6.2.4] - 2026-09-13

### Bug Fixes

- **Antigravity Mnemo 훅 실행 및 대화 파싱**: Windows `cmd /c` 환경에서 경로 인용부호 중첩으로 인한 모듈 로드 실패(`Cannot find module 'C:\'`)를 방지하기 위해 공백 없는 경로일 때 불필요한 큰따옴표를 제거했다. 또한 Antigravity 로그 파서(`isModelRecord`)에서 도구 실행 결과(`type: "GENERIC"`)를 어시스턴트 답변으로 오인식하던 결함을 수정하여 순수 모델 응답(`PLANNER_RESPONSE`)만 저장되도록 개선했다.
- **Antigravity 코어 훅 인용부호 정규화**: `install-hooks-config.js`에서 생성하는 코어 훅(`PreToolUse safety`, `Stop chronos`) 역시 공백 없는 경로의 큰따옴표를 제거하여 Windows 환경 실행 안정성을 확보했다.

### Tests

- Antigravity Mnemo 설치 검사(`install.js --check`), Windows `cmd /c` 훅 직접 호출 및 전체 인스톨러 통합 테스트(`installers.test.js` 23개 항목, `mnemo-adapter-roots.test.js` 3개 항목)를 전원 통과했다. 오늘자 세션의 1~4번째 대화 내역을 정상 복원했다.


## [6.2.3] - 2026-09-13

### Bug Fixes

- **Codex Astra 애니메이션**: 통합 설치의 Codex 단계에서 전역 `config.toml`에 `tui.animations=false`와 `tui.whimsy=false`를 적용해 일반 애니메이션과 Astra 입력창 별 효과를 끈다. `CODEX_HOME`을 따르고 기존 dotted key·`[tui]` 설정을 갱신하며 재설치 시 중복을 만들지 않는다. (ac6c1b1)

### Documentation

- **설정 안내와 실제 캡처**: README 4개 언어에 별 효과의 실제 스크린샷, 운영체제별 전역 설정 위치, 두 옵션의 차이, 다시 켜는 방법과 Codex 재시작·재설치·제거 시 동작을 설명했다. (ac6c1b1)

### Tests

- **전역 설치 회귀 검사**: 격리 홈에서 신규 설정, 기존 dotted key, 주석이 붙은 `[tui]`, 하위 테이블, 재설치와 관련 없는 설정 보존을 검증한다. 실제 실행 중인 TUI의 재시작 후 시각 검증은 NOT RUN. (ac6c1b1)

## [6.2.2] - 2026-09-10

### Bug Fixes

- **Mnemo 프로젝트 저장 경계**: Claude·Codex·Antigravity·Grok에서 상위 `MEMORY.md`·`conversations/`를 프로젝트 루트로 오인하는 탐색과 실행 폴더 fallback을 제거했다. Git 루트를 우선하고 명시된 비-Git workspace를 보존하며, 하위 cwd는 이동 가능한 `.mnemo-root`로 연결한다. HOME·CLI 설정 폴더·무효 경로에는 기록하지 않는다. (fbb34b6)
- **저장·복구 일관성**: Claude·Codex 복구 스크립트도 같은 경계를 사용한다. Codex 상태 메모리는 대화와 같은 프로젝트에 저장하며, 일치하는 세션을 찾지 못했을 때 다른 프로젝트의 최신 세션을 가져오지 않는다. PowerShell 5.1의 중복 UTF-8 BOM 입력도 처리한다. (fbb34b6)
- **Claude 의미기억 분산 방지**: Mnemo 설치 시 `autoMemoryEnabled=false`로 새 의미기억을 프로젝트에 모은다. 기존 설정과 네이티브 기억 파일은 보존하고, 제거 시 이전 auto-memory 설정을 복원한다. 독립 설치에도 공유 경로 해석기와 SessionStart 복구 훅·스크립트를 포함한다. (fbb34b6)

### Tests

- 프로젝트 경계·실제 PowerShell/Git Bash 저장 훅 테스트 7개, 설치·제거 설정 복원 2개, Antigravity·Grok 경계 테스트 3개, 복구 테스트 13개가 통과했다. 실제 전역 Claude·Codex 훅으로 프로젝트 이동 후 과거·신규 기록의 연속성과 외부 폴더 오저장 방지를 확인했고 네 CLI 설치 검사도 통과했다. CLI 자체 이벤트 전달과 모든 OS의 전체 실행을 인증한 것은 아니다. (fbb34b6)

### Upgrade Notes

- 실행 중인 CLI는 재시작해 변경된 설정을 반영한다. 프로젝트와 함께 `MEMORY.md`, `memory/`, `conversations/`, `.mnemo-root`를 이동한다.
- 신뢰할 프로젝트 경로가 없거나 차단된 경로이면 자동 저장을 건너뛴다. 과거에 상위 폴더·CLI 내부에 흩어진 기록은 자동 이전·삭제하지 않는다. 런타임 원본 세션은 CLI 고유 위치에 남고, 이동 가능한 기록은 프로젝트의 `conversations/` 사본이 담당한다.

## [6.2.1] - 2026-09-08

### Bug Fixes

- **Windows 배치 인코딩**: `install.bat`이 `chcp 65001`과 함께 비ASCII 30줄(한국어 REM 주석, 박스 드로잉)을 담고 있었다. cmd.exe는 멀티바이트 문자에서 배치 파일의 바이트·문자 오프셋이 어긋나 줄 중간부터 실행을 재개하고, 주석 뒷토막을 명령으로 실행해 설치가 `ExitCode 255`로 실패했다(`'깔리는' is not recognized`, `. was unexpected at this time`). 진행 로그는 마지막 단계까지 출력되므로 성공 판정은 종료 코드로 해야 한다. 재현 여부가 콘솔 코드 페이지에 좌우돼 일부 PC에서만 나타난다. `chcp`는 출력 렌더링만 고치고 파서 오프셋은 고치지 못하므로 `.bat`·`.cmd`를 주석까지 ASCII 전용으로 바꿨다. (7a8af08)
- **PowerShell 한국어 스크립트**: 훅은 `pwsh`가 아니라 `powershell`(5.1)로 실행되며 BOM 없는 UTF-8 파일을 CP949로 읽는다. `.ps1` 8개가 이 상태였고, `launch.ps1`은 파스 자체가 실패했으며(28건), `save-turn.ps1`은 MEMORY.md 템플릿을 깨진 문자로 기록했고, `spawn-worker.ps1`은 워커 프롬프트를 깨진 채 전달했다. UTF-8 BOM을 추가해 문자열과 생성 산출물을 그대로 유지하며 해결했다. (7a8af08)

### Tests

- `scripts/tests/windows-script-encoding.test.js`가 tracked `.bat`·`.cmd`의 ASCII 전용과 비ASCII `.ps1`의 UTF-8 BOM을 강제한다. Windows에서 테스트 46개, PowerShell 5.1 기준 `.ps1` 44개 파스, CP949 콘솔에서 `install.bat --all` 전체 설치(ExitCode 0)를 확인했다. 다른 PC의 실패 자체는 이 환경에서 재현되지 않았고, `installers.test.js`는 실행하지 않았다. (7a8af08)

## [6.2.0] - 2026-09-07

### Features

- **설치 백업·복원**: 통합 설치 전에 전역 규칙과 Codex 설정·알림 wrapper를 `~/.olympus/install-backups/`에 백업한다. `node scripts/install-state.js restore "<manifest.json>"`으로 복원 대상을 확인하고 `--apply`로 파일 전체를 되돌릴 수 있다. 설치 후 사용자 수정이 있으면 전체 복원을 중단한다. 개별 어댑터 설치·제거에는 이 통합 백업·자동 복원이 적용되지 않는다. (0d28ca3)
- **설치 후 자동 검증**: 정본 일치·마커 개수·개인 규칙 보존·훅 등록과 설치된 훅의 실제 저장을 검사한다. 실패하면 설치 완료를 선언하지 않고 실패 코드로 종료하며, 결과는 `verification.json`에 남긴다. 임시 홈 또는 `MNEMO_DISABLE`로 건너뛴 실행 검사는 `NOT RUN`으로 표시한다. (0d28ca3)

### Bug Fixes

- **Grok 저장 중복·한글 인코딩**: PowerShell·Bash가 공통 이벤트 저장기를 사용한다. 식별자가 있는 지연 재전달을 걸러내고, 없는 경우 세션의 직전 입력·응답 상태로 연속 중복을 제거하며 같은 문장을 사용한 새 턴은 보존한다. 다중 프로세스 저장을 직렬화하고 PowerShell→Node의 중복 UTF-8 BOM을 처리한다. 식별자가 없는 과거 턴 전체의 재전달과 동일한 새 대화는 구분할 수 없다. (523b805)

### Documentation

- README 4개 언어와 전역 규칙 가이드에 백업 위치, Codex 설정 전체를 포함한 파일 단위 복원 범위, 충돌 처리, 개별 어댑터 및 제거의 차이, 자동 검증의 한계를 안내한다. (d8ed4b7)

### Tests

- Grok 저장 테스트 9개와 백업·복원·블록 검증 6개, 설치 실패 시 완료를 표시하지 않는 Bash 회귀 검사를 추가했다. Windows 실제 전체 설치에서 네 CLI의 자동 검사 12개가 모두 통과했으며, Git Bash 훅의 한글·중복·opt-out도 검증했다. CLI 자체의 이벤트 전달·모델의 지침 준수·모든 OS의 전체 설치까지 인증하는 검사는 아니다. (523b805, 0d28ca3)

## [6.1.2] - 2026-09-07

### Bug Fixes

- **전역 에이전트 규칙**: Claude·Codex·Antigravity·Grok의 지침을 질문 언어 응답, 승인 범위 내 실행, 코드맵 우선 탐색, 카탈로그 직접 조회로 정리했다. 과거 작업은 기억 → 대화 링크·태그 → 본문 → 범위를 좁힌 원본 세션 확인 순서로 찾으며, 태그가 없다는 이유만으로 검색을 끝내지 않는다. 읽기 전용 요청에서는 기억·핸드오프·복구 파일을 쓰지 않고, 원본 복구는 CLI별 실제 파서의 범위와 한계를 따른다. (8cf25e6)
- **Codex 설치 상태 검사**: 개정된 규칙에서도 응답 태그와 과거 검색 정책을 인식하도록 검사 조건을 갱신했다. (8cf25e6)

### Documentation

- **설치 전 변경 안내**: README 4개 언어와 설치 시작 출력에 전역 규칙·훅·카탈로그·MCP 변경 범위를 안내한다. 관리 블록 안의 수정은 재설치 때 교체되고, Grok 관리 파일은 전체 교체된다는 점을 명시했다. 새 상세 가이드는 개인 규칙 유지, 정본 수정, 저장 훅 중지, 규칙·어댑터·전체 제거 방법과 남는 기록을 설명한다. 기존 Codex 설치기의 notify 구성과 `tui.notifications=false`, 제거 시 알림 설정 복원 한계도 공개했다. (8cf25e6)
- **README 구성**: 설치 영향과 사용자 제어 방법을 빠른 시작 앞에 배치하고, 긴 신화 설명을 접으며 중복된 설치 수량 설명을 정리했다. 기억 인덱스가 항상 자동 로드된다는 표현도 실제 확인·읽기 절차로 바로잡았다. (8cf25e6)

### Tests

- **반복 설치·규칙 보존**: 네 CLI를 격리된 홈에 두 번 설치해 관리 규칙 교체, 마커 중복 방지, 블록 밖 개인 규칙과 무관한 사용자 설정 보존을 검증한다. CLI별 유효 규칙·별칭·source-only 라우팅과 README·설치 안내의 핵심 고지도 회귀 검사에 포함했다. (8cf25e6)

## [6.1.1] - 2026-09-06

### Bug Fixes

- **Codex 스킬 중복 등록**: `install.bat`·`install.sh`의 Codex 동기화가 `${CODEX_HOME:-~/.codex}/skills`와 `~/.agents/skills` 바로 아래의 스킬을 비교한다. frontmatter 이름과 전체 파일 트리가 같은 사본은 Codex 쪽을 유지하고 공유 경로만 `config.toml`에서 비활성화해 스킬 설명 예산의 중복 소모를 줄인다. 원본 파일과 명시적 사용자 설정은 보존하며, 내용이 다르거나 링크·설정 형식을 안전하게 판정할 수 없으면 수동 검토를 안내한다. 설치기가 추가한 설정은 사본이 달라지거나 사라지면 해제되고, 제거 시에도 수정되지 않은 관리 항목만 회수한다. 설정 변경 전 백업과 Codex MCP 설정 재작성 후 재설치 회귀 검증을 포함한다. 중첩 스킬·플러그인 번들은 대상에서 제외되며, 적용 후 Codex 재시작이 필요하다. (d56e34e)

### Tests

- **설치·설정 보존**: 동일 사본·내용 변경·사용자 설정·TOML 문자열과 테이블·링크 경로·제거·반복 동기화에 대한 회귀 테스트 13개를 추가했다. Windows 실제 `install.bat` 테스트에서도 중복 비활성화, 원본 보존, MCP 등록 후 재설치 동작을 검증한다. (d56e34e)

## [6.1.0] - 2026-09-05

### Features

- **video-maker**: 영상 요청의 유일한 진입점으로 선언하고, 전역에 설치된 HeyGen HyperFrames 스킬 번들의 `hyperframes` 라우터와 워크플로우 스킬은 진입점으로 쓰지 않는다. HyperFrames를 선택했을 때만 `hyperframes-core`·`hyperframes-cli`·`media-use`를 정확한 파일 경로로 읽는 source-only 모듈로 취급하며, 번들이 없으면 TTS·전사·자막 단계를 `NOT RUN`으로 남긴다. 어느 엔진이든 Script→Voice→Composition→Captions→Render 5단계를 같은 계약으로 다루고 필요 없는 단계는 `SKIPPED`로 구분한다. 새 `references/voice-captions.md`는 HeyGen·ElevenLabs·Typecast·Edge TTS·Kokoro를 교체 가능한 TTS 공급자 계약으로 정리하고, 타임스탬프 유무에 따른 자막 정렬 분기, 엔진별 자막 소비, 한국어 자막 주의사항을 담는다. mnemo·codex-mnemo 템플릿에 `/video-maker`·`영상 만들어줘` 고정 alias, antigravity-mnemo 템플릿에 영상 진입점 문구를 추가했고, 라우팅 테스트에 진입점·5단계·번들 모듈·TTS 공급자 단언을 더했다. (a40003e)

### Tests

- **clean-clone**: portable-skill-hosts와 source-only-module-routing 테스트가 source-only 77개·스킬 101개를 고정해 git에 추적되지 않는 로컬 전용 `deploymonitor`가 없는 clean clone에서 3건이 실패하던 문제를 고쳤다. installers 테스트와 같은 방식으로 `deploymonitor` 존재 여부에 따라 76/77, 100/101을 계산한다. (2b6c785)

## [6.0.1] - 2026-09-01

### Bug Fixes

- **임시 데이터 정리**: 설치기·스킬 정책 테스트가 만든 임시 HOME을 각 테스트 종료 시 강제로 회수해 반복 실행으로 디스크가 누적되는 문제를 막았다. 프로젝트 생성물과 오래된 공유 캐시를 안전 경계 안에서 정리하는 PowerShell 도구도 추가했으며, 기본값은 dry-run이고 실제 삭제는 명시적 `-Execute`에서만 수행한다. (0436c1c)

### Documentation

- **README·GitHub Pages 시각 개편**: Codex 중심의 구 Zeus·Chronos 래스터 이미지를 v6.0.0 전체 구조 SVG로 교체해 통합 CLI 4개, skills-only 호스트 2개, Zeus 6단계 전달 하네스, Chronos 지속성, Mnemo 기억을 한 장에 정리했다. README 4개 언어에 공식 웹사이트 링크를 추가하고, GitHub Pages는 기존 다크 에디토리얼 정체성을 유지한 채 한국어·영어·일본어·중국어 간체 정적 경로, 반응형 시스템 맵, 정확한 설치·지원 등급, hreflang·구조화 데이터·Open Graph 자산으로 갱신했다. (44bff6a)

## [6.0.0] - 2026-09-01

### Breaking Changes

- **google runtime**: 로그인 종료된 개인용 Gemini CLI 런타임과 `gemini`/`gemini-mnemo` 스킬을 제거하고 Google Antigravity CLI(`agy`)와 `antigravity`/`antigravity-mnemo` 어댑터로 교체했다. 설치 대상 ID, 오케스트레이터 provider, 외부 리뷰 명령, 역할 매핑을 `antigravity`로 통일했으며, 구 `--llm gemini` 입력은 마이그레이션 경고 후 Antigravity를 선택하는 호환 별칭으로만 남긴다. (8bc747e)

### Features

- **Antigravity 설치**: 스킬은 `~/.gemini/antigravity-cli/skills`, 에이전트·훅·MCP는 `~/.gemini/config`에 배치한다. native `Stop` 훅 기반 Mnemo 저장, camelCase transcript 파싱, Chronos 재진입, 보호 파일 차단, `mcp_config.json` 소유권 추적을 추가했다. 기존 Olympus Gemini 자산은 정본만 제거하고 수정본은 `_olympus-preserved`에 보존한다. (8bc747e)
- **OpenClaw·Hermes skills-only 설치**: `install-openclaw.*`와 `install-hermes.*`를 추가했다. 공통 동기화 엔진이 각각 `~/.openclaw/skills`, `~/.hermes/skills`에 활성 진입점 18개와 source-only 카탈로그를 설치하며, 네 CLI 전용 어댑터·플러그인·훅·Mnemo·MCP·에이전트는 제외한다. 기존 TermSnap 기본 설치 대상 네 개는 유지하고 `--llm openclaw,hermes`에서만 명시 선택한다. (8bc747e)
- **README 전환 구조와 다국어 안내**: 영문·한글 README를 가치 제안 → 빠른 설치 → 첫 실행 예시 → 실제 파이프라인 → 상황별 워크플로우 순서로 재구성하고, 같은 핵심 흐름을 담은 일본어·중국어 간체 안내를 추가했다. 중복 릴리즈 전문은 `CHANGELOG.md`로 일원화하고, 긴 신화·업데이트·source-only 설명은 핵심 흐름 밖으로 접었다. 루트 MIT `LICENSE`, 기여 절차, 생태계 출처도 추가했다. (8bc747e)
- **Antigravity 오케스트레이션**: provider 감지와 Worker 실행 명령을 `agy`로 전환하고 내장 `research` 및 명시적 쓰기 에이전트 역할에 맞췄다. 자동 Worker는 permission 우회 플래그를 추가하지 않고 현재 Antigravity permission policy를 따른다. (8bc747e)
- **Cross-CLI 스킬 작성 계약**: `skills/{name}` 한 곳을 Claude·Codex·Antigravity·Grok의 canonical 원본으로 고정하고, 네 런타임 검증기의 보수적 frontmatter 교집합과 의미 기반 capability 이름을 사용한다. Claude 확장 메타데이터, 도구명, 훅, slash, 에이전트 스키마는 공통 기능으로 가장하지 않고 런타임 분기 또는 어댑터로 격리한다. (8bc747e)
- **Antigravity native-first 라우팅**: `/goal`, `/plan`, `/grill-me`, `/teamwork-preview`, `/learn`, `/schedule`, `/browser`와 관리 command를 공식 네이티브 표면으로 분류했다. 기본 작업은 네이티브에 맡기고 Chronos·Zephermine·Poseidon/WorkPM·Mnemo evolve·Minos·Aphrodite는 각각 검증 로그, 저장형 설계 묶음, Wave/소유권, 누적 관찰 재구성, Playwright 재현, Experience Contract라는 고유 차이만 더한다. (8bc747e)

### Bug Fixes

- **스킬 호환성**: canonical `SKILL.md` 22개에 남아 있던 Claude 확장 필드, 구형 `triggers`/`auto_apply`, 비표준 `allowed-tools` 목록과 `data-visualization`의 잘못된 YAML을 공통 Agent Skills 형식으로 정규화했다. Zephermine의 무조건부 `TodoWrite` 호출과 draw.io·daily update·Jira의 Claude 홈 고정 리소스 경로도 제거했다. (8bc747e)
- **설치기 안전성**: `install.bat --help`와 `install.sh --help`가 기본 전체 설치로 진행하지 않고 사전조건 확인 전에 종료되도록 수정하고, 격리된 runtime home이 생성되지 않는 회귀 테스트를 추가했다. Antigravity 에이전트 안내의 미확인 `agy agents list` 명령도 공식 TUI `/agents` 계약으로 바로잡았다. (8bc747e)
- **Windows 복수 대상 선택**: 배치 파일의 명령 치환 과정에서 `--llm a,b`가 여러 토큰으로 갈라질 때 첫 대상만 설치되던 문제를 수정했다. selector가 다음 옵션 전까지의 대상 토큰을 모두 수집해 쉼표·공백 형식을 동일하게 처리한다. (8bc747e)
- **Chronos Antigravity 분기**: Antigravity를 `/goal`이 없는 환경으로 분류하던 오래된 전제를 제거했다. `/goal`을 1순위 지속성 엔진으로 사용하고, `/schedule`은 시간 기반 반복 예약일 뿐 완료 게이트나 Claude `/loop` heartbeat 대체물이 아님을 명시했다. Zeus의 이중 Stop 게이트 방지 규칙도 Antigravity에 적용했다. (8bc747e)

### Tests

- **Antigravity 회귀 검증**: 전역 자산 동기화·legacy 레이아웃 이관·Mnemo 설치/제거·비공개 블록 마스킹·turn 중복 방지·Stop Chronos·MCP 사용자 설정 보존·provider 라우팅을 격리된 홈과 런처 테스트로 고정했다. (8bc747e)
- **skills-only 호스트 회귀 검증**: OpenClaw·Hermes의 18 active/76 public source-only/6 adapter excluded 정책, 같은 이름 충돌 보존, 수정된 관리본 보존, 안전한 unlink, Windows 호스트별 래퍼의 실제 설치·제거를 격리 홈에서 검증한다. (8bc747e)
- **Agent Skills frontmatter**: 공개 100개와 로컬 전용 `deploymonitor`를 합친 101개 canonical skill의 이름·설명·보수적 공통 허용 필드·flat metadata를 전수 검사한다. Antigravity의 20 active/76 source-only/4 excluded 분류와 실제 `agy` 미실측 경고도 회귀 테스트로 고정했다. (8bc747e)
- **Antigravity native overlap**: Chronos, Zeus, Zephermine, Agent Team, WorkPM, Mnemo source modules, Minos, Aphrodite와 전역 `GEMINI.md` 규칙이 각 네이티브 workflow를 우선하고 고유 Olympus 계약만 추가하는지 회귀 검사한다. (8bc747e)

## [5.4.0] - 2026-08-25

### Features

- **seo-audit**: 검색 SEO 점수와 AI 가시성 점수를 분리 산출하는 2축 점수 모델을 도입했다(v3.0.0). `na`/`unknown`은 분자·분모 양쪽에서 제외 후 재정규화해 블로그가 Product 스키마 부재로 감점되지 않으며, 축별 P0 `fail` 발생 시 해당 축을 40점으로 상한 처리한다. 팩트 밀도 계측기를 한국어 대응으로 신설해 수치 단위(%/배/만/억/원/년)·자체 데이터 신호·과장 표현·출처 표기·물음표 없는 질문형 어미를 계측하며, 계측과 판단을 분리해 스크립트는 세기만 하고 해석은 리포트가 담당한다. 배점 근거도 정정해 `llms.txt`는 배점 0(보고 전용), `FAQPage`는 P1→P2, `HowTo`는 P2→P3으로 조정했다. 테스트 29건 신설. (ff7a757)

### Refactoring

- **skill-policy**: 활성 스킬 판정 기준을 사실상의 "Olympus 신화 이름 여부"에서 네 조건(고유 slash 직접 호출 / 완결 산출물 / CLI 네이티브 비중복 / 시작 설명 예산 대비 호출 빈도)으로 재정의했다. 다른 스킬이 참조한다는 사실만으로는 강등 근거가 아님을 정책 주석에 명문화했다(zephermine은 zeus·ceo·estimate가 읽지만 진입점). allowlist를 17→24개로 넓혀 `api-tester`, `explain`, `hestia`, `ko-en-translator`, `release-notes`, `seo-audit`, `video-maker` 7종을 승격했고, 하네스 내부 모듈 계약이 걸린 `ui-ux-auditor`·`docker-deploy`·`domain-dictionary`는 source-only로 유지했다. 런타임별 활성은 Claude/Grok 21개, Codex/Gemini 20개다. 문서마다 99/100/101로 갈리던 스킬 개수 표기를 공개 추적 100개 기준으로 통일하고 테스트 가드 7곳을 갱신했다. (b907764)

## [5.3.0] - 2026-08-23

### Features

- **codex-mnemo**: `reconcile_codex_conversations.py`를 현행 Codex rollout 포맷의 turn 라이프사이클(event_msg `task_started`/`task_complete`) 기반으로 재작성했다. developer 주입 지시·commentary·도구 페이로드·서브에이전트/포크 턴을 대화 기록에서 제외하고 canonicalization과 chronological 검증을 추가했으며, 자체 파이썬 테스트 12건과 install-check 테스트를 신설했다. `save-turn.ps1/.sh`에 `.mnemo-root` 마커 기반 프로젝트 루트 탐지, `install.js` check 모드에 소스↔설치본 hook parity 검증을 추가했다. (cd4783a)

### Bug Fixes

- **codex-mnemo**: 신규 프로젝트의 첫 reconcile에서 `conversations/` 디렉터리가 없으면 `FileNotFoundError`로 중단되던 문제를 `output_dir` 선행 생성으로 수정했다. `codex-home.test.js` rollout 픽스처를 현행 포맷(session_meta `source: cli` + turn 이벤트 + `final_answer`)으로 갱신하되 hook bridge 테스트가 파싱하는 `apply_patch` 항목은 유지했다. (cd4783a)

## [5.2.0] - 2026-08-23

### Features

- **diagram-design**: cathrynlavery/diagram-design v2.6(MIT, upstream `648c2a5` 고정)을 source-only 표현 계층 모듈로 부분 벤더링했다. 파이프라인 `.mmd` 정본은 그대로 두고 사람용 산출물만 브랜드 토큰 기반 self-contained HTML+inline SVG로 렌더링하며, `mermaid_extract.py`(.mmd → JSON IR, 의존성 없음)로 기존 도면을 재사용한다. upstream의 인터랙티브 브랜드 게이트는 zero-interaction 파이프라인과 호환되도록 `DESIGN.md` 토큰 자동 매핑으로 대체했다. clio에 `--render-diagrams` 옵션과 Phase 3-3c를 신설해 문서에 인용된 핵심 도면만 렌더링하고, mermaid-diagrams에는 Editorial Style Rules 압축본(액센트 1~2개, 밀도 예산 9노드, 도형=타입, near-black 토큰)을 이식해 일반 Mermaid 출력 품질도 끌어올렸다. 공개 레지스트리는 100개 소스·83개 source-only가 된다. (5ce8132)

## [5.1.0] - 2026-08-17

### Features

- **aphrodite**: Codex Product Design을 exact marketplace selector가 검증된 경우에만 한 번 추천하는 상태 게이트로 제한하고, 확인 불가는 `UNKNOWN`으로 로컬 구현을 계속한다. 동일한 brief·Experience Contract·`DESIGN.md`로 로컬과 준비된 adapter를 대조하며, Product Facts·Content Integrity·Asset Provenance와 브라우저 전용 CSS/GSAP 모션 계약을 추가했다. (6005ef8)
- **video**: `video-maker`를 Remotion(React/TSX)과 HyperFrames(HTML/CSS/GSAP) 중 프로젝트당 엔진 하나를 선택하는 독립 라우터로 재구성했다. 전역 설치·CLI 간 동기화를 금지하고 엔진별 런타임·라이선스 확인과 공통 렌더 QA를 분리했다. (3df1268)

### Bug Fixes

- **release**: 내부 전용 `deploymonitor`를 공개 배포 수에서 제외해 공개 레지스트리를 99개 소스·82개 source-only로 정정하고, gitignored 루트 `CLAUDE.md`에 의존하던 clean-clone 검사와 Windows CRLF에 민감한 manifest 순서 검사를 고쳤다. `VERSION`과 Claude plugin·marketplace 버전도 `5.1.0`으로 일치시켰다. (18569bf)

### Tests

- **routing**: Product Design 상태·동의·동일 계약 대조, 웹/영상 모션 경계, 단일 영상 엔진 라우팅을 회귀 테스트로 고정했다. (2dc9b08)

### Documentation

- **creative**: 아프로디테와 비디오메이커의 역할, Product Design 확인 경계, HyperFrames의 영상 전용 위치를 영문·한국어 안내서와 빠른 참조에 반영했다. (5f98eac)

## [5.0.0] - 2026-08-13

### Breaking Changes

- **registry**: 스킬 소스 100개를 기본 allowlist 합집합 17개(사용자 진입점 하네스 11개 + 런타임 어댑터 6개)와 source-only 내부·선택 모듈 83개로 분리했다. 런타임별 비호환 어댑터를 제외하면 Claude와 공유 Grok 표면은 활성 14개, Codex/Gemini는 활성 13개다. Olympus 사용자 정의 에이전트는 네 CLI 모두 기본 0개이며, 전체 이전 discovery 표면은 `--include-source-only-skills`와 `--include-source-only-agents`로 명시 복원한다. (afc9950)

### Features

- **native routing**: 에이전트 활용 스킬을 읽기 전용 탐색자와 쓰기 가능한 일반 작업자라는 의미 역할로 통일하고 Claude, Codex, Gemini, Grok의 네이티브 역할에 매핑했다. 공유 상태와 완료 판정은 Main이 소유하며, 위임 기능이나 병렬 이득이 없으면 같은 계약을 메인 컨텍스트에서 순차 실행한다. 폐기된 Claude Team 도구, source-only 에이전트 직접 spawn, 읽기 전용 작업자의 파일 쓰기와 vendor 모델 하드코딩을 제거했다. (afc9950)
- **source-only modules**: 현재 모듈 원본을 스캔되지 않는 `.olympus/source-skills`에 게시하고 `SKILLS-CATALOG.md`에 정확한 경로를 기록한다. 활성 하네스는 필요한 `SKILL.md`를 직접 읽고 참조와 실행 파일을 해석된 모듈 루트 기준으로 사용한다. `orchestrator` MCP는 discovery 밖의 `.olympus/runtime-modules/orchestrator` 실행 미러에서 의존성 캐시와 등록 경로를 유지한다. (afc9950)
- **orchestrator**: MCP 작업의 `ai_provider`를 Worker 조회와 claim 양쪽에서 강제하고, provider 미지정 작업만 공용으로 유지했다. claim은 원자적 compare-and-set으로 한 Worker만 성공하며, 실행기는 선택 provider가 없으면 실패하고 승인·trust·sandbox 우회 플래그를 사용하지 않는다. (afc9950)
- **aphrodite**: `design-plan`이 `frontend-design`, `ui-ux-auditor`, `web-design-guidelines`, `mermaid-diagrams`와 조건부 Stitch·진화 모듈을 exact-path source-only 계약으로 직접 읽는다. 누락된 도구와 검증은 `BLOCKED` 또는 `NOT RUN`으로 남기며 네이티브 구현·시각 비평 작업자를 사용한다. (afc9950)

### Bug Fixes

- **install**: 인수 없는 설치를 Claude/Codex/Gemini/Grok 전체 대상으로 통일하고 Unix `CODEX_HOME` 경로, Windows 레거시 wrapper, stale-asset 정리 실패 전파, Codex 설정 비변경, Gemini user-scope MCP 등록을 바로잡았다. 관리 자산 SHA-256 소유권을 manifest에 기록해 정상 버전 업데이트는 조용히 교체하고 사용자 수정본만 `_olympus-preserved`에 보존한다. custom `CODEX_HOME`은 Mnemo 설치, hooks, rollout backfill, Chronos까지 일관되게 따른다. (afc9950)

### Documentation

- **release**: README 영문·한국어, SETUP, 빠른 참조, quickstart, workflow guide와 마이그레이션 복구 문서를 v5 레지스트리·설치·source-only·네이티브 에이전트 계약으로 전면 갱신했다. (afc9950)

## [4.21.0] - 2026-08-10

### Features

- **design**: 아프로디테 경험 주도 재설계 + Stitch 실행 어댑터화 — design-plan을 소스 라우팅 → 사이트 벤치마크 해부(Adopt/Adapt/Avoid 판정) → 실제 렌더 3안 → Experience Contract(사용자 과업·메시지·CTA·신뢰·모바일 변환) → 구현 → 렌더 UX/접근성/성능 게이트 → 학습 핸드오프 파이프라인으로 개편, references 3종(site-benchmark·experience-contract·render-critique-loop)과 Experience Contract 검증 스크립트·테스트 동봉. stitch는 시각 방향을 스스로 발명하지 않는 실행 어댑터로 재정의 — 아프로디테 산출물(DESIGN.md·design-refs)을 Stitch MCP 작업으로 컴파일하며 google-labs-code/stitch-skills의 작업 계약·상태 관리·파일 전송 패턴을 선별 반영(references 5종 + scripts 3종 + `.stitch/` 런타임 상태). frontend-design 경계 재정렬, stitch-developer·web-preview-guide 동기화, 문서 5종 갱신 (59a41cf)
- **zeus**: 스코프 게이트(pass/reduce/hold) 추가 — zero-interaction 실행에는 스코프 확장을 승인해줄 사용자가 없으므로, plan/sections 확정 후 계획에 없던 태스크·기능·의존성 추가 전 자문 3개(한 줄 목표 기여 / 지금 필요하게 만든 관찰된 근거 / 더 작은 대안)를 통과시키고 판정을 결정 장부에 기록. hold는 Phase 6 Decision Ledger에 Deferred로 표시해 사용자가 사후 승격하며, 계획된 섹션 구현·버그 수정·Phase 폴백은 게이트 대상에서 제외(규칙 6 "모든 Phase 강제 실행" 불약화). hosioobo/track의 오케스트레이션 수준 게이트 원칙 흡수 — 라이선스 부재로 원문은 복사하지 않고 원칙만 재작성 (91fb43c)

## [4.20.2] - 2026-08-08

### Code Refactoring

- **themis**: 조문 검증에서 법령 MCP 의존 제거 — 국가법령정보센터(law.go.kr) WebFetch 단일 경로로 통일(지침 신선도 체크와 동일 패턴), 웹 도구 부재 시 [확인 필요] 폴백 유지. 공개 웹으로 충분한 확인에 별도 도구 의존을 제안할 이유가 없음 (e684bf4)

## [4.20.1] - 2026-08-08

### Features

- **themis**: 공식 지침 준거 + 신선도 체크 + 한국법령 MCP 선택 연동 — 한국판 정본을 개인정보보호위원회 「개인정보 처리방침 작성지침(2025.4.)」로 핀하고 실행 시 개인정보 포털 게시판을 WebFetch해 개정판 여부 확인(갱신 시 사용자 고지, 웹 도구 없으면 기준판 + 최신 확인 권고 표기). 세션에 한국법령 MCP(mcp-kr-legislation·korean-law-mcp 등 law.go.kr Open API 기반)가 연결돼 있으면 인용 조문·고시를 원문 조회로 검증, 미연결이면 [확인 필요] 폴백 — MCP 신설 대신 기존 것 연동(지침은 공식 API가 없어 MCP가 게시판 스크래퍼가 되고 갱신 주기 2022.3→2025.4로 낮아 유지보수 수지 불가). ko 템플릿을 2025.4. 구체화 항목과 정렬: 고충 처리 부서 분리(제7조), 행태정보 조항(해당 시), 아동 개인정보 조항(제22조의2, 해당 시) (8a33e11)

## [4.20.0] - 2026-08-08

### Features

- **themis**: 개인정보처리방침 생성 스킬 신설(테미스, 100번째 스킬) — 코드 전수 감사 5문항(수집/저장/동의/외부전송/삭제) + grep 힌트 5관점 + 함정 체크리스트(soft delete·append-only 로그·언인스톨 범위·마스킹 커버리지·자동 아웃바운드·gitignore `git ls-files` 실측), 운영자 인터뷰 14문항(신원·연락처/정책 결정/서비스 특성/법적 특수사항 — 코드로 알 수 없는 것만 질문), 국가별 템플릿 3종(개인정보보호법 제30조 / CCPA·CPRA §1798.140 매핑 / GDPR Art.13, 로컬 도구·서버형 분기). 원칙: file:line 근거 없는 항목 날조 금지([빈칸]+채움 안내), 법적 판단 [확인 필요] 분리, 법률 자문 아님 고지. 이 레포 자체를 도그푸딩한 실전 초안 3종 동봉(docs/privacy-policy-draft-{ko,us,eu}.md) (e55a91c)
- **mnemo**: 저장 opt-out `MNEMO_DISABLE` — 4-CLI 저장 훅 15개 진입점(Claude 대화/응답/도구기록/backfill, Codex save-turn/sync-sessions, Gemini/Grok save-turn) 즉시 종료, 기존 저장분 유지. 버전 체크 opt-out `OLYMPUS_UPDATE_CHECK_DISABLE` — 세션 시작 GitHub GET 차단. 테미스 도그푸딩 감사가 드러낸 "끌 수 없는 저장 훅" 갭을 메우는 선행 기능. ps1/sh 켬·끔 대조 실행으로 검증 (2469ba8)

## [4.19.0] - 2026-08-05

### Features

- **multi-agent**: 포세이돈(agent-team)·다이달로스(workpm)·제우스를 4-CLI 네이티브 멀티에이전트로 재편. agent-team에 4-CLI 실행 매트릭스 + CLI 감지 5단(TeamCreate→spawn_agent→spawn_subagent→에이전트명 도구→폴백), workpm은 5단계 워크플로우 공통 + 실행 프리미티브 표로 치환(표는 자체 내장 — Codex 설치본엔 agent-team이 제외되어 크로스 스킬 참조가 깨짐), orchestrator MCP는 ①네이티브 부재 구버전 폴백 ②hard file lock·외부 태스크 보드 정책 레이어로 재포지셔닝. zeus Phase 3에 ultracode ON 세션 한정 Workflow 검증 fan-out 분기(자동 호출 금지·zero-interaction 유지·완료 계약 불변). sync-gemini-assets에서 agent-team 제외 해제(Gemini 94→95 스킬). Gemini 경로는 공식 문서 근거 설계로 실스폰 미실측 — `/agents` 인식 실패 시 orchestrator 폴백 (aaf3b8c)
- **argos**: Phase 1 품질 검증 중 spec과 무관한 일반 코드 품질 층을 code-reviewer v4와 같은 네이티브 경로로 위임 — 세션 내 v4 보고서 병합 우선 → Claude 네이티브 code-review(ultra 호출 금지) → Codex review → 폴백(현행 에이전트). spec 대비 기능 검증은 위임 불가 명시(네이티브 diff 엔진은 spec을 모름), Phase 7에 /security-review 관계(diff 한정 vs 전체 코드베이스+히스토리 감사) 명시 (2b58020)
- **hooks**: impeccable 결정론 디자인 검출 훅 추가 — UI 파일 Write/Edit 시 `npx impeccable detect` 59규칙 실행, 발견 요약을 모델에 주입 (PostToolUse) (d32b89f)
- **frontend-design**: 네이티브 우선 재편 — 포크는 disable-model-invocation으로 공식 플러그인에 자동호출 양보, v2.9.1 코어 이식(2-Pass 자기검사·3대 편향 클러스터·Writing in Design), 오염 CSV 행 삭제(color 161→9, font 84→47) (d99b9a1)
- **humanizer**: 업스트림 재동기화 — blader v2.9.1(영문 33패턴·Voice Calibration) + im-not-ai v2.3(인젝션 방어·지배도 우선) 절차 흡수 (9055cf2)
- **hestia**: `// minimal:` 의도적 단순화 마커 부채 장부 수확 추가 (a4c5bc2)
- **coding-standards**: 조립 원칙(레고블록·하네스) + 최소 구현 사다리(6단·금지 추상화 3종·단순화 금지 예외) 추가 (9247b1b)
- **fullstack-coding-standards**: 리소스 안전 규칙 추가 (a502160)

### Bug Fixes

- **hooks**: impeccable-detect 발견이 모델에 전달되지 않던 결함 수정 — PostToolUse에서 exit 0 평문 stdout은 컨텍스트에 주입되지 않음(공식 문서 확인). `hookSpecificOutput.additionalContext` JSON으로 전환, 실발화(Write 시 low-contrast 주입) 검증 완료 (6ae20fd)
- **chronos**: Gemini를 "훅 없는 3순위 직접 루프"로 분류하던 것을 2순위(AfterAgent 훅 — `~/.gemini/settings.json`에 loop-stop 등록 실재)로 정정 + 엔진 배선에 Gemini 섹션 신설(실세션 재투입 미실측 경고, gotcha 017 연계). setup-loop 도움말·에러 예시가 폐기된(2026-06-11) `/loop` 별칭을 안내하던 잔재를 `/chronos`로 교체 (37b5784)
- **hooks**: Temp 경로가 프로젝트 루트로 승격되어 대화·메모리가 Temp에 쌓이던 오염 차단 — Temp 계열 경로 가드 11개 파일 적용 (gotcha 065) (b939b89)
- **hooks**: PS 5.1에서 stdin 워치독이 무효이던 문제 수정 — `ReadToEndAsync` 동기 블로킹을 `ReadAsync`로 교체 (gotcha 064) (1d1d882)

### Documentation

- **agents**: 코딩 표준에 조립 원칙(레고블록·하네스) 섹션 추가 (bd1ffbc)
- **research**: pbakaus/impeccable 딥리서치 + 아프로디테 간섭 실험 보고서 — 실질 결함 B1≪C20≈A25, 네이티브 플러그인 단독만 모델 편향 클러스터 탈출 (6c03bc6)

## [4.18.3] - 2026-08-03

### Bug Fixes

- **mnemo**: 훅 소스 파일이 없을 때 복사 루프 중간에 `exit 1`로 죽어 부분 설치가 남던 문제. `codex-mnemo`는 훅 4개를 순회하며 하나씩 복사하는데 두 번째가 없으면 첫 번째는 복사된 채 종료됐다 — 훅은 세트로 동작하므로 반쪽 상태는 성공처럼 보이면서 동작하지 않는다. 이제 쓰기 전에 전부 검증하고, 하나라도 없으면 누락 목록을 한 번에 보여준 뒤 아무것도 만들지 않고 종료한다(기존 설치도 덮어쓰다 만 상태가 되지 않는다). `gemini-mnemo`/`grok-mnemo`는 훅이 1개라 부분 설치는 없었지만 `ensureDir()`가 검증보다 앞서 빈 `hooks/` 디렉터리를 남겼다 — 순서를 바꿔 동일하게 맞췄다. 실측(레포 사본에서 훅 2개 삭제): 수정 전 `save-turn.ps1` 1개 잔존 → 수정 후 0개, `hooks/` 디렉터리도 미생성 (63ce197)
- **mnemo**: `skills/mnemo/install.js`가 `~/.claude` 없으면 `exit 1`로 중단하던 비대칭. `codex-mnemo`(`:743`)와 `gemini-mnemo`(`:491`)는 예전부터 "directory not found, creating it"으로 만들어 왔는데 Claude용만 치명적으로 처리했다 — v4.18.1에서 `install.bat`/`install.sh`는 고쳤지만 이 스크립트는 빠져 있었다. 이제 만들어서 설치한다. 자산은 전부 파일 복사라 claude CLI 없이도 유효하고 Claude Code가 첫 실행 때 그대로 쓴다. `--check`는 그대로 `exit 1`로 실패한다(디렉터리가 없으면 설치된 것이 없으므로). 검증: 빈 홈에서 exit 0 · `~/.claude` 생성 + 훅 3개 + CLAUDE.md + settings.json · 직후 `--check` 통과 (63ce197)

## [4.18.2] - 2026-08-03

### Bug Fixes

- **install**: jq 설치 실패가 설치 전체를 중단시키던 문제. jq가 없으면 winget → choco → GitHub 직접 다운로드 3단계를 시도하고, 모두 실패하면 `exit 1`로 끊었다. 그런데 Windows에 등록되는 훅은 PowerShell(`.ps1` 8개 + `.js` 1개)이고 등록된 훅의 jq 참조는 0건이다 — jq는 `.sh` 훅(Git Bash/WSL)의 JSON 파싱 전용이라, Windows에서는 쓰지도 않는 의존성 때문에 설치 전체가 실패했다. 오프라인이거나 winget/choco가 없는 새 컴퓨터에서 재현된다. 이제 경고만 남기고 계속 진행하며 요약에 `[SKIPPED]`로 알린다. `install.sh`는 `.sh` 훅이 실제 실행 경로이므로 "자산은 설치됐지만 훅은 동작하지 않는다"로 경고 강도를 높였다. 검증: PATH에서 jq/winget/choco/powershell을 제거해 자동 설치 3단계를 전부 실패시킨 상태에서 `install.bat` exit 0 · 411줄 완주 · 스킬 97 / Codex 95 / Gemini 94, `install.sh`(apt/brew/yum/pacman 모두 없음) 동일 결과 (6af8e06)
- **install**: Node.js 미설치 안내를 구체화. Node는 설치 로직 전체가 node 스크립트(`install-select.js`, `safe-copy.js`, `install-hooks-config.js`)라 대체가 없어 중단을 유지하되, 자동 설치는 하지 않는다 — winget으로 설치해도 현재 cmd 세션의 PATH는 갱신되지 않아 그 실행에서는 여전히 찾지 못하기 때문이다. 대신 설치 명령어(`winget install OpenJS.NodeJS.LTS` / `choco install nodejs-lts` / `brew install node` / `apt install nodejs npm`)와 "새 터미널에서 다시 실행" 안내를 명시한다 (6af8e06)

## [4.18.1] - 2026-08-03

### Bug Fixes

- **install**: `claude mcp remove/add`를 `call` 없이 호출해 `install.bat`이 `[7/7]` Orchestrator 등록 지점에서 exit 0인 채로 통째로 끝나던 문제. PATH의 `claude`가 npm 전역 shim(`claude.cmd`)으로 해석되면 배치에서 다른 배치를 `call` 없이 부르는 순간 제어가 넘어가고 돌아오지 않아, Codex/Gemini/Grok 단계가 아예 실행되지 않았다. Codex/Gemini는 이미 `call codex mcp` / `call gemini mcp`를 쓰고 있었고 Claude만 누락(`install.bat:154,563,564`). `claude.exe`(네이티브 설치, `~/.local/bin`)가 PATH에서 먼저 잡히는 머신에서는 정상 동작해 PATH 순서에 따라 재현/미재현이 갈렸고, exit code와 `tail`로는 절단이 드러나지 않아 오래 눈에 띄지 않았다. 실측: 수정 전 로그 223줄(`[7/7]`에서 절단) → 수정 후 427줄로 Claude/Codex/Gemini/Grok 전부 완주 (e84a08c)
- **install**: Claude Code 미설치(`~/.claude` 없음) 시 설치가 `exit 1`로 중단되던 문제. 비대화형 실행(`install-select.js`)은 LLM을 전부 자동 선택하므로, Claude Code를 아직 안 깔았거나 깔고 한 번도 실행하지 않은 새 컴퓨터에서는 Codex/Gemini 자산까지 통째로 설치되지 않았다. 이제 `~/.claude`를 만들어 자산을 설치하고, claude CLI가 실제로 필요한 MCP 등록만 `where claude`(sh는 `command -v claude`)로 따로 판정해 건너뛴다 — skills/agents/hooks/CLAUDE.md/settings.json은 전부 파일 복사라 CLI 없이도 유효하고, Grok Build는 `compat.claude`로 이 디렉터리를 직접 읽으므로 Claude Code가 없어도 실제로 쓰이며, 나중에 Claude Code를 깔면 재설치 없이 그대로 적용된다. 판정 기준을 "디렉터리 존재"에서 "CLI 존재"로 분리해 Codex의 `where codex` 가드와 방식을 통일했다. `install.sh`에도 동일 적용(61a446a는 `install.bat`만 고쳐 macOS/Linux는 여전히 중단됐다). 요약 출력도 실제 결과를 반영하도록 변경 — 기존에는 claude CLI 유무와 무관하게 "MCP servers installed / Orchestrator MCP registered"를 무조건 찍었다. 검증: 빈 홈 + PATH에서 claude 제거 시 `install.bat`/`install.sh` 모두 exit 0, 스킬 97 / 에이전트 42 / 훅 17 + settings.json + CLAUDE.md 설치, MCP만 스킵, Codex 95 / Gemini 94 정상 (61a446a, e84a08c)

## [4.18.0] - 2026-07-31

### Features

- **memory-distill**: 승격 기준 최초 명문화 — 지금까지 gotcha를 상시 가시 계층(CLAUDE.md 가드레일)이나 스킬 내장으로 올리는 판단은 암묵적("자주 물리는 것")이었는데, gotcha 8건 기반 T0 스크리닝 실측(40런, claude-fable-5, 격리 rename-window + 행동 카나리아)에서 유명/공개 함정 7건(BOM·cp949·한글 폰트 폴백·a:ea 등)은 모델이 실행 수준에서 이미 회피(발동률 0~20%)함을 확인, 상시 노출이 100줄 예산 낭비임이 드러나 기준을 명문화. memory-distill Phase 5(승격 판단) 신설 + gotcha-analyzer에 `**승격 판단**:` 표기 규약 추가: 유명/공개 함정은 승격 금지, 습관 재정의형(유일 생존 유형 — Join-Path 3-인수는 리플렉션 지목 3/3인데 실행 발동 3/5, "지식≠행동" 실측)과 레포 고유형(delta 마커 등 비공개 규약)만 상시 가시 후보, 경합 제약형은 스킬 내장 우선, 애매하면 금지(보수 기본값). 승격 실행은 스킬 범위 밖으로 두어 과잉 승격을 구조적으로 차단. 근거 데이터(Q1 실험 프로토콜·프로브 스펙 v0.2·힌트 누설 검사 24런·T0 스크리닝 결과·자동 체커)를 docs/research/에 동봉, 전역 설치본 7곳(claude/codex/gemini) 동기 반영 (14bdee7)

## [4.17.0] - 2026-07-30

### Features

- **mnemo**: `observations.jsonl` 누적 줄 수를 미정제 백로그로 오판하는 함정(gotcha 058)을 막는 진단 규칙을 설치 템플릿 3종(claude/codex/gemini)의 "JSONL 직접 읽기 금지" 블록 아래에 추가. 관찰 로그는 append-only로 절대 비워지지 않으므로 백로그 판정은 `.mnemo-status.md` 확인(훅이 delta 임계 판정 대행, 없으면 정상) 또는 `.mnemo-distill-offset` 마커 대비 증분(delta)으로만 하며 `wc -l` 누적값 단독 인용을 금지. v4.8.5에서 훅 트리거를 delta 기준으로 고친 것(gotcha 035)의 리더 측 대응 — 훅이 옳아도 LLM 세션이 진단 시 누적값을 읽으면 같은 오판이 재발함을 실측(누적 3,226줄을 백로그로 판정 → 실제 delta 74건, 임계 200 미만)한 뒤 승격. 현재 전역 설치본(`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`, `~/.gemini/AGENTS.md`)과 전역 스킬 템플릿 복사본에도 동일 반영해 재설치 전 공백 제거, Grok은 `~/.claude/` 직접 읽기로 커버(learned 018). README/README-ko 메모리 섹션에 백로그 진단 한 줄 추가 (ce9e957)

## [4.16.1] - 2026-07-26

### Documentation

- **registry**: `smart-setup-registry`의 `lastUpdated`가 2026-03-13에 멈춰 있어 그 이후 추가된 리소스가 계속 빠져 있던 것을 동기화. 성격 때문에 제외된 것이 아니라 단순 갱신 누락이었음. internal-skills +6(`frontend-design` 2026-07-22, `hestia` 04-20, `skill-evolve` 04-13, `health-data` 04-06, `youtube-transcript` 03-14, `workpm` 03-13), internal-agents +1(`wpf-coding-standards`). tags는 기존 패턴을 따라 `frontend-design`은 design-plan과 동일한 프론트 스택 태그, 나머지는 스택 무관이라 `["*"]`(이미 등록된 범용 스킬 70개와 같은 기준), `wpf-coding-standards`는 기존 `desktop-wpf`와 동일 태그. 신설한 `excluded` 필드에 의도적 제외 2건의 사유를 데이터로 기록해(`deploymonitor` — 특정 배포 시스템 전용 내부 워크플로우, `chronos-worker` — auto-continue-loop가 스폰하는 내부 워커) 다음 대조 때 "누락"으로 오판하지 않도록 함. AGENTS.md 카테고리 표도 같은 이유로 17개가 미기재였던 것을 7개 카테고리에 배치(docx/pdf/excel2md, api-tester/test-driven-development/systematic-debugging/semgrep-rule-creator, supabase-postgres-best-practices/wrangler/deploymonitor/health-data, codex-mnemo/gemini-mnemo/grok-mnemo, frontend-design, skill-evolve, youtube-transcript). 검증: 실제 디렉토리 대비 미커버 0(skills 99, agents 41), AGENTS.md 미기재 0, 표기 개수 99 일치 (f1149c7)

## [4.16.0] - 2026-07-26

### Features

- **theme-factory**: Anthropic 공식 theme-factory를 레포에 벤더링하고 한글 테마 4종을 자체 추가 (테마 10종 → 14종). 기존 10종은 DejaVu Sans/FreeSans 등 라틴 전용 폰트를 지정해 한글이 시스템 폰트로 조용히 폴백되는 문제(gotcha 041)가 있었음. 신규: `hangeul-editorial`(Hahmlet + Noto Sans KR, 한지 배경 + 주홍), `hangeul-corporate`(Gothic A1 + IBM Plex Sans KR, 감청 + 강청), `hangeul-minimal`(Pretendard Variable 단일, 미색 + 자주), `hangeul-impact`(Black Han Sans + Nanum Gothic, 다크 기반 + 자홍). 폰트는 `frontend-design/references/font-pairings.csv`의 한글 행(#74-84)에서 선정, 색은 기존 10종에 편중된 초록/주황을 피해 서로 다른 hue family로 분산. 검증 3종: ① 대비는 각 테마의 지배 배경 기준 WCAG AA 4.5:1 전 항목 통과(초안에서 미달한 6쌍은 색 조정) ② 한글 글리프는 Google Fonts CSS의 `unicode-range`를 파싱해 완성형 한글 블록(U+AC00-D7A3) 커버를 폰트별로 확인, Pretendard는 `unicode-range`가 없는 static 대신 dynamic-subset variable 빌드로 교체하고 패밀리명이 정확히 `Pretendard Variable`(weight 45 920)임을 확인 ③ 실렌더는 HTML을 브라우저에서 face status + 렌더 폭(657px vs 폴백 772px)으로, PPTX를 PowerPoint COM 익스포트로 확인. SKILL.md에 쇼케이스 PDF가 1-10만 포함한다는 점(한글 테마는 텍스트 병기), 한국어 자료의 기본 테마 선택 규칙, 폰트 폴백 체인(Windows/macOS/Linux)과 웹폰트 실제 로드 주의사항을 반영. Codex/Gemini는 sync 스크립트로 배포하고 Grok은 `[compat.claude]`로 `~/.claude/`를 직접 읽는 것을 `grok inspect --json`으로 재확인(4-CLI 전부 인식). 문서 스킬 수 97 → 99 동기화 + smart-setup-registry 등록 (4aaa693)

## [4.15.0] - 2026-07-25

### Features

- **grok-mnemo**: Grok Build(xAI CLI) 장기기억 어댑터 신설 — Grok은 `[compat.claude]` 기본값으로 `~/.claude/`의 skills(99)/agents(41)/MCP/rules를 직접 읽는 것을 `grok inspect --json`으로 실측 확인, sync 스크립트 없이 자동 커버되므로 유일한 parity 갭인 mnemo 자동 저장만 어댑터로 해소. UserPromptSubmit+Stop 두 이벤트를 한 스크립트로 분기(`~/.grok/hooks/grok-mnemo.json` 등록): `prompt`의 `<user_query>` 래퍼 스트립, Stop은 `reason == "end_turn"`만 저장(세션 종료 observe 재발화 제외), `lastAssistantMessage` 직접 저장으로 transcript 파싱 불필요, `conversations/YYYY-MM-DD-grok.md` + observations(cli=grok). Claude mnemo 훅 5쌍(ps1+sh)에 `GROK_HOOK_EVENT` 가드를 추가해 Grok이 `~/.claude/settings.json` 훅을 함께 로드할 때의 이중/오분류 저장(Grok 프롬프트가 `-claude.md`에 오저장) 차단. install.bat/sh Grok 섹션(미설치 시 자동 skip), codex/gemini sync 제외 목록, 규칙 델타는 `~/.grok/rules/grok-mnemo.md`(공통 규칙은 Grok이 글로벌 CLAUDE.md를 직접 로드하므로 중복 주입 안 함). `grok -p` headless E2E로 저장·가드 검증 (deb47a6)

### Bug Fixes

- **tests**: installers.test의 install.bat 호출을 절대경로 + `windowsVerbatimArguments`로 수정 — `NoDefaultCurrentDirectoryInExePath=1` 환경에서 cmd가 cwd의 .bat를 탐색하지 않아 테스트가 실행조차 못 하고 실패하던 문제(gotcha 036 재발). 절대경로 인용부호는 Node 기본 이스케이프가 `\"`로 변형하므로 verbatim 전달 필요. 수정 후 3/3 통과 (5576365)

### Other Changes

- **docs**: codemap 섹션 자동 갱신 반영 — info.md 작업별 라우터 안내 (0d98d0e)

## [4.14.0] - 2026-07-22

### Features

- **aphrodite/frontend-design**: MotionSites 공개 라이브러리와 무료 프롬프트 10개를 표본 분석해 `motion-first-prompt-playbook.md`를 추가. 결과 계약→구성→타입→색→재질→모션→반응형→실패 조건으로 이어지는 프롬프트 컴파일러, 방향 아키타입 8종, 대비 검증 색상 레인을 제공한다. 원문·유료 콘텐츠·브랜드 카피·에셋 URL은 복제하지 않고 구조만 합성한다.
- **aphrodite coder-interface learning**: TraceDR, API Finder, Orca, Colorion CSS Loaders, React Bits의 공개 UI와 공식 저장소를 조사해 `coder-interface-pattern-playbook.md`를 추가. Data Instrument, Faceted Directory, Agent Workbench, Waiting State, Effect Stage 5종을 스타일보다 먼저 판별하고 정보 구조·밀도·상태 모델·효과 예산을 고정한다. 제품 UI, 프롬프트 라이브러리, 컴포넌트 소스, 상태 패턴의 추출 경계와 라이선스 확인 절차도 분리했다 (b0dda8d).
- **frontend motion discipline**: pure-CSS 단일 색 토큰, 300ms 지연 표시, `aria-busy`/`role=status`, reduced-motion을 묶은 Accessible Loading State 레시피를 추가. React Bits류 효과는 목적·의존성·cleanup·입력 방식·모바일 성능·라이선스 게이트를 통과한 signature 장면 1곳에만 허용한다.
- **aphrodite color diversity**: `color-palettes.csv`의 Accent가 주황 56/161, 초록 43/161로 편중된 사실을 확인하고 후보 구성 하드 게이트와 무의존성 Node 도구 `select-diverse-palettes.js`를 추가. CSV/playbook을 hue family로 분산하며 기본 초록/주황 0개, 근거가 있을 때만 최대 1개를 허용한다. `Parchment / Orange`의 17.8° hue가 red로 오분류되던 경계를 15°로 보정하고 회귀 테스트를 추가했다. CSV 행 순위 사용 금지, 고유성 15% 채점 반영, `paper-tech-light`와 `tech-green-dark`의 자동 1순위 매핑도 조건부 후보로 변경했다.
- **cross-cli design guardrail**: Claude/Codex/Gemini mnemo 템플릿에 초록/주황 자동 수렴 방지와 기능형 화면 유형 우선 규칙을 동기화했다.
- **aphrodite layout-block-anatomy**: anelkabag/bag-ui(MIT)의 블록 와이어프레임 카탈로그를 구조 문법으로 번역해 `layout-block-anatomy.md` 신설. 블록 30종(Marketing 16 · App 8 · Ecommerce 6)의 해부 계약(요소 순서·잉크 위계·강조 규칙·CTA 문법)과 페이지 유형별 블록 시퀀스 템플릿 9종을 제공. design-plan에 Phase 2.5(레이아웃 청사진)로 배선해 구현 전 그레이스케일 구조를 먼저 고정한다 (2e0a710).
- **aphrodite atmosphere/texture recipe**: `technique-recipes.md` §11 신설(그레인 오버레이·절제된 메시 그라데이션·반복 요소 강조 이탈·지속 비대칭·지루함 테스트). SKILL.md가 "atmosphere를 만들라"고 지시만 하고 검증된 CSS 값이 없어 구현에서 생략되던 것을 실제 랜딩 페이지 재현(Skill Olympus 자체 페이지)으로 확인하고 수정 — 색·폰트 규칙을 다 지켜도 flat 패널과 완전 균일 반복 그리드가 남는 "AI적 딱딱함"의 원인이었다 (2be4396).

### Bug Fixes

- **aphrodite prompt-consumption-gate**: 구현 시점(Phase 3) 필수 Read 게이트 신설 — DESIGN.md 산문 계약과 `docs/design-refs/`의 direction 카드·슈퍼프롬프트·레이아웃 청사진이 생산되고도 구현이 "토큰만 참조"해 소비되지 않던 문제 수정. 방향 카드 선택 시 파일 저장 의무화, 구현 지시 스켈레톤은 파일에서 인용해 채우도록 배선 (ad01573).
- **skills**: reddit-researcher v1.1.0 — Reddit JSON API가 미인증 CLI 요청에 403을 반환하기 시작해 재시도 로직이 멈춘 것처럼 보이던 문제 수정. 1회 차단 감지 시 JSON API를 런 전체에서 건너뛰고 old.reddit.com HTML 검색을 주 수집 경로로 추가, Tavily MCP를 검색 폴백으로 우선 사용 (6b46f57).

### Other Changes

- **gitignore**: `docs/reddit-research/`(세션별 리드 리스트, Reddit 사용자명 포함)를 `docs/handoffs/` 등과 동일하게 로컬 전용으로 무시 (8ff8ad3).

## [4.13.0] - 2026-07-10

### Features
- **skills**: Anthropic 공식 data-visualization 스킬 벤더링 — `skills/data-visualization/SKILL.md` 신규 (원본: anthropics/knowledge-work-plugins `data/skills/data-visualization`, Apache-2.0, 본문 무수정). 데이터 관계별 차트 선택 가이드(추세/비교/순위/분포/상관/흐름), 차트 안티패턴(파이 6개 초과·3D·이중축), Python(matplotlib/seaborn/plotly) 코드 패턴, 디자인 원칙, 접근성 체크리스트. frontmatter는 레포 규칙에 맞게 조정(`/data-visualization` 호출 가능 + 한국어 트리거), Credits/Related Files/연관 스킬 역할 분담(design-plan·mermaid-diagrams) 부록. 문서 5종 동기화(AGENTS/README/README-ko 96→97, QUICK-REFERENCE, smart-setup-registry) (be9013d)

### Documentation
- **readme**: 릴리즈 테이블에 v4.12.1/v4.12.2/v4.13.0 항목 추가 (영/한)

## [4.12.2] - 2026-07-10

### Bug Fixes
- **hooks**: 비-git 경로에서도 프로젝트 루트 유지 — 루트 해석이 git rev-parse에만 의존해 비-git 프로젝트의 빌드 출력 폴더(`bin\Debug\net8.0-windows` 등)에 conversations/memory가 흩어지던 문제 수정. git 실패 시 2단 보정: ① 상위로 걸어 올라가며 기존 mnemo 루트 마커(`MEMORY.md`/`conversations/`) 탐색(HOME 제외), ② 빌드 출력 세그먼트(`bin|obj|dist|build|out|target|node_modules`) 첫 등장 앞에서 절단. Claude 훅 4종(save-conversation/save-tool-use/save-response/reconcile-conversations, ps1+sh)과 codex/gemini `save-turn`(ps1+sh) 총 12개 파일에 적용, codex/gemini `save-turn.sh`에는 v4.12.1의 HOME git-root 가드도 parity 반영 (2405df7)

## [4.12.1] - 2026-07-10

### Bug Fixes
- **hooks**: 훅 stdin 워치독 fail-open — Claude "UserPromptSubmit hook timed out after 60s"의 원인(활성 턴 중 제출 시 stdin 미전달로 무한 대기)을 15초 bounded read + 조용한 종료로 차단. PS 5.1의 `[Console]::In` 동기 블로킹 함정은 `OpenStandardInput`+StreamReader로 우회하고, 워치독 초과 시 즉시 종료(미완료 stdin read가 남은 채 native 명령 호출 시 PS 5.1 stdin 전달 행, 실측 재현). codex/gemini `save-turn`에 stdin fallback 워치독 + HOME git-root 가드(dotfiles repo로의 대화 오배치 방지), chronos `continue-loop`은 payload 소스를 argv → pipeline → stdin(bounded)으로 재정렬해 save-turn 체인 행 제거 (cea7a8b)

### Documentation
- **readme**: v4.12.0 마일스톤·릴리즈 테이블 항목 추가 (5e050aa)
- **fonts**: `document.fonts.check()` 한글 unicode-range 서브셋 false-negative 주의 병기 (d0bcaea)

## [4.12.0] - 2026-07-09

### Features
- **aphrodite**: MengTo/Skills(MIT) 정독 후 선택 흡수 업그레이드 — 스타일 레시피 12종(`frontend-design/references/style-recipes/`, 경계 선언 + hex 토큰 + 한·영 폰트 스택 + Tuning Knobs + DESIGN.md 컴파일 매핑, 전 색 쌍 WCAG 대비 계산 검증), 테크닉 레시피 9종(`technique-recipes.md` — 그림자/blur/보더 그라데이션/텍스트 리빌/GSAP+Lenis 검증 값), Phase 2 레퍼런스 자산화(스크린샷/URL/영상/HTML → 섹션 해부 슈퍼프롬프트 `docs/design-refs/`, `reference-capture-guide.md`), Phase 3 구현 지시 스켈레톤(GOAL~NEGATIVE) + variants>rerolls 규율. 원본의 결함(hex/폰트 부재 draft 산문, macOS 전용 `sips` 캡처)은 CSV DB 바인딩과 Playwright 절차로 보완 (518324b)
- **chronos**: "루프가 중간에 멈춤" 두 원인 차단 — ① 1.5순위 heartbeat 엔진(`--heartbeat`, Claude 전용): /goal 설정 생략 시 엔진 없이 돌다 멈추던 갭을 네이티브 /loop 인터벌 재진입으로 해소(멱등 재진입 + `setup-loop --goal-mode` 하드 가드 공유) ② 점수형 완료 조건 명문화: 품질 점수(90점 이상 등)는 자동 감지되지 않으므로 `--completion-promise`에 3요소(임계값·측정 방법·대화 출력) 필수 (9dfdd65)

### Documentation
- **quick-reference**: 아프로디테 파이프라인(스타일레시피→레퍼런스 자산화)·크로노스 엔진 구성(/goal 1순위, /loop 심장박동 1.5순위) 반영 (52b918d)

## [4.11.1] - 2026-07-06

### Bug Fixes
- **install**: install Orchestrator MCP dependencies in each target global install path (`~/.claude`, `~/.codex`, `~/.gemini`) before registration. Fresh Codex installs no longer register a broken `orchestrator` MCP that exits during `initialize` because `node_modules` is missing. (9aaa2f7)

## [4.11.0] - 2026-07-05

### Features
- **zephermine**: add an unknowns-first planning flow that records `research-decision.md`, creates `unknowns.md`, asks only architecture-changing blockers, and writes inferred interview assumptions when no live question is needed (2dd6ead)
- **domain-dictionary**: make Zephermine context mode no-stop by default, auto-seeding clear global terms, auto-merging low-risk dictionary updates, and asking only on blocking conflicts (2dd6ead)
- **workpm**: add blindspot passes and `implementation-notes.md` deviation logging so implementation sessions preserve conservative plan departures for the next run (2dd6ead)
- **agent-team**: require workers to record implementation deviations with reasons, alternatives, and affected files (2dd6ead)
- **clio**: add `CHANGE-QUIZ.md` generation so reviewers can verify they understand long agent-led changes before merge (2dd6ead)
- **frontend-design**: add divergent static prototypes to surface unknown knowns before full implementation (2dd6ead)

### Documentation
- **readme**: document the v4.11.0 unknowns-first planning workflow in English and Korean READMEs (2dd6ead)

## [4.10.1] - 2026-07-04

### Bug Fixes
- **install**: Claude 설치에서도 글로벌 `SKILLS-CATALOG.md`/`AGENTS-CATALOG.md`를 생성하고, Claude/Codex/Gemini mnemo 규칙이 각 CLI 전역 카탈로그를 우선 조회하도록 정리. `/chronos` 같은 스킬 호출이 현재 프로젝트 루트의 없는 카탈로그 파일을 읽다 실패하는 문제를 막음 (5054326)

## [4.10.0] - 2026-07-01

### Added — DESIGN.md 정본 + 한글 폰트 실제 로드 가드레일

실제 한글 UI로 `/aphrodite`를 끝까지 돌려 검증하며, "부를 때마다 색·폰트가 달라지는" 드리프트와 "한글이 조용히 시스템 폰트로 폴백되는" 두 통증을 닫았다.

- **DESIGN.md 정본 채택** — 구글 `@google/design.md` 포맷(YAML 토큰 + 산문 2층)을 아프로디테 디자인 정본으로 채택하고, 구글이 빠뜨린 에이전트 배선·단일소스·검증을 더함. `design-md-guide.md` 신규(스키마 + lint/export + 레거시 마이그레이션), design-plan은 CSV 팔레트를 DESIGN.md에 고정해 재호출 드리프트 방지, mnemo 3-CLI 가드레일에 "DESIGN.md 먼저 읽기" 주입, stitch도 DESIGN.md 스키마로 통일·체이닝
- **폰트 실제 로드(검증)** — 라틴 페어링만 픽하면 한글이 시스템 폰트로 조용히 폴백(Space Grotesk/DM Sans엔 한글 글리프 없음). "폰트 실제 로드" 규칙(@import/link 실제 로드 + `document.fonts.check` 확인 + 한글 UI는 Pretendard 등 한글 웹폰트 동반)을 mnemo 3-CLI 가드레일 + ui-ux-auditor 검증(grep 패턴)에 추가
- **한글 전용 페어링 우선** — 실전 검증 결과, 한글 UI는 라틴 페어링에 Pretendard를 덧대기보다 `font-pairings.csv`의 한글 전용 페어링(Hahmlet/Noto Serif KR/Gowun Batang + Pretendard/Noto Sans KR 등)을 직접 픽하면 한 폰트가 한글·라틴을 다 커버해 폴백 함정(gotcha 041)을 구조적으로 회피. 덧대기 경로는 라틴 페어링을 쓸 때의 폴백으로 유지
- **다크/라이트 테마 규칙** — 흔히 놓치는 3곳(컨테이너 `div` 배경 / 텍스트 반전 / `<select>` option `color-scheme`)을 mnemo 가드레일 + ui-ux-auditor 검증에 반영

### Fixed — 훅 타임아웃 + AskUserQuestion 스키마

- **훅 30초 타임아웃 방지** — Claude Code 기본 30초 훅 타임아웃이 일시적 부하나 stdin EOF 지연 시 초과되어 "hook timed out after 30s — output discarded" 경고와 함께 출력이 버려지던 문제. 훅 명령 생성기 4곳(install-hooks-config.js · mnemo/gemini-mnemo/codex-mnemo install.js) 전부에 timeout 60초 상향 + `powershell -NoProfile` 적용(프로파일 로드 비용 제거). Claude/Gemini 라이브 검증 완료
- **한글 폰트 정본 강제** — 한글 시스템 폴백의 진짜 원인은 정본(DESIGN.md) typography를 라틴 단일값으로 박은 것(Phase 3 "토큰 그대로 사용"이 전파). 규칙이 footnote에만 있고 정본 생성 단계엔 없던 갭을 메움. `fontFamily`를 CSS 스택 문자열로(스택 순서 트레이드오프 명시) + Playwright 재검증
- **AskUserQuestion 스키마 위반** — 구조화 질문 템플릿이 옵션 4개 초과·header 12자 초과로 'Invalid tool parameters'를 유발하던 문제. 아프로디테 프리셋(스타일/타입 7개)에 대표 4개 + Other 가드, zephermine research/domain 템플릿 header 한글 축약 + 옵션 4개 분할 가드

### Documentation
- **README** — Zeus 하니스 + Chronos 루프 흐름을 생성 PNG 다이어그램으로 영/한 README에 문서화

## [4.9.0] - 2026-06-25

### Added — Always-on 디자인 가드레일 + 구현 전 조회 가드 + 핸드오프 Feature Map

frontend-design의 `auto_apply`가 어떤 훅도 읽지 않는 no-op이라 일반 디자인 요청에 안티-슬롭 지침이 적용되지 않던 문제를 해결하고, "이미 구현된 걸 또 구현"·"핸드오프에 무엇을 구현했는지 안 남음" 두 통증을 닫았다.

- **디자인 가드레일 always-on 주입** — 안티-슬롭 디자인 지침을 3-CLI always-on(CLAUDE.md/AGENTS.md)에 주입(호출 없이 항상 적용). 2026 웹 플랫폼 반영: 네이티브 스크롤 타임라인(`animation-timeline: view()/scroll()` 우선, 핀·스냅·WebGL만 GSAP+Lenis) · View Transitions API · 컨테이너 쿼리 · `:has()` · OKLCH. 한·영 글꼴 페어링 원칙(Pretendard 기본 + 눈누 탐색, 무게/대비 DNA를 맞춰 한 시스템). 압축 ~24%. 실증 검증(도파민/에디토리얼/브루탈 3종 렌더 + 브라우저 확인)
- **구현 전 조회 가드(재구현 방지)** — "X 구현/추가" 요청에 코드 전 조회: codemap 먼저 → README/docs + 핸드오프 → grep, 신규/개선/중복 분류. 새 스킬/오케스트레이터는 인접 파이프라인(zeus·zephermine·agent-team)과도 대조. zephermine 코드베이스 리서치 보강
- **핸드오프 Feature Map** — Feature/Flow/Decision Snapshot(구현 기능·기능 경계·구성도/흐름도·결정) + Menu/Screen Map(화면별 기능 + done/partial/planned 상태). 다이어그램은 기능 세션에만 필수(비기능 세션 면제). validator 강화(필수 섹션·조건부 다이어그램·h3 regex·verdict)
- **agent-team·chronos 경계면 정합성** — "빌드 통과 ≠ 정상"(TS 제네릭이 런타임 mismatch 은닉) → API 응답 shape↔훅 타입·경로↔href 정적 교차비교를 통합 게이트 앞에(웹 한정). 완료 게이트 어휘 Claude/Codex parity. chronos FIND 도구 근거화(모델 직관 전 정적 신호) + chronos-worker parity

### Fixed — 외부 도구/호환성 감사

웹 검증 기반으로 stale 외부 도구·모델 라벨·문서-코드 불일치·버전 업그레이드 지뢰 정정.

- **호환성 지뢰** — Pydantic v2(regex→pattern·from_orm→model_validate·Config→model_config), Next.js 15 async params/searchParams(Promise), MySQL 8.4(`--default-authentication-plugin` 제거), docker compose v2(스페이스), MUI v7 Grid(size), pg_dump 버전 매칭, OpenAPI 3.1 지원, Tailwind v4 `@config`/`@theme`
- **stale 외부 도구** — wrangler 미존재 `check` → `deploy --dry-run`, GitHub Actions v3, marp `--pdf-notes`, hestia 폐기 도구(ts-prune/depcheck/unimported)→knip
- **문서-코드 정합** — pdf(weasyprint→playwright 잔재), excel2md/ppt-generator 미구현 기능 문서 제거, dist stale 모델 라벨 src 동기화
- **동기화** — SKILL.md 원자적 sync로 gotcha 028(codex+gemini 일시 누락) 제거

## [4.8.7] - 2026-06-23

### Added — 루프 정직성: 완료 계약(028) + 독립 검증(034) + 훅 소진 표면화

Forward-Future/loop-library 카탈로그의 028(completion-contract)·034(multi-LLM convergence) 패턴을 루프성 스킬과 훅 전반에 적용. 거짓 완료 방지와 검증 독립성을 강화했다.

- **완료 계약 (028)** — 요구사항→증거 매핑 + `proved/weak/missing/contradicted` 4상태 채점 + **예산/반복 소진을 success로 보고 금지(exhausted)**. chronos·zeus·minos·autoresearch·argos·agent-team·workpm 7개 스킬의 종료 판정에 적용
- **독립 검증 (034)** — autoresearch에 다른 모델 패밀리 독립 채점 게이트 추가(자기채점 오버피팅 방지), zeus argos 게이트에 위험 트리거 교차모델 수렴(결정론적 게이트 우선, 다른 모델은 백그라운드 병렬 — 구현 게이트는 느려지지 않음). chronos는 테스트 불가 산출물(스펙/설계/문서)에만 교차모델 VERIFY 적용
- **훅 정직성** — loop-stop·continue-loop(ps1/sh 4파일)가 max-iter/stale 소진 시 `EXHAUSTED` 사유를 systemMessage/resume 프롬프트로 표면화하고, 마지막 허용 턴에 "정직한 미완 보고" 경고를 주입. 거짓/불일치 `<promise>` 거부는 기존 코드 유지. dry-run 런타임 검증 ps1 5/5, sh `bash -n` 통과
- **헤르메스 grounding** — biz-strategy 시장 분석(TAM/SAM/SOM)에 출처 병기 + `[확인 필요]` 가드 추가. 출처 없는 환각 수치 방지(글로벌 "사실 근거" 규칙 정렬)
- 실파일 인용 기반 감사로 갭 도출 — code-reviewer·skill-judge는 034를 이미 충족(패치 불요), ceo는 devil's advocate 내장으로 패치 불요로 판정

## [4.8.6] - 2026-06-20

### Bug Fixes
- **orchestrator**: provider 설명에서 stale 모델 라벨(GPT-5.2 / Gemini 3 Pro) 제거. detectAIProviders가 CLI명만 표시 — 워커는 각 CLI 기본 모델로 실행되므로(모델 비지정) 라벨에 모델명이 불필요하고 stale만 유발했음. README/launch.ps1 + 3-CLI 설치본까지 정리 (5529fe2)

### Documentation
- **resources**: 방치된 외부 도구 문서 3건(multi-llm-integration, pal-mcp, claude-flow) 삭제 + README 인덱스 정리. 모두 4~5개월 미갱신·미사용 서드파티 도구 소개. External AI CLI 테이블 모델 라벨도 제거, 통계 25+→22+ (ff90cc1)

## [4.8.5] - 2026-06-17

### Fixed — mnemo notify 임계값 누적 카운터 버그 (delta 전환)

`save-response`/`save-turn` 훅의 mnemo-status notify가 `observations.jsonl` **누적 total**(>=500)로 판정해, 누적이 한 번 임계를 넘기면 `/memory-distill`을 돌려도 파일이 비워지지 않아(append-only) **매 턴 영구히 경고가 뜨던** 문제를 수정. 실제로 이 레포는 누적 1780건이라 경고가 상시 발화 중이었다.

- **판정 기준을 누적 total → delta(마지막 정제 이후 새 raw)로 전환.** 기준선은 `memory/.mnemo-distill-offset` 마커(`<gotchas> <learned> <ref_epoch>`)에 기록
- **정제 자동 감지 + baseline 리셋:** `gotchas/learned`의 정제 `.md` 최신 mtime이 마커보다 새로우면 정제가 일어난 것으로 보고 baseline을 현재 누적값으로 리셋 → 정제하면 경고가 실제로 사라짐. 별도 producer 배선(SKILL/handoff 수정) 불필요
- **임계 미만이면 묵은 `.mnemo-status.md` 자동 정리**
- **임계값:** 누적 500 → delta 200, 핸드오프 14일은 유지. 메시지도 "새 관찰 N건(누적 M)"으로 변경
- **적용 범위:** Claude `save-response` + Codex/Gemini `save-turn` + 동면 `save-response` 복사본까지 ps1/sh 16개 파일 전부. PowerShell 파서 + `bash -n` 구문 검증, 실제 함수 추출 4시나리오(정상/임계초과/정제후리셋/임계미만) 동작 검증 통과
- `skills/project-gotchas/config.json`: `notify_threshold_total` → `notify_threshold_new_observations`(delta 의미)로 갱신

## [4.8.4] - 2026-06-15

### Added — 프롬프트 규율 가드레일 상시 적용 (3-CLI always-on)

스킬을 호출해야만 적용되던 프롬프트 디시플린을, 스킬 없이 묻는 일반 턴에도 상시 적용되도록 mnemo 주입 템플릿에 가드레일 섹션 추가. 설치 시 각 CLI의 always-on 파일(CLAUDE.md / AGENTS.md)에 주입된다.

- **상시 가드레일 3종(의례 없는 항목만 → 과적용 위험 최소화):** 사실은 출처/도구로 확인(`[확인 필요]` 표기), 검증은 외부 신호로(자기판단 금지), 페르소나는 톤 전용(정확도 보장 X)
- **무거운 의례(ToT/ReAct/반복개선)는 인라인하지 않고 스킬로 라우팅** — 2계층 상호보완: 가드레일은 일반 턴, 스킬은 트리거된 깊이
- 맨 위 가드: 단순 턴엔 추가 절차 없이 바로 답(과적용 금지)
- `claude-md-rules.md` + `codex/gemini agents-md-rules.md` 3종 동일 적용, 3-CLI 라이브 설정에 주입 확인

근거: "LLMs Cannot Self-Correct Reasoning Yet"(ICLR'24), "When 'A Helpful Assistant' Is Not Really Helpful"(EMNLP'24). v4.8.3 스킬 보완의 상시화 버전.

## [4.8.3] - 2026-06-15

### Added — 프롬프트 기법 감사 기반 스킬 보완 (3패턴 일괄)

검증된 프롬프트 기법(Tree of Thoughts, 자기검증 한계 ICLR'24, 페르소나 무용 EMNLP'24, 메타프롬프트) 기준으로 ~21개 스킬을 감사하고, 갭을 3패턴으로 묶어 일괄 보완. 모두 chronos 보강(v4.8.2)과 같은 원리 — "자가판단 금지, 외부 검증으로만 멈춤".

**패턴 A — 자기판단 게이트에 외부근거 강제:**
- **agent-team / agent-team-codex**: 검증 통합 게이트를 선택→필수 완료권한(빌드+전체테스트+E2E)으로 승격. Grep 기반 AC는 사전점검으로 강등
- **zeus**: SUCCESS 판정을 minos 통과율+빌드 green에 바인딩, argos/minos 자동승인 시 통과 수치 기록 의무
- **skill-judge**: 독립 adversarial 교차검증(Step 4.5) 추가 — 반대 입장 재채점 + 조정, Redundant 판정은 외부 신호 의무
- **clio**: Phase 3 문서 사실 검증 게이트 — 소스 미확인 수치/식별자는 `[확인 필요]`
- **ko-en-translator**: 의료/법률 고위험 용어 외부 용어집 조회 의무
- **writing-specialist**: 사실 검증 패스 + 페르소나는 톤 전용 명시
- **professional-communication / crafting-effective-readmes**: 발송 전 사실 확인 / 명령 실행 검증

**패턴 B — 단일경로 → 대안 생성+채점 (ToT):**
- **zephermine**: Step 12를 전략 후보 2-3개 생성·루브릭 채점·선택으로 확장 + plan.md `## 전략 선택` 앵커
- **workpm (native/MCP)**: 제안 3개를 fit/risk/effort 루브릭으로 채점(사용자 떠넘김 방지)
- **biz-strategy**: 경쟁 비즈니스모델 2-3개 수요/해자/단위경제 채점
- **architect**: 매트릭스 작성 전 후보 2-3개 생성 강제
- **design-plan**: 팔레트/폰트 가중 루브릭 채점

**패턴 C — autoresearch 엔진 재사용:**
- **command-creator / manage-skills**: 생성물을 `/autoresearch` hill-climbing 루프에 연결

전 항목 3-CLI 동기화(.claude/.codex/.gemini). 출처 아이디어: baskduf/FableCodex Capability Ceiling, "LLMs Cannot Self-Correct Reasoning Yet"(ICLR'24), "When 'A Helpful Assistant' Is Not Really Helpful"(EMNLP'24).

## [4.8.2] - 2026-06-15

### Added — 크로노스 PARK 전 능력 에스컬레이션 사다리

검증 실패를 사람에게 주차(PARK)하기 전, 모델 능력을 한 칸 올려 한 번 더 시도하는 단계 도입. 기존엔 3회 재시도 실패 시 즉시 PARK였으나, 사람에게 결정을 떠넘기기 전 모델 능력으로 풀 수 있는 길을 먼저 소진한다. baskduf/FableCodex의 Capability Ceiling 아이디어를 chronos 규율에 맞게 적응.

- **에스컬레이션 사다리** — 재시도(사이클 내 3회) → 능력 1회 상향(추론 effort↑ / 더 강한 모델 / 둘 다 불가하면 focused review pass) → 그래도 실패해야 PARK. 같은 방식 재시도만으로 한 주차는 무효, 에스컬레이션은 이슈당 1회, 결과는 Owner Decision Brief 증거란에 기록
- SKILL.md에 "에스컬레이션 사다리" 전용 섹션 신설 + VERIFY 단계·PARK 표·주차 규칙·Owner Decision Brief 증거란·goal 목표문 필수 요소(6번)·예시 박스 반영
- chronos-worker(루트/skills 2사본, Gemini 3순위 경로) Verify 단계 동일 반영
- README 영/한 v4.8.0 섹션에 에스컬레이션 항목 추가
- 3-CLI 전역 설치본(.claude/.codex/.gemini) 동기화 완료

## [4.8.1] - 2026-06-14

### Fixed — mnemo 훅 프로젝트 루트 결정: 비-git 프로젝트 하위 폴더 오저장 방지

비-git 프로젝트에서 Bash로 하위 폴더(`reference/1week` 등)에 `cd`하면(작업 디렉터리가 이후 호출까지 유지됨) mnemo 자동저장 훅이 프로젝트 루트가 아니라 그 하위 폴더에 `conversations/`·`memory/`·`MEMORY.md`를 만들던 문제 수정.

- **루트 결정을 2-pass 후보 평가로 교체** — 후보(세션 시작 cwd → 마지막 cwd → transcript 디코딩 → PWD) 중 Pass 1 = git 루트가 잡히는 첫 후보(git repo는 어느 하위 폴더에서도 정규화), Pass 2 = 비-git이면 세션 시작(launch) cwd를 앵커로 사용. 전역 `cd`가 마지막 cwd를 옮겨도 launch cwd가 프로젝트 루트를 가리킴
- **HOME-git 가드** — HOME 자체가 git 저장소인 환경 방어: HOME을 후보에서 제외 + git 루트가 HOME이면 dotfiles repo로 보고 건너뜀
- 8개 훅(save-response/save-conversation/save-tool-use/reconcile-conversations × ps1·sh)에 동일 적용, 설치본(.claude/.codex/.gemini)·.agents 동기화. PowerShell 7/7 · Bash 7/7 시나리오 테스트 통과

### Removed

- agents/·hooks/에 잘못 추적되던 빈 memory scaffold 8개 제거 (gitignore 대상이 과거 커밋에 포함됐던 것)

## [4.8.0] - 2026-06-13

### Added — 크로노스 루프 프로그래밍: 주차(PARK) + Owner Decision Brief + 재진입 규약

Peter Steinberger의 maintainer-orchestrator 루프 분석에서 증류한 "루프는 의지가 아니라 구조로 유지된다" 원칙의 적용. 막힌 이슈 하나가 루프 전체를 멈추지 못하게 하는 3종 규율.

- **주차(PARK)** — 유효 사유 4가지(검증 3회 실패 / 권한 경계 / 외부 접근 부재 / 제품 결정)로만 주차 가능. 사유 없는 "막힘" 선언은 회피로 간주, 주차 전 갈 수 있는 데까지(재현/원인 분석/권한 안의 수정) 진행 의무
- **Owner Decision Brief** — 주차 이슈는 결재 가능 상태로 보고: 무엇/왜 지금/증거/트레이드오프/추천(의무 — 기술 분석을 사용자에게 떠넘기지 않음)/정확한 선택지. 사용자의 일은 4지선다(추천대로 승인/반려/접근 권한 1개 부여/문서화된 대안 택일)
- **재진입 규약(READ)** — 매 사이클 FIND 전 감사 로그 재독, 기억과 로그가 어긋나면 로그가 이김. 새 세션이 chronos-log.md만으로 루프 재개 — 루프 상태는 컨텍스트 윈도우가 아니라 파일에 있음
- **goal 목표문 필수 요소 6번 추가** — 주차만 남으면 Brief 보고로 종료 허용(거짓 promise 출력 금지). 주차-only 큐에서 goal 게이트가 영원히 미달 판정하는 데드락 방지
- chronos-worker(Gemini 3순위 경로) 2사본에 동일 규율 반영
- README 영/한 v4.8.0 섹션 + 루프 구조 다이어그램(`docs/assets/chronos-loop-programming.svg`)

### Added — 제우스 Decision Ledger (사후 결재 장부)

- `[ZEUS-AUTO:taste]` 결정을 결정 + 근거 + 기각한 대안 + **되돌리는 법** 규격으로 승격, 되돌리기 쉬운(reversible) 기본값 우선 명시
- Phase 6 리포트 Taste Decisions 섹션을 Decision Ledger로 개편, Next Steps에 장부 검토 항목 추가
- zero-interaction 유지 — 질문을 사전에 하지 않는 대신 결재를 사후로 이동

### Fixed — 크로노스 훅을 주차 정책과 정렬 (거짓 promise 보상 제거)

- loop-stop.ps1/.sh, continue-loop.ps1/.sh의 "`<promise>` 태그만 있으면 완료" 분기 제거 — 내용이 불일치하는 promise는 종료 대신 재투입. 거짓 promise를 기계가 보상하면 SKILL.md의 검증 게이트가 무력화됨
- 멀티라인 promise 매칭 보강, 재투입 너지 메시지에 주차 규칙 주입(막힌 이슈는 사유와 함께 주차, 주차는 할 작업으로 세지 않음, 최종 보고에 Brief)
- 검증: loop-stop.ps1 기능 테스트 4/4(불일치 거부 / 정확 일치 종료 / 주차-only Chronos Complete 종료 / 마커 없음 재투입), .sh 동일 로직 + 문법 검증

### Fixed — codex-mnemo notify 판정 순서 (save-turn 체인 래퍼 보존)

- IDE 알림 제거 검사가 save-turn 체인 검사보다 먼저 실행되어, "save-turn 체인 + 자체 알림"을 겸하는 외부 래퍼까지 제거하던 문제 수정 — Codex notify는 단일 슬롯이라 외부 도구 통합이 재설치로 조용히 끊겼음 (실측 후 교정)
- 체인 검사 우선으로 겸용 래퍼는 보존(Refreshing 분기), save-turn을 체인하지 않는 순수 알림 체인만 제거. 설치기 재실행으로 보존 검증

## [4.7.1] - 2026-06-11

### Added — ui-ux-auditor 시각 검증 (스크린샷 관찰 채점)

아프로디테 파이프라인의 구조적 약점 해소: 12신 중 유일하게 결과물을 안 보고(Grep 코드 검사 + 모델 자가채점) 판정하던 디자인 영역에 관찰 기반 게이트를 추가. 사용자 피드백 "자동화 테스트만으로는 부족, 실제 브라우저 확인 필수"의 디자인 영역 적용.

- **Step 2.5 시각 검증 신설** — dev server 준비(minos Step 3 감지 순서 재사용) → 주요 페이지 스크린샷 캡처(데스크톱 1440×900 / 모바일 390×844 × 라이트/다크) → 스크린샷을 이미지로 직접 읽어 관찰 채점
- **캡처 경로 이중화** — 1순위 로컬 `npx playwright screenshot`(MCP 불필요, 3-CLI 공통), 2순위 Playwright/chrome-devtools MCP
- **충돌 규칙** — Grep 결과와 관찰이 다르면 **관찰이 이김** (코드에 `dark:`가 있어도 화면에서 안 보이면 실패)
- **폴백 투명성** — 서버 구동 불가 시 정적 스캔으로 폴백하되 스코어카드에 "관찰 미반영" + 등급 `*` 표기
- design-plan(아프로디테) Phase 4가 시각 검증을 필수로 명시, 기존 "8영역" 표기 오류도 9영역으로 정정
- **스모크 테스트 실증** — 결함 4종(다크모드 대비 붕괴, 보라 그라데이션, 3열 대칭 그리드, 고정폭 가로 오버플로)을 심은 테스트 페이지로 캡처→관찰 절차를 end-to-end 실행, 4/4 관찰 검출 확인 (`npx playwright screenshot` 동작 검증 포함)

### Changed — design-plan(아프로디테) 구현 범위 "외관 한정" 명시

- Phase 3에 담당/범위 밖 구분표: 토큰·레이아웃·마크업·스타일·비주얼 인터랙션은 담당, 상태·API 연동·비즈니스 로직·라우팅은 포세이돈/다이달로스 몫
- 파이프라인 모드(포세이돈 구현 후)는 로직 변경 금지, 단독 모드는 mock + `TODO(기능)` 주석으로 인계

### Fixed — clio v2.1.1: GO/NO-GO 판정식 구멍 2개 보완

- minos 결과를 판정식에 반영 (PASS=GO 조건 / CONDITIONAL=CONDITIONAL GO / FAIL=NO-GO) — 기존엔 수집만 하고 판정에 미반영
- 공허한 GO 차단 — 테스트 0개는 "전체 통과"로 인정하지 않음 (테스트 부재 시 최대 CONDITIONAL GO)
- `--force`/`--docs-only` 게이트 우회 시 산출물 상단에 미통과/미수행 표기 의무화

## [4.7.0] - 2026-06-11

### Changed — 네이티브 결합 감사 후속 정리 (5건)

2026-06-10 전체 결합 감사(병렬 Explore 에이전트 5개)에서 나온 수정 대상을 일괄 반영.

- **zeus** — Auto-Continue Contract에 네이티브 `/goal` 관계 명시: zero-interaction 원칙상 훅 자동 재개를 기본 엔진으로 유지(goal은 사용자 입력 필요), 단 사용자가 `/goal`을 미리 설정한 경우 setup-loop 부트스트랩 생략(이중 Stop 게이트 방지 — 크로노스 `--goal-mode`와 동일 원칙)
- **agent-team** — `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` env var 요구를 구버전 호환 항목으로 강등 (현행 Claude Code는 Teams 도구 기본 제공)
- **메모리 경계 명시 (4파일)** — mnemo/memory-distill/memory-compact description + CLAUDE.md 메모리 규칙에 "프로젝트 루트 3계층 메모리는 Claude 네이티브 auto-memory(~/.claude/projects/)와 별개" 경계 추가, 중복 기록 방지 규칙 포함
- **orchestrator** — 네이티브(Agent Teams/spawn_agent) vs MCP 모드 선택 기준표 추가 (규모/CLI/파일잠금 기준)
- **auto-continue-loop** — flow-verifier가 주장하던 `--flow-verify` 옵션의 수신측 정의를 크로노스 옵션 테이블에 추가 (반쪽 연동 해소)
- **zephermine** — 네이티브 plan mode와의 구분 명시: plan mode는 단일 작업 계획 게이트, 젭마인은 다운스트림이 소비하는 아티팩트 생산 파이프라인. plan mode는 쓰기 금지라 그 안에서 젭마인 실행 금지 경고 추가
- **clio v2.1.0 — humanizer 한국어 윤문 연동** — v4.6.0에서 강화한 humanizer 한국어 모듈이 정작 한국어 문서를 대량 생산하는 클리오에 연결돼 있지 않던 공백 해소. Phase 3에 2단계 적용: 생성 시 번역투/AI 문체 금지 제약 주입 + 생성 후 S1 패턴 윤문 패스(과잉편집 가드 준수, USER-MANUAL > PRD > TECHNICAL 우선순위)
- **minos / argos** — 네이티브 `/run`·`/verify`와의 역할 구분 한 줄 명시 (자체 절차가 의도된 설계임을 표기). argos 연관 스킬 표의 code-reviewer 항목도 v4 기준으로 정정 — diff 기반 자재검사(시공 중) vs spec 기반 준공검사(아르고스)는 입력·시점이 달라 diff 엔진으로 대체 불가

### Fixed — chronos 구 별칭 /loop 폐기 (네이티브 /loop 충돌)

Claude Code에 네이티브 `/loop`(주기 반복 실행기: 인터벌 또는 자가 페이싱으로 프롬프트/커맨드 재투입)가 들어오면서 크로노스의 별칭 `/loop`와 이름이 충돌. Claude에서 `/loop` 입력 시 네이티브가 우선 매칭되어 별칭이 사실상 무력화됐고, Codex/Gemini에서만 크로노스로 연결되는 크로스-CLI 불일치가 생김. 호출명 통일 정책에 따라 별칭을 전 CLI에서 폐기.

- `skills/auto-continue-loop/SKILL.md` — description/triggers/공식 호출명에서 `/loop`·`loop` 제거, 폐기 사유 명기. "/goal(Stop 게이트) vs /loop(반복 실행기) vs /chronos(루프 규율)" 3종 비교표 추가
- `skills/codex-mnemo/templates/agents-md-rules.md`, `skills/gemini-mnemo/templates/agents-md-rules.md` — 우선 고정 alias에서 `/loop` 제거
- `QUICK-REFERENCE.md` — 경로 테이블 갱신

### Changed — code-reviewer v4: 네이티브 엔진 위임 + 정책 레이어 분리

Claude(`/code-review`)와 Codex(`/review`, `codex review --base`) 양쪽에 네이티브 리뷰 엔진이 생기면서, code-reviewer 스킬이 직접 수행하던 일반 리뷰가 중복이 됨. v3.0.0 → v4.0.0으로 재구성하여 리뷰 엔진과 정책 레이어를 분리.

- **엔진 위임 (Step 2 신설)** — CLI 감지 후 경로 분기: 경로 A(Claude → 네이티브 code-review 스킬, effort high), 경로 B(Codex → `codex review --base` / `--uncommitted` / 비대화형 `codex exec review`), 경로 C(Gemini 등 네이티브 없음 → 기존 풀 경로 폴백). 네이티브 호출 실패 시에도 경로 C 폴백
- **정책 레이어 P1~P5 (공통)** — 네이티브가 못 하는 것만 담당: P1 Scope Drift 감지, P2 도메인 보강 패스(LLM 출력 신뢰 경계, Enum 완전성, 비동기/동기 혼합, 컬럼명 안전 — 경로 A/B만), P3 Suppressions, P4 Fix-First(AUTO-FIX/ASK 분류), P5 통합 보고서(Engine/source 표기 추가)
- **경계 명시** — `/code-review ultra`는 사용자 트리거 전용(과금)이라 스킬이 호출하지 않으며 권유 안내도 하지 않음. 포세이돈 Step 5 자재검사 teammate는 Skill 도구 접근이 보장되지 않으므로 경로 C 체크리스트 임베드 방식 유지
- **풀 경로 보존** — v3의 2-Pass Critical 체크리스트, Specialist 병렬 dispatch, Adversarial Review는 경로 C 상세로 전부 유지 (Gemini parity + 폴백 + teammate 임베드 소스)

### Docs — Codex 네이티브 /review 문서화

`docs/resources/codex-cli.md`에 그동안 누락돼 있던 Codex 내장 리뷰 기능(TUI `/review`, `codex review --base/--uncommitted`, `codex exec review`, GitHub `@codex review`) 섹션 추가.

## [4.6.0] - 2026-06-10

### Added — Humanizer 한국어 윤문 모듈 + 절차적 가드

humanizer 스킬에 한국어 번역투 전용 모듈을 신설하고 윤문 절차 노하우를 흡수해 v2.1.1 → v2.5.0으로 강화. 기존 humanizer는 영어 패턴(Wikipedia "Signs of AI writing")만 다뤄 한국어 글의 진짜 AI 신호(번역투·명사화·쉼표 습관)를 놓쳤음. 한국 번역학 계보 기반 분류 체계를 도입해 해결.

#### Added — 한국어 번역투 모듈 (10분류 67패턴)

A 번역투 문법 ~ J 시각장식까지 10개 대분류. 핵심 지표로 연결어미 뒤 쉼표(인간 글의 4.84배, 단일 최강 신호), ~성/~적/~화 명사화, 진행형 과다, 대명사 직역 등 한국어 고유 AI 신호 포함. 정량 1차 스캔(수치 기반 진단) + 장르별 가드레일(에세이/논문/블로그/대본/격식체) 추가.

#### Added — 심각도 등급 + 과잉편집 가드 (영/한 공통)

24개 영어 패턴 + 67개 한국어 패턴에 S1(항상 제거)/S2(군집만)/S3(중첩만) 등급 부여. 변경률 30% 경고 / 50% 중단 가드로 의미 훼손 방지.

#### Added — 윤문 절차 노하우

Do-NOT 사전 마스킹(고유명사·숫자·인용 보호), 위험도순 수정(D→A→I→G→H→F→B→C·J→E), 변경률 실시간 추적 + 안전버전 롤백, 단일 롤백 게이트, 의미 drift 정밀 체크(인과 역전·한정사·의무 강도·극성), 윤문 전후 패턴 카운트 비교.

분류·절차는 im-not-ai(MIT) v2.0 taxonomy 참고. 3개 CLI(Claude/Codex/Gemini)에 배포 완료.

### Docs — api-tester 유지 근거 정정

에이전트/스킬 정리 감사에서 api-tester를 passive로 잘못 분류했던 것을 정정. spawn 0 + 스킬 상위호환이 실제 유지 근거.

## [4.4.2] - 2026-05-30

### Fixed — Chronos Hardening + Cross-CLI Parity

3-CLI에 걸친 Chronos 자동 재투입 메커니즘의 결함 3가지를 발견하고 수정. 한 사이클 돌고 멈추거나, 메시지 길이 때문에 종료 신호가 미탐되거나, Gemini에선 아예 작동하지 않던 문제들이 동시에 있었음. 5회 반복 카운터 스트레스 테스트로 재투입 메커니즘 end-to-end 검증.

#### Fixed — done-pattern 조기 종료 오탐

Stop 훅의 종료 감지 정규식에 `모든.*작업.*완료`, `더 이상.*고칠.*없`, `남은.*이슈.*없` 등 느슨한 서술형 패턴 6개가 있어, AI가 사이클 중간에 진행 보고를 할 때(예: "1번 버그 수정. 모든 작업이 완료되었으니 다음 사이클로 넘어가겠습니다") 이를 완료 선언으로 오인해 루프를 조기 종료시키던 문제. SKILL.md가 명시한 종료 계약("`Chronos Complete` 마커 또는 `<promise>` 태그만 종료")과 코드가 모순되고 있었음. 명시적 마커만 남기도록 정리.

대상 파일 (8개, 소스 + Claude/Codex/Gemini 활성 복사본):
- `hooks/loop-stop.{ps1,sh}`
- `skills/auto-continue-loop/scripts/continue-loop.{ps1,sh}`
- `.agents/hooks/`, `~/.claude/hooks/`, `~/.codex/hooks/`, `~/.gemini/hooks/`

재현 테스트: 6개 진행-보고 문장 중 5개가 OLD에선 조기 종료 트리거, NEW에선 모두 "계속"으로 판정. `Chronos Complete` 1건만 "종료" → PASS.

#### Fixed — tail-500 가드로 인한 종료 신호 미탐

종료 감지가 마지막 500자만 검사하던 가드(`$tailOutput = $lastOutput.Substring(...)`) 때문에 `<promise>` 태그가 메시지 상단에 있고 뒤에 긴 설명/표/태그가 붙으면 종료 신호가 끝 500자 밖으로 밀려나 미탐 발생. 이 가드의 본래 목적은 위에서 제거한 느슨한 패턴의 오탐 방지였으나, 명시적 마커만 보는 새 로직에선 가드의 존재 이유가 사라지고 미탐 위험만 남음. 전체 출력 검사로 변경.

재현 테스트: 507자 메시지(promise 상단 + 긴 설명)에서 OLD=False(놓침), NEW=True(종료) → PASS.

#### Fixed — Gemini state-path 하드코딩 (Gemini Chronos 완전 무력화)

`loop-stop.ps1/.sh`가 `$stateFile = ".claude/loop-state.md"` 하나만 보고 있었음. setup-loop는 Gemini 세션이면 `.chronos/loop-state.md`에 상태를 만들지만, loop-stop은 `.claude/`를 찾아 없으니 그냥 통과 → Gemini에서 Chronos가 절대 작동하지 않던 버그.

3-경로 탐색으로 변경: `.claude/`, `.codex/`, `.chronos/` 순서로 먼저 발견된 것 사용.

```powershell
$stateCandidates = @(".claude/loop-state.md", ".codex/loop-state.md", ".chronos/loop-state.md")
$stateFile = $stateCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
```

행동 시뮬레이션: `.chronos/loop-state.md`만 만들어둔 상태에서 훅 실행 → 정상 탐지 및 처리(이전 버그라면 조용히 통과 + 파일 잔존).

#### Changed — 알림 fanout 제거 (Mnemo 인스톨러/save-turn)

Mnemo 인스톨러와 save-turn 훅에서 데스크톱/IDE 알림 체인을 제거. save-turn, Chronos 체인, hook-bridge 흐름은 유지. 더 portable한 워크플로우로 정리.

#### Verified — Codex 호환성 감사

체인 구조 end-to-end 검증: `notify (config.toml)` → `ide-response-notify-wrapper.ps1` → `save-turn.ps1` → `continue-loop.ps1` → `codex exec resume --last`. continue-loop.ps1의 상태 파일 탐색은 이미 3-경로 지원.

#### Verified — Claude 재투입 스트레스 테스트

5회 반복 카운터 루프로 메커니즘 end-to-end 입증. iteration 1~4 진행 보고만 출력(promise 없음) → Stop 훅 `decision: block` + reason 재투입 → 다음 iteration. iteration 5에서 `<promise>5회 도달</promise>` → 매칭 → state file 삭제 → 종료. 재투입 4회 발동 직접 확인.

#### Cleaned — Memory 정제

gotchas/learned 항목 정제(memory-distill 정기 운용 결과). Mnemo/Chronos 런타임 잡파일(`docs/chronos/`, `memory/.mnemo-status.md`)은 이미 `.gitignore`로 처리되어 추가 작업 불필요.

---

## [4.4.1] - 2026-05-11

### Fixed — mnemo 점검 패치 (의도와 문구 일치 + 인지 안내 + 누락 보강)

v4.4.0 직후 mnemo 시스템 종합 점검 결과 발견된 갭들을 정리. **자동 분석기는 의도적으로 두지 않았다**는 설계 의도(LLM 호출 비용 절감)를 SKILL.md/config.json 문구와 일치시키고, 핸드오프 누락 시 사용자 인지를 도울 비용 0짜리 안내 메커니즘 추가.

문제 진단: raw observations 1038건 누적, 마지막 핸드오프 2026-04-06으로 34일간 정제 멈춤. v4.4.0에서 적은 "임계값 50 자동분석"은 실제 호출 코드가 없는 문서 표현이었음. 사용자는 짧은 세션 후 핸드오프가 발동되지 않으면 정제 누락을 인지할 수단이 없었음.

#### Added — Stop/save-turn 훅에 mnemo-status notify (LLM 호출 X)

매 응답 종료 시 raw jsonl 누적량과 마지막 핸드오프 일수를 계산해, 임계값 도달 시 `memory/.mnemo-status.md` 파일 작성 + stderr 한 줄 안내.

| 항목 | 값 |
|------|-----|
| raw 누적 임계값 | 500건 |
| 마지막 핸드오프 임계값 | 14일 |
| LLM 호출 | 없음 (단순 텍스트 출력) |

대상 파일 (6개, Claude/Codex/Gemini × .sh + .ps1):
- `hooks/save-response.{sh,ps1}` (Claude Stop)
- `skills/codex-mnemo/hooks/save-turn.{sh,ps1}` (Codex notify)
- `skills/gemini-mnemo/hooks/save-turn.{sh,ps1}` (Gemini AfterAgent)

#### Fixed — SKILL.md/config.json 문구를 의도된 설계와 일치

v4.4.0에서 잘못 적은 "임계값 자동 분석" 표현을 정정. 자동 분석기는 의도적으로 두지 않으며, 정제는 사용자 의지(`/memory-distill`) 또는 세션 경계(핸드오프)에서만 발동.

| 파일 | Before | After |
|------|--------|-------|
| `skills/project-gotchas/config.json` | `min_observations_to_analyze: 50` | `notify_threshold_total: 500` + `notify_threshold_handoff_days: 14` |
| `skills/project-gotchas/SKILL.md` | "안전망 자동분석" | "안내 출력 (LLM 호출 X)" |
| `skills/memory-distill/SKILL.md` | 자동 트리거 표 | 사용자 의지/세션 경계 트리거 표 |

#### Fixed — `list_handoffs.py` 파일명 파싱 버그

`YYYY-MM-DD-{slug}.md` 형식(HHMMSS 없음)이 "Date Unknown"으로 표시되던 버그 수정. HHMMSS 옵셔널 지원.

검증: `2026-04-06-v2.1-release.md` → "Date: 2026-04-06 00:00" 정상 표시.

#### Added — `check_staleness.py --all` 일괄 모드

기존: 인자로 핸드오프 파일 1개씩만 점검 가능 → 다수 핸드오프 점검 불편.
추가: 인자 없이 또는 `--all` 시 `docs/handoffs/` 전체 일괄 점검 + 요약 출력.

```
$ python check_staleness.py --all
Checking staleness for 3 handoff(s):
  Status     Level              Age  File
  [OK]       FRESH              <1d  2026-04-06-v2.1-release.md
  [OK]       SLIGHTLY_STALE     <1d  2026-03-13-140000-pipeline-architecture.md
  [WARN]     VERY_STALE         58d  2026-03-13-012826-codex-compatibility-wrap-up.md
```

#### Fixed — Codex sync EXCLUDE 누락 보강

`scripts/sync-codex-assets.js`의 `CODEX_EXCLUDE_SKILLS`에 `gemini-mnemo` 누락. Gemini 전용 스킬이 Codex 설치본에 잘못 들어가던 정합성 문제 해결.

| 설치본 | Before | After |
|--------|--------|-------|
| `~/.codex/skills/` | `codex-mnemo`, `gemini-mnemo` | `codex-mnemo`만 |

#### 적용

```bash
install.bat   # Windows
./install.sh  # macOS/Linux
```

새 세션부터 자동 안내가 활성화됩니다. 1038건 raw를 즉시 정제하려면 새 세션에서 `/memory-distill --rebuild` 실행.

## [4.4.0] - 2026-05-08

### Added — /memory-distill 스킬 + Dreaming-동등 자기개선 시스템

Anthropic Dreaming(2026-05) 발표를 계기로 메모리 정제 시스템을 보강. 사용자 의지 트리거(`/memory-distill`)와 분석 모델 격상으로 Dreaming의 핵심 기능(rebuild + 메인 모델 분석)을 멀티 CLI(Claude/Codex/Gemini) 환경에서 무료/저비용으로 구현.

문제 진단: raw observations 988건(326+662) 누적 동안 정제 .md 8% 미만(`memory/learned/`는 0개), 마지막 핸드오프 2026-04-06으로 한 달 이상 정제 흐름 중단. append-only 구조라 중복/모순 누적되며 부풀음.

#### Added — `/memory-distill` 스킬

신규 사용자 트리거 스킬(`skills/memory-distill/SKILL.md`). raw `observations.jsonl`을 정제 .md로 변환.

| 모드 | 동작 |
|------|------|
| `--scan` (기본) | 후보 미리보기, 파일 미생성 |
| `--apply` | 신규 정제 .md 생성 (incremental) |
| `--rebuild` | 기존 정제 .md + 신규 관찰 통째 재구성 (Dreaming-like) |

`--rebuild` 모드 처리:
- 중복 병합 (tags 70%+ 매칭 → 1개로 통합, observations 합산, last_seen 갱신)
- 모순 처리 (SUPERSEDED 패턴, 이력 보존)
- 기존 .md `.archive/`로 백업 후 NNN 재부여
- `index.md` + 카테고리 `.md` 동기화

`--type`, `--since`, `--min-cluster` 필터 지원.

#### Changed — gotcha-analyzer 모델 정책 격상

`cleanup-low` 티어(Haiku/mini/flash-lite) → 호출자 메인 세션 모델 상속. Dreaming(`model: claude-opus-4-7`)과 동등 분석 품질을 무료에 가깝게 얻기 위함.

| 항목 | Before | After |
|------|--------|-------|
| frontmatter | `model: haiku` + `model_tier`/`model_map` | model 미지정 (호출자 상속) |
| Claude 분석 모델 | haiku | claude-opus-4-7 |
| Codex 분석 모델 | gpt-5.4-mini + reasoning low | gpt-5.5 |
| Gemini 분석 모델 | gemini-3.1-flash-lite-preview | gemini-3.1-pro-preview |

비용 vs 품질 트레이드오프: 임계값 격하(아래)로 호출 빈도 감소 → 메인 모델 분석으로 정제 품질 ↑ → 노이즈 후보 .md 감소 → 사용자 검토 비용 ↓.

#### Added — gotcha-analyzer rebuild 모드

기존 incremental 모드(append-only)에 더해 `rebuild` 모드 추가. `/memory-distill --rebuild` 또는 핸드오프 정제 시 호출되어 동일 로직을 공유합니다.

#### Changed — 자동 분석 임계값 20 → 50 (안전망 격하)

같은 세션 내 학습은 컨텍스트가 처리하므로 정제는 세션 경계에서만 의미가 있다는 통찰을 반영. 주 정제는 핸드오프와 `/memory-distill`로 이관, 임계값 자동 분석은 핸드오프 누락 대비 안전망으로 격하.

| 트리거 | 빈도 | 깊이 | 역할 |
|--------|------|------|------|
| Stop 훅 (jsonl append) | 매 응답 | 0 | 관찰 수집 |
| 임계값(50) gotcha-analyzer | 가끔 | 가벼운 후보 추출 | 안전망 |
| `/memory-distill` | 사용자 의지 | 풀 정제 + rebuild | 주 정제 |
| 핸드오프 자동 추출 | 컨텍스트 위기 | 풀 정제 + 통합 | 세션 경계 정제 |

#### Documentation

- `README.md`, `README-ko.md`: 95 → 96 skills, 메모리 섹션 + Haiku analyzer 표기를 "메인 모델 상속"으로 갱신
- `AGENTS.md`, `QUICK-REFERENCE.md`: memory-distill 등록
- `docs/smart-setup-registry.json` `internal-skills`에 추가

#### 적용

```bash
install.bat   # Windows
./install.sh  # macOS/Linux
```

#### 사용 (새 세션 시작 후)

```bash
/memory-distill --scan          # 후보 미리보기 (raw 988건 → 클러스터)
/memory-distill --rebuild       # 통째 재구성 (기존 22개 정제 + 신규 통합)
```

## [4.3.4] - 2026-05-07

### Removed — nano-banana 스킬 + 레거시 모델 표 행

원칙: "스킬 안의 모델 참조는 최신이거나 없애야 한다." 더 이상 쓰지 않는 nano-banana 스킬을 제거하고, Codex/Gemini 모델 표에서 레거시 행을 정리했습니다.

#### Removed — nano-banana 스킬

- `skills/nano-banana/` 폴더 전체 삭제
- `docs/smart-setup-registry.json`에서 `nano-banana` 항목 제거
- `skills/video-maker/SKILL.md`의 "연관 리소스" 표에서 `nano-banana` 행 제거

#### Removed — 모델 표 레거시 행

| 파일 | 제거된 행 |
|------|----------|
| `skills/codex/SKILL.md` | `gpt-5.2 (Legacy general-purpose)` |
| `skills/gemini/SKILL.md` | Available models 리스트의 `gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-2.5-flash-lite` (3개) + Quick reference의 `Cost-optimized background` 행 + Model Selection Guide 표의 legacy 3행 + Tips 섹션의 cost-optimized 권고 |
| `docs/resources/codex-cli.md` | `gpt-5.2 (레거시 범용)` |
| `docs/resources/gemini-cli.md` | `gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-2.5-flash-lite` (3개) |

#### Changed — zephermine 비추천 default 안내문 정리

`team-review-protocol.md:151`의 비추천 default 예시에서 `gemini-2.5-flash-lite` 제거 (이제 cleanup-low가 `gemini-3.1-flash-lite-preview`로 통일됨).

#### 보존된 이력 항목 (의도적)

- `CHANGELOG.md` 본문의 옛 모델 ID 인용 — 변경 이력 자체
- `docs/skill-agent-dedup-audit-2026-04-26.md` — 시점 박힌 감사 보고서
- `skills/mnemo/evals/results-opus-baseline.md` — 2025-11-27 평가 baseline
- 각 agents/*.md의 `model: sonnet/opus/haiku` — Claude alias라 항상 최신 매핑

#### 적용

```bash
install.bat   # Windows
./install.sh  # macOS/Linux
```

## [4.3.3] - 2026-05-07

### Changed — chronos-worker default 모델 + project-gotchas mini 일관성

v4.3.2 점검 후 발견된 잔여 옛 모델 ID 6곳 정리.

#### Changed — chronos-worker `model:` 키 제거

`agents/chronos-worker.md`, `skills/auto-continue-loop/agents/chronos-worker.md` 두 파일 frontmatter에서 `model: gemini-2.5-pro` 라인을 제거. 이제 사용자 `~/.gemini/settings.json` default를 존중. zephermine과 동일한 철학(사용자 default 존중 + 모델 ID 유지보수 부담 소멸).

#### Changed — project-gotchas Gemini cleanup-low 갱신

cleanup-low 티어 매핑에서 Codex만 갱신했던 v4.3.2의 비대칭 해소:

- `gemini-2.5-flash-lite` → `gemini-3.1-flash-lite-preview` (4곳)
- 대상: `skills/project-gotchas/{SKILL.md, config.json, agents/gotcha-analyzer.md}`

#### 적용

```bash
install.bat   # Windows
./install.sh  # macOS/Linux
```

## [4.3.2] - 2026-05-07

### Changed — zephermine 도메인 전문가 입력 보강

도메인 전문가 호출 시 일부 입력 파일이 누락되던 문제를 해결하고, 사용자 CLI default 모델을 존중하도록 변경했습니다.

#### Fixed — 누락 입력 파일 보강 (`team-review-protocol.md`)

도메인 프로세스/기술 전문가가 받던 입력에서 빠지던 두 파일을 모든 모드(Claude-only / Codex / Gemini)에 통일 전달:

- **`research.md`** (Step 5 초기 리서치) — Claude-only는 받았지만 External AI(Codex/Gemini)는 누락. 이제 sandwich/`@file`로 조건부 첨부
- **`domain-dictionary.md`** (도메인 사전 v1) — 모든 모드에서 명시적으로 누락. "Step 10 메인 컨텍스트 위임"에 의존하던 비명시적 규칙을 코드 레벨로 박아넣음

조건부 처리: Step 5/Step 8을 건너뛴 mini 플로우에서도 에러 없이 동작 (`[ -f file ] && cat ... || echo "(파일 없음)"`).

**효과**: 모드 간 분석 품질 격차 해소 + 사전 일관성 확보 → Step 11(`domain-confirmation-guide.md`) CONFLICT 판정 감소.

#### Changed — External AI 호출 시 `-m` 플래그 제거

`team-review-protocol.md`, `external-review.md`의 외부 AI 자동 호출에서 `-m` 모델 지정을 제거. 이제 사용자의 CLI default를 존중:

- Codex → `~/.codex/config.toml`의 `model` 키 (없으면 CLI default `gpt-5.5`)
- Gemini → `~/.gemini/settings.json`의 default

**효과**: 모델 ID가 바뀔 때마다 우리가 따라잡을 필요 없음. 사용자가 비용/품질 선택 가능.

**경고문 추가**: 실행 모드 결정 표 직후 reasoning 모델 default 안내 (mini/lite로 default 잡혀있으면 분석 품질 저하 가능).

#### Fixed — 모델 ID 일괄 갱신 (공식 문서 기준)

OpenAI Codex Models 및 Gemini API Models 공식 문서 확인 후 박혀있던 옛 ID를 정정:

| 영역 | 기존 | 변경 |
|------|------|------|
| 플래그십 (Codex) | `gpt-5.2` | `gpt-5.5` |
| 플래그십 (Gemini) | `gemini-3-pro-preview` | `gemini-3.1-pro-preview` |
| Mini (sub-agent용) | `gpt-5.2-mini` | `gpt-5.4-mini` |
| Codex 모델 표 | 5.2-max/5.2/5.2-mini/5.1-thinking | 5.5/5.4/5.4-mini/5.3-codex/5.3-codex-spark |
| Gemini 모델 표 | 3-pro-preview/3-flash | 3.1-pro-preview/3-flash-preview/3.1-flash-lite-preview |

대상 파일: `skills/codex/SKILL.md`, `skills/gemini/SKILL.md`, `skills/project-gotchas/{SKILL.md,config.json,agents/gotcha-analyzer.md}`, `docs/resources/{codex-cli.md,gemini-cli.md,claude-flow.md}`.

> 모델 표에는 "정확한 컨텍스트/가격은 공식 모델 카드 확인" 안내 박힘 — preview 단계 변동 대비.

#### 적용

```bash
# 글로벌 동기화 (~/.claude, ~/.codex, ~/.gemini)
install.bat   # Windows
./install.sh  # macOS/Linux
```

## [4.3.1] - 2026-05-06

### Fixed — Zeus 자동 연속 실행

- `zeus` 스킬에 CLI별 자동 재개 계약을 추가해 제품 파이프라인 요청 시 `zephermine → 구현 → argos → docker-deploy → minos → report`가 중간 보고에서 멈추지 않도록 보강
- Claude/Codex/Gemini 상태 파일을 각각 `.claude/`, `.codex/`, `.chronos/loop-state.md`로 분리하고, Codex notify 재개 시 git root 기준으로 상태 파일을 찾도록 수정
- Codex notify 체인에서 PowerShell pipeline stdin 누락 가능성을 피하기 위해 Chronos payload를 임시 파일로 전달
- Codex sync가 이미 동일한 hook/agent 파일을 덮어쓰다 Windows 파일 잠금(`EBUSY`)에 걸리는 문제를 방지

## [4.3.0] - 2026-05-05

### 🧠 므네모 메모리 정합성 점검

mnemo 시스템 5개 영역(대화 / 메모리 / 핸드오프 / gotchas / learning)과 3 CLI parity를 종합 점검하고, 발견된 이슈를 일괄 정리한 릴리즈입니다.

#### Changed — 핸드오프 경로 (마이그레이션)

- 핸드오프 저장 위치를 `.claude/handoffs/` → **`docs/handoffs/`**로 이전
  - **이유**: `.claude/`는 `.gitignore` 대상이라 핸드오프가 공유 안 됨 + Codex/Gemini 사용자에게 `.claude` 위화감
  - 4 핸드오프 스크립트(`create_handoff.py`, `list_handoffs.py`, `validate_handoff.py`, `check_staleness.py`) + 1 테스트 환경 스크립트 동시 갱신
  - 기존 핸드오프 3 파일 자동 이전, 외부 가이드(`docs/resources/softaworks-agent-toolkit.md`) 경로 동기화

#### Added — 핸드오프 시 자동 추출 + 저장

- 핸드오프 절차에 **gotcha/learned 자동 추출 + 저장 단계** 박힘 (3 mnemo 템플릿 동일 — Claude/Codex/Gemini)
  - 이번 세션 jsonl 신규 라인을 LLM이 분석 → 정제 .md 자동 저장 (사용자 검토 없음)
  - secret 자동 마스킹 (`validate_handoff.py`의 SECRET_PATTERNS 재사용)
  - 글로벌(CLI/OS 공통) vs 프로젝트(특정 API) 자동 분류, 애매하면 보수적으로 프로젝트로
  - 백로그(누적된 raw observation)는 손대지 않음 — 다음 세션 분량부터 적용

#### Added — memory 항목 형식 가이드 (오용 방지)

H1 사례(2026-04-21)에서 LLM이 사용자 prompt를 `source:` 필드에 통째로 박은 패턴 발견. 재발 방지를 위해 3 mnemo 템플릿에 명시적 금지 추가:

- `source:` 필드는 정확히 `claude` / `codex` / `gemini` **한 단어**만 (사용자 prompt/분석 텍스트/코드 블록 금지)
- 항목명에 "항목" / "메모" / "기록" 같은 일반 단어 금지 — 검색 가능한 키워드 조합 사용
- `tags:` 필드는 **최소 3개 키워드** (영/한 혼용 OK) — 검색 매칭 정확도 보장
- 항목 본문은 **3줄 이내** 권장 — 길어지면 별도 파일/대화 링크로 참조

#### Fixed — memory 위생

- `memory/*.md` 4 파일에서 누락된 `source:` 필드 일괄 백필 (48 항목)
- `memory/claude-global-config.md`의 잘못된 글로벌 `~/.claude/handoffs/` 트리 정정 (실재하지 않는 경로)
- MEMORY.md 정리: 거대한 source 폐기물 제거 + 카테고리별 line count 표기 (118줄/6.1KB → 54줄/2.5KB)

#### 적용

```bash
# 글로벌 mnemo 규칙 갱신
install.bat   # Windows
./install.sh  # macOS/Linux
```

설치 후 `~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`, `~/.gemini/AGENTS.md`의 마커 영역(`<!-- MNEMO:START -->` ~ `<!-- MNEMO:END -->`)이 새 가이드로 자동 갱신됩니다.

## [4.2.0] - 2026-05-04

### 🆕 Markdown → 출판품질 PDF (한국 기본값)

`pdf` 스킬에 Markdown → 출판품질 PDF 변환 모드를 추가했습니다. A4 + 25mm 마진 + Pretendard 본문 폰트의 한국 출판 기본값을 따르며, Clio 스킬의 Phase 3-4에서 자동으로 호출되어 PRD/TECHNICAL/USER-MANUAL.md 산출물을 PDF로 함께 출력합니다.

#### Added — pdf 스킬

- `skills/pdf/scripts/markdown_to_pdf.py` — playwright + Chromium 기반 변환기
  - 서브커맨드: `generate` / `preview` / `setup`
  - **한국 기본값**: A4(210×297mm), 25mm 마진, Pretendard, "YYYY년 M월 D일"
  - **자동 다운로드**: Pretendard Regular/Bold + JetBrains Mono (SIL OFL 1.1)
  - **80% 케이스 무플래그**: `python markdown_to_pdf.py generate spec.md`
  - **표지/TOC**: `--cover --toc --title --author --org`
  - **워터마크**: `--watermark "초안"` 등 한글/영문 모두 지원 (대각선, 페이지 정중앙)
  - **CONFIDENTIAL 푸터**: `--confidential` 옵션
  - **preview 모드**: HTML 렌더 후 브라우저 자동 오픈 (PDF 라운드트립 회피)
  - **외부 이미지 fetch 차단 기본 ON** — 트래커 픽셀 방어
  - **Output Contract**: stdout=경로 한 줄, stderr=진행, exit code 0/1/2/3/4

- `skills/pdf/templates/default.css` — A4 print CSS (Paged Media)
- `skills/pdf/templates/cover.html` — 표지 템플릿
- `skills/pdf/templates/watermark.css` — 대각선 워터마크 (mm 절대 좌표)

#### Changed — pdf/SKILL.md

- "Markdown → 출판품질 PDF" 섹션 추가 (한국 기본값/사용법/페이지 구성 옵션/Output Contract/의존성 설치)

#### Changed — Clio (마무리투수)

- Phase 3-4 신규: PDF 출력 단계
  - AskUserQuestion 3단계 (PDF 여부 / 페이지 구성 모드 / 워터마크)
  - 3종 산출물(PRD/TECHNICAL/USER-MANUAL)을 자동으로 PDF로도 출력
  - 의존성 누락 시 자동 점검 + PDF만 건너뛰고 다음 Phase 진행 (블로커 아님)
- 옵션 추가: `--no-pdf`, `--pdf=user-manual`
- 산출물 디렉토리 트리/연관 스킬 테이블에 PDF 산출물 표기

#### 백엔드 결정

playwright + Chromium 채택 (gstack make-pdf의 Paged.js와 동등). `/minos` 스킬이 이미 사용 중이므로 의존성 중복 없음. weasyprint는 Windows GTK 런타임 의존성 문제로 제외.

#### 의존성

```
pip install playwright markdown pygments
playwright install chromium
```

또는 한 방에:
```
python skills/pdf/scripts/markdown_to_pdf.py setup
```

## [4.1.0] - 2026-04-28

### 🆕 Domain Dictionary — Ubiquitous Language

DDD(Domain-Driven Design)의 **Ubiquitous Language** 개념을 한국 SI 영-한 혼용 환경에 맞춘 새 스킬과 풀파이프라인 통합. 코드/스펙/대화의 도메인 용어를 추출하여 동의어/이의어/과부하/영-한 불일치를 탐지하고, 마스터(`docs/domain-dictionary.md`) + 델타(`<planning_dir>/domain-dictionary-delta.md`) + 글로벌(`~/.claude/memory/domain-dictionaries/`) 3계층으로 관리합니다.

#### Added

- **domain-dictionary** (신규 스킬) — 글로벌-프로젝트 패턴, 마스터-델타 구조, 글로벌 동기화 (참고형 + 명시 채택, 자동 상속 ❌)
  - `references/extraction-guide.md` — 용어 추출 알고리즘, 동의어/이의어/과부하/영-한 불일치/약어/외래어 탐지
  - `references/global-sync.md` — 글로벌 폴더 자동 생성, 도메인 추정, 명시적 글로벌 반영 절차
  - `references/global-readme-template.md` — 첫 실행 시 글로벌 폴더에 복사되는 README 시드

- **explain** — `--zoom-out` 모드 추가 (mattpocock/skills의 zoom-out 흡수): 호출자/형제 모듈/상위 맵 출력
  - `references/zoom-out.md` — 줌아웃 모드 워크플로우

#### Changed — 풀파이프라인 통합 (12개 스킬)

- **zephermine** — 26단계를 6 Phase로 그룹화 + Step 8/10/11 끝부산물로 사전 v1→v2→v3 진화 + Resume 보정 규칙 (별도 단계 추가 X)
- **zephermine team-review-protocol** — 6명 전문가에 사전 컨텍스트 자동 주입 + `## Dictionary Updates` 출력 의무화
- **zephermine domain-confirmation-guide** — Step 11에서 multiSelect 3개(도메인 제안 + 사전 변경 + 글로벌 반영) 통합
- **code-reviewer** — `maintainability` specialist에 "도메인사전 위반" + "모듈 깊이(인터페이스 가성비)" 카테고리 추가 (mattpocock improve-codebase-architecture 흡수)
- **argos** — Phase 8 신규 (도메인사전 감리 4-step: 영문 식별자/금지 표현/UI 한글/미등재 신규). 8 Phase → 9 Phase
- **agent-team(포세이돈)** — `teammate-context-template.md`에 사전 자동 주입 + 강제 사용 지침 (모든 worker 공통)
- **agent-team-codex** — Codex spawn 명령에 사전 준수 지침 인라인 + 6번 공통 도메인사전 컨텍스트 템플릿
- **workpm(다이달로스)** — Phase 1 끝 사전 자동 생성/로드 + Phase 4 teammate 전달 + Phase 5 사전 준수 검증
- **minos(미노스)** — Step 1 끝 사전 컨텍스트 로드 + Step 2 코드 생성 시 `describe`/`it`이 사전 따름
- **clio(클리오)** — Phase 3 시작 사전 로드 + 3종 문서(PRD/TECHNICAL/USER-MANUAL) 일관성 + 용어 색인 자동 부록
- **biz-strategy(헤르메스)** — 산출물 끝 "## 핵심 도메인 용어 시드" 부록 (zephermine 사전 v1 시드 가교)
- **ceo(아테나)** — Phase 6 신규 "도메인 명확성 점검" (Go/No-Go 보조 지표)
- **hestia(헤스티아)** — 2-6 신규 "사전 미등재 도메인 식별자" 보고 (사전 갱신 트리거, 삭제 X)

#### Docs

- README.md / README-ko.md / AGENTS.md / QUICK-REFERENCE.md / docs/smart-setup-registry.json — 95개 → 96개 스킬 갱신
- AGENTS.md Documentation 카테고리에 `domain-dictionary` 등록
- explain 카테고리 설명에 "줌아웃 모드" 명시

#### Decisions (보류)

- **caveman 모드** — 핸드오프와 결이 다름 + 한국어 경어체 정책과 충돌 → 별도 도입 안 함
- **design-an-interface** (mattpocock) — zephermine Step 16-20에 이미 인터페이스 설계 단계가 있음 + architect agent로 보강 → 별도 도입 안 함
- **improve-codebase-architecture** — code-reviewer maintainability "모듈 깊이" 카테고리로 흡수

---

## [4.0.2] - 2026-04-27

### Changed
- **skills**: shortened routing-focused `description` metadata for 17 high-safety skills without changing workflow bodies.
- **codex**: synced shortened descriptions to installed Codex skill copies to reduce startup skills prompt pressure.
- **install**: copy-mode sync now skips nested `node_modules` directories when refreshing existing installs, avoiding Windows file-lock failures from running Orchestrator MCP native modules.
- **install**: defined Codex/Gemini install directories before Orchestrator MCP checks so `install.bat` validates the correct targets.
- **docs**: updated README/README-ko/AGENTS counts and hook tables to match the current 95 skills, 42 agents, and 9 hooks.

---

## [4.0.1] - 2026-04-20

### Bug Fixes
- **chronos**: `continue-loop.ps1` Line 215 — `Get-FrontmatterValue $stateContent` → `Get-FmValue $frontmatter` (Codex 자동 재개 매 턴 실패 원인)
- **install**: `install-hooks-config.js`에서 삭제된 훅 3개(validate-code, validate-docs, format-code) 설치 시도 제거
- **cross-cli**: codex-mnemo/gemini-mnemo agents-md-rules에서 삭제된 스킬(workpm-mcp, pmworker) 참조 수정
- **docs**: AGENTS.md Task Lookup + Workflow 체이닝 stale 참조 전부 교체, 500줄 제한 → 구조 원칙
- **hooks**: settings.example*.json, SETUP.md에서 삭제된 훅 설정 제거
- **.agents/hooks**: check-new-file "Reducing Entropy" → "New File Check" 동기화
- **.agents/.codex-sync-manifest.json**: 삭제된 훅 4개 참조 제거

### Other Changes
- **hooks**: ddingdong-noti(데스크톱 알림) 비활성화 → archive

---

## [4.0.0] - 2026-04-20

### 🧹 The Great Cleanup — 정리의 시대

**v4.0.0은 대규모 품질 감사 + 정리 + 강화입니다.** addyosmani/agent-skills 벤치마크 후 중복 제거, 약한 스킬 강화, 새 올림포스 신 추가, 훅 현대화.

#### ⚠️ BREAKING CHANGES

- **에이전트 7개 삭제** (archive/로 이동, 복원 가능):
  - `humanizer-guidelines` → `writing-guidelines`에 흡수
  - `react-useeffect-guidelines` → `react-best-practices`에 흡수
  - `web-preview-development` → `web-preview-guide`에 이미 포함
  - `code-review-checklist` → `code-reviewer` 스킬이 커버
  - `general-purpose` — 가치 없음 (삭제)
  - `fullstack-development-workflow` → `fullstack-coding-standards`에 흡수
  - `reducing-entropy` → `deprecation-and-migration` + `hestia`에 흡수

- **스킬 7개 삭제** (archive/로 이동):
  - `stitch-design-md`, `stitch-enhance-prompt`, `stitch-loop`, `stitch-react` → **`stitch`** 1개로 통합 (4 모드)
  - `workpm-mcp` → `orchestrator` 트리거 흡수
  - `pmworker` → `workpm` 트리거 흡수
  - `multi-ai-orchestration` → `orchestrator`에 흡수
  - `qa-test-planner` → `minos`에 흡수 (시나리오 현장 생성)
  - `reducing-entropy` → `deprecation-and-migration` + `hestia`에 분리 흡수

- **훅 3개 삭제** (archive/로 이동):
  - `validate-code` — Claude Code 내장 보안 검사가 대체
  - `validate-docs` — `humanizer` + `writing-guidelines`가 대체
  - `debug-stop-hook` — 디버깅 전용, 개발 완료
  - `format-code` — Claude Code가 포매팅 대체 + stdin 파싱 불일치

- **500줄 파일 크기 제한 폐지** — LLM 시대에 줄 수 제한 불필요. 구조 원칙(단일 책임, 순환 의존 금지)으로 전환

#### 🏛️ New Olympians

| 신 | 스킬 | 역할 |
|---|---|---|
| Hestia (헤스티아) | `/hestia` | 화로의 여신 — Dead Code 탐지 + 코드 위생 관리 |
| — | `/adr` | ADR(Architecture Decision Records) 작성 + 인덱스 관리 |
| — | `/launch` | 프리런치 체크리스트 + 단계적 롤아웃 + 롤백 플레이북 |
| — | `/deprecate` | 코드 부채 정리 + 마이그레이션 가이드 |

#### 🔧 Skill Enhancements

- **clio v2.1** — 마무리투수(Closer) 복원:
  - Phase 1 신설: GO/NO-GO 판정 (테스트/린트/타입/커버리지/누락 탐지)
  - Phase 3.5 신설: 문서 사이트 생성 (VitePress/Docusaurus/MkDocs, Hot Reload)
  - NO-GO 시 문서 생성 중단
- **agent-team + workpm** — Phase별 Opus/Sonnet 모델 배분:
  - 판단 작업 (아키텍처, 도메인 조사) → Opus
  - 코딩 작업 (구현, 테스트) → Sonnet
  - Phase 4 테스트 단계 + 에러 복구 전략 5종 추가
- **chronos** — loop-state.md 접근 금지 명시, 책임 분리 (AI vs 훅 vs 사용자)
- **minos** — qa-test-planner 흡수, 시나리오 없을 때 4단계 현장 생성 프로세스
- **seo-audit** — Lighthouse CLI 자동 실행 + 점수 기반 우선순위
- **test-driven-development** — 테스트 프레임워크 자동 감지 (Vitest/Jest/pytest/JUnit/xUnit/Go)
- **excel2md** — 구조 분석, 데이터 타입 감지, 병합 셀/멀티 헤더 처리
- **web-to-markdown** — 배치 변환, 로그인 페이지, 선택적 추출
- **stitch** — 4종 통합 (design/prompt/loop/react 모드)

#### 📊 Numbers

| 항목 | v3.1.0 | v4.0.0 | 변화 |
|------|--------|--------|------|
| Skills | 98 | 95 | -3 |
| Agents | 49 | 42 | -7 |
| Hooks | 13 | 10 | -3 |
| Archive | 0 | 17 | 복원 가능 |

---

## [3.1.0] - 2026-04-16

### Features
- **skills**: add skill-evolve + gotcha analyzer에 스킬 개선 제안 연결 (03b2085)
- add update-check system + VERSION file for upgrade notifications (8b62d09)

### Bug Fixes
- **mnemo**: JSONL 직접 읽기 금지 가드 추가 — 3-CLI parity (af4c9eb)
- **chronos**: AI가 loop-state.md를 직접 rm하지 않도록 개선 (e53b7bf)

### Other Changes
- **gitignore**: docs/launch/ 추적 해제 — 마케팅 초안은 local only (27b0f8e)

## [3.0.0] - 2026-04-08

### 🏛️ Skill Olympus — The Pantheon Awakens

**v3.0.0은 이번 프로젝트의 가장 큰 변경입니다.** 데이터 유실 방지 종합 개편, 그리스 신화 네이밍 통일, repo rename, 3-CLI parity 강화. BREAKING change 포함.

#### ⚠️ BREAKING CHANGES

- **Repo rename**: `claude-code-agent-customizations` → **`skill-olympus`**
  - GitHub 자동 redirect 활성 — 옛 URL은 한동안 유효
  - Local clone은 `git remote set-url origin https://github.com/Dannykkh/skill-olympus.git` 권장
- **Skill rename** (legacy alias 모두 유지):
  - `qpassenger` → **`minos`** (저승의 심판자, fix-until-pass)
  - `final-inspection` (closer) → **`clio`** (역사의 뮤즈, 마지막 기록자)
  - `agent-team` 별칭 `대니즈팀` → **`포세이돈`** (바다의 신, 파도/wave 비유)
- **호출명 변경**: `/qpassenger`, `/closer` → `/minos`, `/clio` (옛 명령은 alias로 유지)

#### 🔱 The Pantheon — 12명의 그리스 신으로 통일

| 신 | 스킬 | 역할 |
|---|---|---|
| Zeus | `/zeus` | Sovereign — 한 줄로 전체 파이프라인 |
| Zephermine | `/zephermine` | Architect — 26단계 인터뷰 |
| Poseidon | `/agent-team` `/poseidon` | Sea Lord — 병렬 시공 |
| Daedalus | `/workpm` `/daedalus` | Hands-On Builder — 직접 구현 |
| Argos | `/argos` | All-Seeing — 100개의 눈 |
| Minos | `/minos` | Judge — 저승의 심판자 |
| Clio | `/clio` | Chronicler — 역사의 뮤즈 |
| Chronos | `/chronos` | Tireless — 시간을 지치지 않는 자 |
| Hermes | `/hermes` | Wayfarer — 상업의 신 |
| Athena | `/athena` | Strategist — 전략의 여신 |
| Aphrodite | `/aphrodite` | Beauty — 미의 여신 |
| Mnemo | `mnemo` | Keeper of Memory — 모든 뮤즈의 어머니 |

#### 🧠 Mnemo — JSONL 기반 데이터 유실 방지 종합 개편

**문제**: Stop 훅이 한 번이라도 실패하면 turn이 영구 손실. 실측 결과 **27일치 대화 중 약 67% (Claude), 88% (Codex)가 누락 상태**였음.

**해결**:
- **reconcile 시스템 신규** — JSONL transcript를 source of truth로 선언하고, save-response/save-turn이 놓친 turn을 자동 backfill
  - `skills/mnemo/scripts/reconcile_conversations.py` (Claude)
  - `skills/codex-mnemo/scripts/reconcile_codex_conversations.py` (Codex, sha1 dedup)
  - `hooks/reconcile-conversations.ps1`/`.sh` (SessionStart wrapper, Claude+Codex 동시 실행)
- **사이드카 인덱스** `conversations/.mnemo-index.json` — uuid/sha1 기반 멱등 dedup, save-response와 reconcile이 동일 인덱스 공유
- **Days lookback 7일** — 자정 넘긴 세션 + 어제 hook 실패 자동 복구
- **Silent failure 제거** — 모든 mnemo hook이 `.claude/mnemo-errors.log`에 통합 기록 + SessionStart 24시간 에러 배너
- **Truncation 제거** — 4000자 제한 삭제 (실측 6233자 turn 정상 저장)
- **JSONL 청크 경계 버그 수정** — 5MB 청크 역방향 → ReadLines 전체 스캔 (PS), tail -n 500 → grep 전체 (sh)

#### 📁 conversations 폴더 잘못된 위치 버그 수정 (Critical)

**증상**: Visual Studio가 bin/Debug에서 실행되어 그 cwd에서 hook이 호출되면 conversations가 거기에 잘못 생성. 사용자 보고: "윈도우 프로그램 짤 때 갑자기 debug 폴더에 conversations가 생기더라". 실측 한 프로젝트에 흩어진 conversations 폴더 7개 발견.

**해결**: 8개 hook에 cwd 정규화 헬퍼 추가 (`Get-ClaudeProjectRoot` / `get_claude_project_root`):
1. JSONL transcript의 cwd 필드 → 그 cwd에서 git -C rev-parse
2. transcript_path 부모 디렉토리 디코딩 (D--git-foo → D:\git\foo)
3. 기존 PWD + git rev-parse (최종 fallback)

적용: save-response/save-conversation/save-tool-use/reconcile-conversations + Codex/Gemini save-turn

#### 🌐 3-CLI Parity 강화

- **Hook parity audit** — Claude/Codex/Gemini의 hook event 매핑 매트릭스 작성
- **Rules parity** — 6개 핵심 규칙(`#tags`, `<private>`, 과거 검색, MEMORY.md, 핸드오프, alias)이 3-CLI 모두 100% parity
- **Codex 구조적 한계 명시** — notify 1개 event라 PreToolUse 차단형 hook 불가능 → 사용자에게 솔직히 안내
- **Gemini 구조적 한계 명시** — 자체 transcript 부재 (reconcile 불가), `/poseidon`은 multi-agent 부재로 `workpm` (다이달로스) fallback
- **CLI 전용 alias 추가** — `/minos`, `/clio`, `/poseidon` + legacy alias가 codex-mnemo + gemini-mnemo agents-md-rules.md에 동기화

#### 🪄 Hidden bug 수정 (audit 중 발견)

- **PowerShell BOM** — `[System.Text.Encoding]::UTF8`은 BOM 포함 인코더. `New-Object System.Text.UTF8Encoding $false`로 8개 PS 스크립트 18곳 교체
- **PS 5.1 Join-Path 3-인수 미지원** — gemini-mnemo, codex-mnemo, save-tool-use 3곳 중첩 호출로 수정
- **subprocess 인코딩 cp949 디코드 실패** — handoff 스크립트 4개에 `encoding="utf-8", errors="replace"` 명시 (한글 git 출력 처리)
- **Windows App Store python3 stub exit 49** — wrapper에서 `python` 우선 시도 + `--version` 검증
- **Codex/Gemini의 cwd 정규화 부재** — Visual Studio 같은 환경에서 Claude와 동일한 버그 발생 → 동일 패턴으로 수정

#### 📜 README 호메로스 서사시 톤

- **The Pantheon of Olympus** 섹션 신설 — "포도주처럼 검푸른 바다 너머, 구름이 갈라지는 곳에 올림푸스 산이 솟아 있다"
- 12명의 신마다 epithet + 묘사 + 명대사 (Robert Fagles / 천병희 번역체 풍)
- "구름을 모으시는 자 제우스", "땅을 흔드시는 자 포세이돈", "회색 눈의 아테나" 등 호메로스 별호
- 영문 + 한글 양쪽 동일 톤

#### 🚀 GitHub Launch 준비

- **GitHub topics 16개** — `claude-code`, `codex-cli`, `gemini-cli`, `agent-skills`, `greek-mythology`, `llm-agents`, `agent-orchestration`, `mcp`, `prompt-engineering`, `ai-tools` 등
- **README hero 재구성** — "Twelve Greek gods. One command. A working SaaS."
- **Reddit launch playbook** — `docs/launch/reddit-post.md` (제목 후보 + 본문 초안 + 댓글 답변 playbook)
- **`.claude-plugin/` 메타데이터 갱신** — name/description/keywords 모두 v2.0.0 → 새 정보로

#### 🧹 Gitignore 정리

- `*.log`, `tmp-*`, `*-debug.log` 패턴 추가
- `tmp-claude-debug.log` 추적 해제

---

## [2.1.0] - 2026-04-06

### Pipeline Integrity Audit + gstack-Inspired Improvements

**Zeus 파이프라인 정합성 (6건)**
- **zeus** — auto-interview-generator를 CPS Gate 1/2/3 구조로 재작성 (A~G → Phase C/P/S)
- **zeus** — phase-transitions.md를 5-Phase → 7-Phase로 전면 재작성 (verification + docker 추가)
- **zeus** — commands/zeus.md를 7-Phase로 동기화
- **zeus** — docker-setup.md Phase 번호 수정 ("Phase 3" → "Phase 5")
- **zeus** — Taste Decision 분류 추가 (mechanical/taste → Phase 6 리포트에 표시)
- **zephermine** — docs/athena/ + docs/hermes/ 사전 파이프라인 산출물 참조 추가

**gstack 참고 비즈니스 스킬 개선 (4건)**
- **hermes** — 영역 0 수요 검증 추가 (4개 강제 질문 + 수요 판정 등급, YC office-hours 참고)
- **hermes** — 3-Layer 리서치 패턴 (정석/트렌드/1원칙 + 유레카)
- **athena** — Anti-sycophancy 규칙 + CEO 인지 모델 7개 (Bezos/Munger/Grove/Jobs/Horowitz/Altman)
- **zeus** — Taste Decision (mechanical/taste 분류)

**gstack 참고 디자인 스킬 개선 (6건)**
- **frontend-design** — AI Slop 블랙리스트 공유 reference 생성 (10항목 + Hard Rejection 7개 + 폰트 블랙/대안)
- **ui-ux-auditor** — 8영역 → 9영역 (AI Slop 탐지) + 0-10 채점 + A~F 등급
- **design-plan** — Phase 4에 9영역 채점 + AI Slop 반영
- **zephermine** — design-system-guide CPS Phase S-1 참조 + AI Slop 방지 + /aphrodite 안내
- **zephermine** — Step 24/26에 /aphrodite 다음 단계 추가

**Argos 감리 확장 (Phase 6~7)**
- **argos** — Phase 6: 디자인 준수 검증 (디자인 토큰 + AI Slop + 9영역 채점)
- **argos** — Phase 7: 보안 검증 (시크릿 고고학 + 의존성 + OWASP + STRIDE)
- **argos** — commands/argos.md 신규 생성

**Daedalus 점검 (9건)**
- **workpm** — 4단계 → 5단계 헤더, Phase 자기참조 5건, Phase 기준선 수정
- **workpm** — argos/aphrodite 다음 단계 추가, allowed-tools 3개 추가, description 업데이트
- **workpm-mcp** — Phase 차이 문서화, 기준선 코멘트, argos/aphrodite 추가
- **orchestrator** — SKILL.md 워크플로우 5단계/4단계 업데이트
- **pmworker** — orchestrator_heartbeat allowed-tools 추가
- **state-manager.ts** — lockFile TOCTOU 레이스 컨디션 트랜잭션 수정

**Danny's Team 점검 (8건)**
- **agent-team** — 재시도 횟수 2회로 통일, Step 라벨 수정, 인트로 Activity Log 추가
- **agent-team** — argos/aphrodite 다음 단계, Pre-Step 좀비 팀 정리, Wave 간 컨텍스트 체크
- **agent-team-codex** — Step 0 PM 게이트 + Step 6 코드 리뷰 게이트 + 보조문서 매핑 추가
- **hooks** — save-tool-use skip 목록에 TeamCreate/TeamDelete/SendMessage 추가

**Chronos 점검 (7건)**
- **chronos** — setup-loop help "무제한" → "50, 0=무제한"
- **chronos** — chronos-worker 완료 신호 + gotchas/learned 참조 추가
- **chronos** — loop-stop 오탐 방지 (마지막 500자만 검사)
- **chronos** — Codex continue-loop 2시간 stale guard 추가
- **chronos** — setup-loop 기존 루프 감지 (동시 루프 방어)
- **chronos** — agents/chronos-worker.md 글로벌 복사

**보안 에이전트 보강**
- **security-reviewer** — 인프라 우선 6 Phase (시크릿→의존성→CI/CD→OWASP→STRIDE→LLM)
- **security-reviewer** — 6개 실행 모드 + 신뢰도 게이트 + False-Positive 17개 제외 목록

**인프라 개선**
- **install-hooks-config.js** — format-code 훅 등록 + shouldIncludeHook 번들 필터링 복원

### New Skills
- **health-data** — Health Connect/HealthKit 건강 데이터 통합 가이드 (심박수, 수면, 걸음, 동기화)

### Improvements
- **social-login** — frontmatter에 triggers + auto_apply 추가

---

## [2.0.0] - 2026-03-30

### Harness Engineering — CPS Framework
- **zephermine** — Interview restructured from A-G categories to **CPS 3-Phase + 3-Gate** (Context → Problem → Solution with mandatory user agreement checkpoints) (f5b08eb)
- **zephermine** — spec.md now includes **Context Map** (ecosystem map, stakeholders) and **Problem Statement** (core problems with priority) as traceable anchors (f5b08eb)
- **zephermine** — Section index gains **Ecosystem Coverage Check**: every system in Context Map must be covered by a section or explicitly excluded (f5b08eb)
- **argos** — New **Phase 0: CPS Traceability** — validates Problem→Solution, Ecosystem→Section, Problem→Section mapping before code inspection (f5b08eb)
- **pipeline** — Clear role separation: `/hermes` (business CPS) stays outside `/zeus`, `/zephermine` (implementation CPS) stays inside (f5b08eb)
- **docs** — Harness Engineering Report: full pipeline flow, 3-axis model, CPS framework documentation (f5b08eb)

### Bug Fixes
- **install** — Disable Gemini MCP install routine (gemini CLI MCP support unstable) (998637f)

---

## [1.9.0] - 2026-03-24

### Features
- **ceo (Athena)** — CEO coaching skill: Go/No-Go gate, strategic challenge, scope decisions (Expand/Reduce/Pivot/Kill), kill test. Hermes synergy for data-driven challenge (d0a6541)
- **pipeline** — New pipeline phase: `/hermes` → `/athena` → `/zephermine` (d0a6541)

### Docs
- **README** — Full rewrite: star-optimized structure, Meet the Team section with Greek myth naming (e14a1d8, f859c14)
- **README-ko** — Korean README renewal: same structure as English version (d5f7ef7)
- **zephermine** — 24-step → 26-step correction (d1fa029)

---

## [1.8.0] - 2026-03-23

### Features
- **project-gotchas** — Auto gotcha + learned pattern management with Haiku analyzer (656167c)
- **cross-cli** — Codex/Gemini save-turn hooks integrated with gotchas/learned observation (dbca431)
- **codemap** — CodeMap index files + AGENTS.md section link (ab5ba39)
- **GEMINI.md** — Gemini CLI project instructions (85b30a8)

### Bug Fixes
- **hooks** — save-tool-use.ps1 PowerShell syntax error + JSON parsing error guard (e47a62a, 017715a)
- **installer** — better-sqlite3 prerequisite check + PROJECT_ROOT removal (939d85d)
- **skills** — qa-test-planner YAML frontmatter folded block scalar fix (0055ce1)

---

## [1.7.0] - 2026-03-21

### Features
- **orchestrator** — state.json → SQLite WAL migration (2db3d2c)
- **minos** — Playwright MCP browser exploration QA Step 5 (d076b19)
- **agents** — Large-scale agent improvements (octopus reference) (a406744)

### Bug Fixes
- **skills** — Subagent AskUserQuestion blocking prevention + argos healer (acbbe5d)
- **installer** — jq prerequisite check for hook error prevention (4a1b9ea)

---

## [1.6.0] - 2026-03-18

### Features
- **mnemo** — Progressive disclosure, PostToolUse hook, privacy tag, token hints (d869969)
- **design-plan** — Aphrodite design orchestrator skill (ef56d87)
- **estimate** — Development cost estimation with Excel output (3dd1f9e)
- **biz-strategy** — Business model canvas, TAM/SAM/SOM, renamed to /hermes (cf67dfe, 6ffb9ea)
- **okr** — OKR goal setting and tracking (cf67dfe)
- **frontend-design** — Design databases: 161 palettes, 73 fonts, 84 styles (d906bae)

### Refactoring
- **skills** — Anthropic skill-making best practices applied (7a4856b)
- **skills** — Progressive disclosure split for minos, hermes, closer (91916b4)
- **skills** — Trigger conditions added to 11 skill descriptions (97e55fe)

---

## [1.5.0] - 2026-03-09

### Features
- **final-inspection** — Closer skill for post-pipeline flow diagrams + document generation (b1ed739)
- **release-notes** — Version + CHANGELOG + tag automation (92cc997)
- **seo-audit** — Expanded to SEO + AEO + GEO 10-area audit v2.0.0 (c87e2e6)
- **zephermine** — Academic research, competitor analysis, persona & journey map (2893d92)
- **youtube-transcript** — yt-dlp based, no MCP needed (615f59e)
- **frontend-design** — Anthropic official skill integration (74d1169)

### Refactoring
- **pipeline** — Integer numbering, PM principles, role separation, sync filtering (909d7a6)
- **artifacts** — CLI-neutral naming, zeus archive cleanup (b3a793a)

---

## [1.4.0] - 2026-03-02

### Features
- **auto-continue-loop** — Chronos: iterative FIND-FIX-VERIFY loop (7dc6b28)
- **argos** — Pipeline architecture + construction inspection skill (067984a)
- **memory-compact** — MEMORY.md explosion prevention (9b912b1)
- **orchestrator** — Portable workpm and chronos entrypoints (1ef7089)
- **docker-db-backup** — PostgreSQL/MySQL/MariaDB backup in Docker (f18c194)

### Bug Fixes
- **hooks** — Use absolute paths for Windows compatibility (e1b9229)
- **install** — Safe-copy.js for broken symlink handling (3cb344d)
- **install** — Remove broken symlinks before copy (c478f50)

---

## [1.3.0] - 2026-02-19

### Features
- **codex-mnemo / gemini-mnemo** — Cross-CLI memory sync (f70775f)
- **workpm v2** — Full overhaul + 8-person team test (70f6b35)
- **selective install** — Choose components during install (85923a4)
- **Gemini CLI** — Full support with MCP install (85923a4)
- **agents** — ASP.NET Core + WPF Desktop + web-preview agents (0bd52fc, b36d282)
- **spawn_workers** — Multi-AI auto execution: Claude + Codex + Gemini (681b2c1)

### Bug Fixes
- **mnemo** — Conversation search integration + Codex duplicate save fix (5d18306)
- **install-mcp** — MCP health check + auto-repair on connection failure (bade9c2)

---

## [1.2.0] - 2026-02-09

### Features
- **zephermine** — GitHub similar project search + QA scenarios + API spec generation (3fcbe84, b2fa3ea, 3129b73)
- **agent-team** — Native Agent Teams with wave grouping + free mode (c3c0438, ad4af93)
- **qa-until-pass** — Fix-until-pass test loop (later renamed to minos) (c818470)
- **zeus** — Zero-interaction full pipeline skill (e55bb64)
- **stitch UI skills** — Design-md, enhance-prompt, loop, react (230bebf)
- **plugin manifest** — Claude Code plugin marketplace support (033c4ba)

### Bug Fixes
- **zephermine** — Context explosion prevention in team review (166e45a)
- **workpm** — AI assignment realistic adjustment (3b0d178)

---

## [1.1.0] - 2026-02-01

### Features
- **zephermine** — Renamed from gepetto, orchestrator MCP expansion (f6a04fb)
- **docker-deploy** — v2.0.0 ~ v2.7.0 evolution (66f418d ~ 9c188bf)
- **fullstack-coding-standards** — Agent + skill with smart-setup (da81254)
- **install.bat** — 7-step installer with hook auto-registration (655b561, 9f96b1c)
- **mnemo** — Skill folder consolidation + keyword extraction + conversation search (178a239, 7c6e31f, c8d558b)
- **orchestrator** — Skill folder consolidation + project install script (dfb830d, bcaf8e6)
- **excel2md** — Excel to markdown converter (b44a16a)
- **external skills** — TDD, debugging, Semgrep, Wrangler, DOCX, PDF (5ad580d)

### Refactoring
- **skills** — Duplicate cleanup: 5 deleted, 2 merged (24e5244)
- **memory** — Context tree structure + 3-layer architecture (b2788c1, 604d20f)

---

## [1.0.0] - 2026-01-29

### Initial Release

The foundation of the AI agent harness customization system.

- **30+ skills** — humanizer, ppt-generator, docker-deploy, and more
- **10+ agents** — ai-ml, code-review, architecture, debugging, and more
- **Hooks** — PowerShell + Bash hook scripts for Windows/Mac/Linux
- **MCP servers** — Presentation, document, and free/local alternatives
- **3-layer memory** — MEMORY.md index + memory/*.md + conversations/
- **Multi-AI** — Orchestrator with workpm/pmworker triggers
- **install.bat/sh** — One-command installation
- **QUICK-REFERENCE.md** — Easy resource discovery
