**Language:** English | [한국어](README-ko.md) | [日本語](README-ja.md) | [简体中文](README-zh-CN.md)

# Skill Olympus

### A persistent product team for your coding agent.

Plan, build, inspect, test, document, and remember across sessions — without replacing the native
workers already built into your CLI.

[![Stars](https://img.shields.io/github/stars/Dannykkh/skill-olympus?style=flat)](https://github.com/Dannykkh/skill-olympus/stargazers)
[![Forks](https://img.shields.io/github/forks/Dannykkh/skill-olympus?style=flat)](https://github.com/Dannykkh/skill-olympus/network/members)
[![Latest release](https://img.shields.io/github/v/release/Dannykkh/skill-olympus?display_name=tag)](https://github.com/Dannykkh/skill-olympus/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Skill safety check](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml/badge.svg?branch=master)](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml)
[![Website](https://img.shields.io/badge/website-live-E4B700)](https://dannykkh.github.io/skill-olympus/en/)
![Claude Code](https://img.shields.io/badge/Claude_Code-✓-D97757?logo=anthropic&logoColor=white)
![Codex CLI](https://img.shields.io/badge/Codex_CLI-✓-412991?logo=openai&logoColor=white)
![Antigravity CLI](https://img.shields.io/badge/Antigravity_CLI-supported-4285F4?logo=google&logoColor=white)
![Grok Build](https://img.shields.io/badge/Grok_Build-supported-000000)
![OpenCode](https://img.shields.io/badge/OpenCode-supported-383838)
![Devin CLI](https://img.shields.io/badge/Devin_CLI-Claude_skills%2BMnemo-6A5ACD)
![OpenClaw](https://img.shields.io/badge/OpenClaw-skills--only-5B4B8A)
![Hermes Agent](https://img.shields.io/badge/Hermes_Agent-skills--only-8A5A44)

Skill Olympus is a production-oriented harness for solo builders using **Claude Code**, **Codex CLI**,
**Antigravity CLI**, **Grok Build**, or **OpenCode**. Devin CLI can also use the Claude skill surface with its own
Mnemo conversation hooks. Call one specialist for a focused job, or let Zeus drive the full delivery loop.

```bash
/zeus "Build a shopping mall. React + Spring Boot + PostgreSQL"
```

One request becomes persisted planning artifacts, implementation, inspection, executable tests, and an
evidence report. Olympus treats running out of turns as incomplete, not success.

[Installation impact](#before-installing-what-changes) · [Skill safety](#skill-safety-check) · [Quick start](#quick-start) · [Choose a workflow](#choose-a-workflow) · [CLI support](#cross-cli-support) · [Browse all skills](#whats-inside)

> Olympus is not a prompt dump. Twenty-two focused entry points stay discoverable by default; lower-level
> modules remain available through a source catalog, while each integrated CLI keeps its native agents,
> review engine, and task primitives.

---

## Why Olympus

| What you need | What Olympus adds |
|---|---|
| **A product from one sentence** | `/zeus` connects planning, implementation, inspection, runtime setup, tests, and an evidence-backed final report |
| **A loop that does not bluff** | `/chronos` runs FIND → FIX → VERIFY, records state, and reports exhaustion or blockers honestly |
| **Proof that code matches intent** | `/argos` compares the specification, code, APIs, scenarios, diagrams, and security boundaries |
| **Browser tests that actually run** | `/minos` writes Playwright scenarios, executes them, and repairs failures within a bounded loop |
| **Memory across sessions** | `mnemo` recalls conversational context from tags and evidence, keeps existing memories current, and supports resumable handoffs |
| **Less prompt noise** | A small active registry routes into 77 source-only modules only when the work needs them |

**105 public skill sources (default allowlist union: 28 = 22 user entry points + 6 runtime adapters; 24 or 25 active per integrated surface, 22 on skills-only hosts, 77 source-only internal/optional modules) · no custom agents (native subagents + skills) · 9 hooks · 4 integrated CLIs + Devin Mnemo compatibility + 2 skills-only hosts · 1 mythology**

---

## Before installing: what changes

The integrated installer updates your **global CLI environment**, so its rules also apply in your other projects. It installs workflow skills, catalogs, and hooks as well as the rules below. MCP servers are registered only when you pass `--register-mcp`. OpenClaw and Hermes Agent remain skills-only hosts.

| Runtime | Global rules updated | Saving/configuration surface |
|---|---|---|
| Claude Code | `~/.claude/CLAUDE.md` — `MNEMO` block | `~/.claude/settings.json` hooks |
| Codex | `${CODEX_HOME:-~/.codex}/AGENTS.md` — `CODEX-MNEMO` block | `config.toml` notify chain and managed skill settings |
| Antigravity CLI | `~/.gemini/GEMINI.md` — `ANTIGRAVITY-MNEMO` block | `~/.gemini/config/hooks.json`; separate CLI/MCP settings |
| Grok Build | `~/.grok/rules/grok-mnemo.md` plus Claude shared rules | `~/.grok/hooks/grok-mnemo.json`; Claude compatibility |
| OpenCode | `~/.config/opencode/AGENTS.md` (`OPENCODE-MNEMO`) | `plugins/opencode-mnemo.js` |
| Devin CLI | `%APPDATA%/devin/AGENTS.md` on Windows; `~/.config/devin/AGENTS.md` on macOS/Linux — `DEVIN-MNEMO` block | Native hooks in `config.json`; reads Claude skills from `~/.claude/skills/` |

**This release changes the default guidance:**

- Reply in the request's language, add search tags to substantive responses, and proceed within the user's authorized scope. Read-only requests stay read-only.
- Find code through `codemap/index.md` first. Recall past work through `MEMORY.md` → relevant memory → conversation links/tags → body text → scoped source-session parsing when needed.
- Climb the ladder YAGNI → codebase reuse → standard library → native features → existing dependencies → minimal new code, and mark a deliberate shortcut with `// minimal: <cap> - <upgrade trigger>` so `/hestia` can harvest it into a simplification-debt ledger.
- Keep skill-catalog routing, documentation updates, memory limits, handoffs, and test evidence, with the appropriate native workflow and recovery limits for each CLI.

**Reinstalling replaces the managed rule block, including edits inside it.** Text outside the Claude/Codex/Antigravity/OpenCode markers stays; the Grok rule file is replaced as a whole. The integrated installer now backs up those files and Codex configuration/notification wrappers under `~/.olympus/install-backups/` before changes. Standalone adapter installers do not run this backup step.

Installation ends with automatic rule, registration, and installed-hook checks. Results are saved as `verification.json`; skipped execution checks are marked `NOT RUN`. To preview recovery, run `node scripts/install-state.js restore "<manifest.json>"`; add `--apply` to restore. Recovery restores whole files, including all backed-up Codex configuration, and stops if anything was edited after installation. See the [backup scope and verification limits](docs/global-agent-rules.md).

Mnemo hooks save conversation copies under your project's `conversations/`; memory and handoffs use `MEMORY.md`, `memory/`, and `docs/handoffs/`. `<private>...</private>` is redacted in supported Mnemo outputs, but does not erase native CLI session history. No additional model, reasoning-effort, language, or permission value is required for the new rules.

Codex user-created `/fork` conversations are saved separately from subagent work. The read-only [`trace_subagents.py`](skills/codex-mnemo/scripts/trace_subagents.py) finds workers by their PM's session ID and reads their messages, tool calls, results, and reports with source line numbers. It excludes inherited parent history and masks private content. See [Codex-Mnemo usage](skills/codex-mnemo/SKILL.md).

All Mnemo adapters and handoff/recovery tools share one [project-root contract](skills/mnemo/references/project-storage.md). Git roots and portable `.mnemo-root` markers keep subdirectory sessions together; unmarked `cwd` values cannot create a new storage root. Inherited Git settings and storage links cannot redirect writes outside the project. Non-Git workspaces need an explicit workspace declaration or an initial root marker.

Conversation capture on Claude Code, Codex, Antigravity, Grok, OpenCode and Devin uses the shared [record storage contract](skills/mnemo/references/record-storage.md). It preserves short answers and literal text, queues failed writes in `conversations/.mnemo-pending/`, and retries them on the next saving event. Claude transcript UUIDs are registered after the answer is confirmed in Markdown. Node.js is required for all five adapters; Devin assistant capture also requires Python 3. Pending records are recovery data and should stay with the project.

The existing Codex installer also writes `notify` and sets `tui.notifications=false`, `tui.animations=true`, `tui.whimsy=false` in `config.toml`. Existing save-turn chains are retained; some desktop/IDE-only notification chains are replaced. See the [exact settings and removal behavior](docs/global-agent-rules.md) before changing or removing a custom notification setup.

### Turn Codex Astra's star effect off or on

When using an Astra model, Codex CLI can show sparkling stars behind the prompt input. This screenshot shows the effect enabled (a still image).

![Stars behind the Codex Astra prompt input](docs/images/codex-astra-composer-stars.png)

The Codex installation step in `install.bat` or `install.sh` **enables general terminal animations, including spinners, and disables decorative star effects globally**. Edit `%USERPROFILE%\.codex\config.toml` on Windows or `~/.codex/config.toml` on macOS/Linux. If `CODEX_HOME` is set, edit `config.toml` in that directory instead.

```toml
# Update the existing root keys, before the first [table]
tui.animations = true
tui.whimsy = false
```

`tui.animations` controls general animations; `tui.whimsy` controls decorative effects such as Astra stars. If your file already has a `[tui]` table, edit `animations` and `whimsy` inside it instead of adding duplicate dotted keys.

**To turn the stars back on, keep `animations=true`, set `whimsy=true`, and restart Codex.** Installation and reinstallation apply `animations=true` and `whimsy=false`, including when an earlier installation set `animations=false`. Uninstalling Olympus leaves these settings in place. [Official configuration schema](https://developers.openai.com/codex/config-schema.json) · [Installation settings](docs/global-agent-rules.md)

### Customize, disable, or remove

| What you want | What to do |
|---|---|
| Keep a personal preference | Put it outside the managed block; for Grok use a separate personal rule file. Use project rules for project-specific choices. Resolve conflicting old preferences explicitly. |
| Change Olympus defaults on future installs | Edit the [canonical templates](docs/global-agent-rules.md) in your maintained checkout, then reinstall. Editing only the installed block lasts until the next install. |
| Stop automatic saving | Launch the CLI with `MNEMO_DISABLE=1`. This disables Mnemo saving hooks; it does not remove instructions, stop explicit agent writes, or disable native session storage. |
| Remove only the injected rules | Remove the relevant marked block, or Grok's managed rule file. Hooks remain; use the saving opt-out if needed. A later install restores the rules. |
| Remove the Mnemo adapter or Olympus | Follow the [removal commands and shared-runtime caveats](docs/global-agent-rules.md#customize-disable-remove). Existing conversation, memory, and handoff files are retained. |

For a fixed Korean preference, write “Use honorifics when replying in Korean” if you still want replies in other request languages. The installer preserves your personal text; it does not rewrite that preference for you.

[Detailed settings, verification, and recovery limits](docs/global-agent-rules.md) · [Skill collision recovery](docs/skill-registry-migration.md)

### Skill safety check

Every push runs [`scripts/skill-safety-check.js`](scripts/skill-safety-check.js) over the tracked files, and the badge at the top shows the latest result on `master` ([workflow runs](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml)). The rules come from the December 2026 skills.sh campaign in which cloned skills told the agent to run a bundled script that unpacked a Windows infostealer ([JFrog analysis](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/)).

| The check fails when a tracked file | Rule |
|---|---|
| sits under a committed `node_modules` directory | `bundled-node-modules` |
| is a compiled or executable binary | `binary-file` |
| decodes, unpacks, and then executes code in one script | `obfuscated-loader` |
| carries an encoded literal of 2,000 characters or more in a script | `encoded-blob` |
| tells the agent to run something as soon as a skill is installed | `install-autorun` |
| downloads code and executes it in one command | `remote-pipe-exec` |
| installs an external skill while skipping the confirmation prompt | `unattended-skill-install` |
| contains invisible Unicode tag or bidirectional-override characters | `hidden-instruction-chars` |

**A pass means these markers are absent. It is not a malware scan or an audit, and it does not prove the code is harmless.** The installer still changes your global CLI configuration and installs hooks, as described above. The last four rules skip `docs/`, where research notes quote other projects' install commands. Prose that only describes a risky procedure cannot be detected by pattern. The one exception is listed with its reason in the script's `ALLOWLIST`, and third-party skills you install yourself are outside this repository.

Run `node scripts/skill-safety-check.js` to repeat the check locally. To screen a skill you downloaded before installing it, point the script at that folder: `node scripts/skill-safety-check.js --root <folder> --no-git`.

Olympus workflows report external skill search results as unverified candidates. They install an external skill only after you approve that specific source.

---

## Quick Start

Requires Git and Node.js LTS. The target AI CLI can be installed before or after Olympus; rerun the
installer later to finish CLI-dependent registration.

### Install the five integrated runtimes

```bash
# Clone
git clone https://github.com/Dannykkh/skill-olympus.git
cd skill-olympus

# Windows
.\install.bat

# macOS/Linux
chmod +x install.sh && ./install.sh
```

Running without arguments is the default full installation for Claude, Codex, Antigravity, Grok, and OpenCode.
`--all` is an optional explicit spelling of the same selection. The installer prepares each selected
CLI's files even when that CLI executable is not on `PATH`; only commands that need the executable
are skipped. Install the missing CLI and rerun the same installer to finish those commands.

For [OpenCode 1.x](docs/opencode.md) alone, run `install.bat --llm opencode` or
`bash install.sh --llm opencode`. OpenCode reads the Claude skills and uses its own
Mnemo plugin for completed turns. The optional Ollama profile keeps model selection local to a shell.

When Devin CLI is detected, the installer also adds [Devin-Mnemo](skills/devin-mnemo/SKILL.md):
Devin reads the shared Claude skills, while native `UserPromptSubmit`, `Stop`, and `SessionEnd` hooks
save its turns to `conversations/*-devin.md`. To install or inspect only this adapter, run
`node skills/devin-mnemo/install.js` or `node skills/devin-mnemo/install.js --check`.
Assistant capture requires Python 3 and access to Devin's local session database; a live Windows
Devin turn has been verified. macOS and Linux runtime capture still needs verification.

The installer does not register MCP servers by default. A registered stdio MCP server is started
by the CLI at every session start, so each one costs a process per open session. Pass
`--register-mcp` (`install.bat --register-mcp`, `./install.sh --register-mcp`) to register
`playwright` for Claude, Codex, Antigravity, and OpenCode. A normal reinstall leaves your
registrations as they are. It only removes the retired Orchestrator server that older versions registered.
To register one server, run `node install-mcp.js <name>` (Claude),
`node install-mcp-codex.js <name>` (Codex), or `node install-mcp-antigravity.js <name>`
(Antigravity); `playwright` and the optional `context7` are available.
Check project dependency versions and official documentation first; Context7 is an optional lookup tool.
See the [MCP setup guide](mcp-configs/README.md).

### Try a workflow

```text
/zeus "Build a small inventory SaaS with React, Spring Boot, and PostgreSQL"
/chronos "Fix the checkout flow until its tests pass"
/aphrodite "Redesign this dashboard around the operator's daily tasks"
/argos docs/plan/checkout
/mnemo "What did we decide about authentication?"
```

Skills can also activate from a matching natural-language request; slash names make the intended
workflow explicit.

### Configure LLM providers in an application

Ask **"Use the llm-provider-setup skill to configure LLM providers."** The
[provider setup skill](skills/llm-provider-setup/SKILL.md) defaults to OpenAI, Anthropic,
Google Gemini and xAI. It guides API-key handling, model selection and manual IDs,
model-specific reasoning controls, and connection tests using the project's existing stack.
Every setup or change starts by searching each provider's current official model documentation.
The resulting settings screen refreshes the account's model list when opened or when the provider
or API key changes, and offers manual refresh.

Run `install.bat` or `bash install.sh` after updating the checkout. The default install puts this
skill in each CLI's **source-only catalog**; Grok and OpenCode share Claude's copy. Request it in natural language,
since `/llm-provider-setup` is not registered by default. Installed copies have been checked against
the source; live provider calls and model-driven execution in all five CLIs remain unverified.

### OpenClaw and Hermes Agent: skills-only install

These entry points install the 22 portable user-facing skills plus the 77 source-only modules. They
do not install plugins, hooks, Mnemo, MCP, custom agents, or the existing four-CLI runtime adapters.

```powershell
# Windows: one host at a time
.\install-openclaw.bat
.\install-hermes.bat

# Or select both through the TermSnap-oriented installer
.\install.bat --llm openclaw,hermes
```

```bash
# macOS/Linux
bash ./install-openclaw.sh
bash ./install-hermes.sh
```

Use `--uninstall` with a host-specific installer to remove only that host's Olympus-managed skills.

<details>
<summary><strong>Updating, uninstalling, and source-only modules</strong></summary>

### Updating an existing installation

A normal update does not require an uninstall first. Running the installer again reconciles only
Olympus-managed names with the current policy and leaves unrelated third-party skill names in place.

Codex sync also checks direct skill folders in `${CODEX_HOME:-~/.codex}/skills` and
`~/.agents/skills`. When the frontmatter name and the complete file trees match, it keeps the
Codex copy enabled and disables the shared copy through `config.toml`; both copies stay on disk.
Different contents are reported for review, and explicit user enable/disable settings are preserved.
On later syncs, installer-owned disables are removed when the copies diverge or one disappears;
uninstall removes only the unedited installer-owned config block. Changed configs are backed up under
the Codex home's `.olympus/backups/`. Linked resources or unsupported config forms produce a warning
and are left for manual review. This check excludes nested skill folders and plugin bundles.
Restart Codex after configuration changes. Many distinct skills can still trigger the description-budget warning.

```powershell
git pull
.\install.bat
```

Use `./install.sh` on macOS/Linux. Uninstall and reinstall only when the installation is broken
or when you deliberately want to rebuild Olympus hooks and MCP registrations from scratch.

```powershell
.\install.bat --uninstall
.\install.bat
```

### What does source-only mean?

Source-only does not mean that an old skill version is being retained. It means that the **current
Olympus `SKILL.md` and supporting files remain available without being registered in the CLI's automatic
discovery directory**.

- Current sources are recorded in `SKILLS-CATALOG.md` under each CLI home. Antigravity also publishes the catalog in `~/.gemini/antigravity-cli/skills/.olympus/` so its native file reader can open the catalog and the adjacent `source-skills/` library. Other CLIs use `.olympus/source-skills/` under their own home.
- An active Olympus harness or the LLM can read that catalog source when a task needs it.
- Use `--include-source-only-skills` to put every compatible source-only skill back into slash menus and automatic matching.
- That option activates current Olympus sources; it does not restore an older modified copy from `_olympus-preserved`.

```powershell
.\install.bat --include-source-only-skills
```


> A missing CLI does not suppress asset preparation. Its skill catalog, source library, hooks, and
> configuration files are prepared; only commands that require the executable are reported as skipped.

> When upgrading an existing installation, unrelated third-party skill names are preserved. Modified
> same-name collisions are moved to `_olympus-preserved` instead of being discarded. See the
> [skill registry migration guide](docs/skill-registry-migration.md) for the lightweight default,
> full opt-in, collision recovery, and uninstall/reinstall procedure.
> Recovery is manual: copy the preserved skill back only after giving both its directory and frontmatter
> `name` a unique name. Otherwise the next sync will preserve it again. `--uninstall` never restores backups.

</details>

---

## How it works

Zeus is the harness layer: one request is kept alive, decomposed, implemented, inspected, prepared for
runtime use, tested, and reported without handing an unverified next step back to the user. It bootstraps
Chronos persistence, drives Zephermine planning, routes implementation through the current CLI's native
workers, and requires Argos, Docker, Minos, and a final evidence report before SUCCESS is allowed.

Zephermine and Poseidon first use existing code, documents and domain research to present evidence,
a recommended approach and its tradeoffs. They reuse earlier answers across phases and resumes,
asking only for unresolved decisions or internal facts that the available material cannot settle.
Work that does not depend on those answers can continue within the agreed scope.

<p align="center">
  <img src="docs/assets/skill-olympus-system-overview.svg" alt="Skill Olympus v6 system overview: four integrated CLIs, two skills-only hosts, the six-stage Zeus delivery harness, and the Chronos persistence and Mnemo memory rails" width="1100">
</p>

Chronos is the loop layer under that harness. It prefers native `/goal`, uses runtime-specific continuation
when needed, and returns to READ → FIND → FIX → VERIFY → LOG. `Complete` requires proved requirements
and passing verification; `Blocked` and `Exhausted` remain incomplete. Parked issues carry an Owner
Decision Brief, and retries retain their original limits across phases and resumes.

---

<details>
<summary><strong>The names and mythology behind Olympus</strong></summary>

## The Pantheon of Olympus

> *Beyond the wine-dark sea, where clouds part above the world, Mount Olympus rises.
> On its windswept summit dwell the Twelve, each crowned with their own dominion,
> each known by an ancient and many-named song. Speak the name of one, and that one alone
> shall descend the holy mountain. Speak the name of cloud-gathering Zeus,
> and the whole pantheon shall come down with him in golden procession.*

This is no mere tool-chest. It is a small **mythology of work**, a council of immortals
each shaped to a single craft. They work as the old singers tell us they have always worked —
gentle Zephermine, breath of the west wind, whispers a blueprint into the ear of earth-shaking
Poseidon; Poseidon stirs the deep and his fleet sails forth in waves; hundred-eyed Argos
walks the shore at dusk to count every nail and every beam; stern Minos sits upon his marble
throne to weigh each soul at the gate; and last of all, fair-tressed Clio takes up her stylus
to carve the whole tale upon a tablet of bronze, that mortals yet unborn may read of it.

Below stand the immortals. Call upon one — or call upon all.

### The Twelve Who Sit Upon the Mountain

| Skill | Name | Epithet | Domain |
|-------|------|---------|--------|
| `/zephermine` | **Zephermine** (젭마인) | *Breath of the West Wind, Bringer of Spring* | The Architect — research-led planning, implementation specs and domain review |
| `/zeus` | **Zeus** (제우스) | *Cloud-Gatherer, Hurler of Thunderbolts, Father of Gods and Men* | The Sovereign — Zero-interaction full pipeline; at his nod the council convenes |
| `/agent-team` / `/poseidon` | **Poseidon** (포세이돈) | *Earth-Shaker, Lord of the Wine-Dark Sea, Trident-Bearer* | The Sea Lord — Reads dependency graphs as a sailor reads tides; sends the fleet in waves |
| `/iris` | **Iris** (이리스) | *Rainbow-Sandaled, Swift Messenger between Sky and Sea* | The Go-Between — Writes, builds and checks the REST APIs and MCP servers through which others speak |
| `/argos` | **Argos** (아르고스) | *Argos Panoptes, the All-Seeing, of the Hundred Eyes* | The Watchman — Of his hundred eyes, none ever sleep at the same hour |
| `/minos` | **Minos** (미노스) | *Judge of the Dead, Keeper of the Golden Scales* | The Judge — At his marble throne, every soul and every test is weighed |
| `/clio` | **Clio** (클리오) | *Kleio, Proclaimer, Muse of History, Daughter of Memory* | The Chronicler — Her stylus sets down what mortals have done, that none may forget |
| `/chronos` | **Chronos** (크로노스) | *Father of Time, the Unwearying, He Who Devours the Hours* | The Tireless — Time itself is his servant; he turns the wheel until the deed is done |
| `/hermes` | **Hermes** (헤르메스) | *Wing-Footed Messenger, Guide of Souls, Patron of Merchants* | The Wayfinder — Reads the trade-winds and the marketplaces of distant lands |
| `/athena` | **Athena** (아테나) | *Gray-Eyed Daughter of Zeus, Defender of Cities, Born from the Skull* | The Strategist — Wisdom that cuts as cleanly as her father's bronze spear |
| `/aphrodite` | **Aphrodite** (아프로디테) | *Foam-Born, Golden, Cytherean, Lover of Laughter* | The Beauty — From her hand come forms that mortals cannot help but love |
| `mnemo` | **Mnemo** (므네모) | *Mnemosyne, Titaness of Memory, Mother of all the Muses* | The Keeper — She forgets nothing; her daughters are born of her remembering |

---

<details>
<summary><strong>Read the Olympus lore</strong></summary>

### Songs from the Mountain

> Hear now the voices of the Twelve, as the old singers heard them.

🜲 **Zeus, Cloud-Gatherer**
Upon the topmost peak he sits, and his nod is the law of mountains.
When his voice rolls out across Olympus, the council rises as one and descends —
designer, builder, watchman, judge, and chronicler — all at his single word.
*"Speak my name once, mortal, and the whole council shall walk beside you to the end."*

🜂 **Zephermine, Bringer of the West Wind**
She is the soft breath that wakes the seed beneath the soil.
Six and twenty are her questions, and the breath of each one is gentle —
yet none may pass her by, for the spec is sacred and half-told tales bear no fruit.
*"I ask, and ask, and ask again — until what was unspoken becomes a thing of stone."*

🜄 **Poseidon, Earth-Shaker**
He stands knee-deep in the wine-dark sea, his trident raised, and the waters listen.
The fleet of teammates lies in the harbor, and at his bidding the wave gathers them all
and bears them out together, each prow pointed where the dependency graph commands.
*"The sea does not yield to the swimmer. The swimmer who knows the tide — she yields to him."*

🌈 **Iris, Rainbow-Sandaled**
Between one hall and the next she sets her bow of many colors, and the message arrives as it was spoken.
She writes down the words both sides have sworn to use, and then she knocks upon the door to hear them answered.
*"Let each say plainly what it asks and what it gives. I shall carry the rest."*

👁 **Argos Panoptes, the Hundred-Eyed**
He paces the half-built city by night, and at no hour are all his eyes closed at once.
The plank a mortal builder forgot to nail — he has already seen it.
The line of code that fails to match the spec — he has already named it.
*"While fifty of my eyes rest, fifty more keep watch. Nothing passes Argos in the dark."*

⚖ **Minos, Judge of the Dead**
He sits upon a throne of cold marble at the gate where the souls of the dead must come.
He raises his golden scales, and the work is weighed against itself.
His verdict is two-fold and no other: it shall pass, or it shall return to the fire.
*"Stand before the scales, child of mortals. We shall see if your tests are honest."*

📜 **Clio, Muse of the Long Memory**
She comes last of all the gods, after the labor is laid down.
Her stylus is bronze and her tablet is the years to come.
What the heroes have done, she sets down — diagram, decree, manual, and song —
that the children of the children of those mortals may know the deeds were real.
*"The work has ended. Now begins the telling, and the telling endures."*

⏳ **Chronos, the Unwearying**
He is older than memory, older than the gods themselves.
He turns the great wheel of the hours and does not tire when mortals sleep.
The bug shall die or the dawn shall come — and Chronos shall outlast them both.
*"Mortals close their eyes. I do not. The work shall be finished, by sunrise or by the next."*

🪶 **Hermes, Wing-Footed**
He moves between the worlds — the high palace and the low marketplace, both are his road.
He reads the trade-winds of distant lands and the price of grain in city-gates yet unseen.
Before a single coin is risked, before a single line of code is written, he speaks first.
*"Every market is a road, traveler. Every road has its toll. Bring silver, or bring nothing."*

🦉 **Athena, Gray-Eyed**
She was born full-grown from the skull of her father, helmeted, spear in hand.
Her wisdom does not flatter; her counsel is the cold edge of the bronze.
She will ask the question the mortal fears most — *should this thing be made at all?*
*"Wisdom, child, is to know which work must never be begun. I shall ask. You shall answer."*

🌹 **Aphrodite, Foam-Born**
She rose from the white foam of the sea, and the world has not been plain since.
Nine palettes lie at her hand, seven and forty font pairings, four and eighty styles.
What leaves her workshop is not merely useful — it is loved, and that is the difference.
*"Beauty is not the ornament of the work. Beauty is what makes the work survive its maker."*

📚 **Mnemo, Mother of the Muses**
Long before the nine sisters sang, Mnemosyne kept the long memory of the world.
The conversation a mortal had three moons ago is the answer she carries to him today.
Three layers she keeps — the index of names, the meaning of things, the tale itself —
and her remembering crosses every session, every CLI, every dawn.
*"Forget nothing, child. The word you spoke long ago is the gift you needed now."*

</details>

</details>

---

## Recent changes

**[v8.5.1](CHANGELOG.md#851---2027-01-03)** makes the installer back up only the skills you've edited. Running a skill's Python script leaves cache files behind, and the installer used to mistake them for edits. In Codex and Antigravity, reinstalling could also overwrite your changes to the Mnemo documents without a backup. The installer now moves edited copies to `_olympus-preserved` first. Mnemo's handoff check also no longer warns about decisions you did save to memory.

The first install after this update may back up Mnemo one last time. Older backups are not deleted, so look through them for edits you want to keep before you remove any. To upgrade, update your checkout, run `install.bat` or `bash install.sh`, and restart your CLI.

**[v8.5.0](CHANGELOG.md#850---2027-01-03)** brings new guidance for keeping MCP token use low. Claude Code, Codex and Antigravity load a tool's description only when they need it, so specs define one tool per task instead of merging tools to save tokens. Each spec now includes [server instructions](skills/zephermine/references/mcp-spec-guide.md#conventions) that tell the client when to look for your tools. A member-management server might say: "Finds members and changes their roles. Use these tools for requests about members or email addresses."

Code Mode, where the model writes code that calls your API, is now considered only for hundreds of endpoints or long chains of calls. Argos can identify the tools in a Code Mode server and compares the server instructions with the spec. We have not yet built a Code Mode server or run `/iris` end to end with the new guidance. To try it, update your checkout, run `install.bat` or `bash install.sh`, and restart your CLI.

**[v8.4.1](CHANGELOG.md#841---2026-12-30)** closes two gaps when you ask [Aegis](skills/aegis/SKILL.md) to review one area. `/aegis uploads` now also checks whether the database account could write a web shell to the server, and `/aegis DB` checks saved values that are used again in a later query. Aegis reads settings and existing records only. A full `/aegis` review already covered both.

**[v8.4.0](CHANGELOG.md#840---2026-12-30)** adds [checks for each place input is used](skills/code-reviewer/references/security-audit.md#사용-지점별-방어와-확인-값). A customer named `O'Brien` should be able to sign up, turn up in search and still appear correctly in an admin report that reads the saved name later. The checks cover SQL, HTML, templates, XML, redirects, shell commands, file paths and seven other uses. Most come with a harmless value to send straight to the server in an isolated test environment.

Argos now traces input through these uses during a full review, and Minos can use the same values in API tests. To check whether SQL injection could be used to plant a web shell, the review inspects the database account's file and command permissions without writing a file or running a command. This is a review guide, not a penetration test. To upgrade, update your checkout, run `install.bat` or `bash install.sh`, and restart your CLI.

**[v8.3.0](CHANGELOG.md#830---2026-12-27)** adds [checks for dashboard totals and query limits](skills/zephermine/references/test-scenario-guide.md#표시-수치와-조회-범위) as you build. If three payments total ₩5,500 and the list shows two per page, both pages should show a grand total of ₩5,500. Narrow the date range to exclude the ₩3,500 payment and the total should drop to ₩2,000, even though the first two rows stay the same.

Zephermine defines which records count and how much data a query may return. For API work, Iris checks the response against totals calculated from test data. When the change includes a screen, Poseidon checks the displayed values too. Both inspect the actual query for filters, date bounds and page limits to catch servers that fetch every row before slicing the results.

**[v8.2.0](CHANGELOG.md#820---2026-12-27)** keeps the [test plan](docs/workflow-guide.md#테스트를-작성하고-실행하는-시점) current as you build. If you discover that reorders calculate shipping separately, add the expected shipping fee for a discounted reorder to the same acceptance criterion before continuing. Write the test alongside the change.

Poseidon checks the feature and affected callers when the feature is complete, then verifies the full suite at final integration. Minos derives independent counterexamples from the requirements. Zeus treats a previously passing item as unverified while its checklist notes start with `재검증 대기:` (recheck pending).

**[v8.1.0](CHANGELOG.md#810---2026-12-27)** adds [Aegis](skills/aegis/SKILL.md) for standalone security reviews. Run `/aegis` for the current project, `/aegis DB uploads` for selected controls, or `/aegis operations` for deployment and recovery records. In Codex, try `$aegis login permissions` to review evidence that signed-in users can access only the records and fields their role permits.

Aegis compares settings and existing test and deployment records with official guidance. It reports confirmed failures, gaps in evidence and priority actions without editing files or sending requests to the target service. To upgrade, update your checkout, run `install.bat` or `bash install.sh`, and restart your CLI.

**[v8.0.0](CHANGELOG.md#800---2026-12-27)** makes **Poseidon the single way to build**. `/agent-team "add CSV export"` now works without a design: it researches and proposes first, then runs the same waves as a planned build. The separate Daedalus skill (`workpm`) and the Orchestrator MCP server with its `pmworker` terminals are gone. Asking for Daedalus by name reaches Poseidon.

Update the checkout and rerun `install.bat` or `bash install.sh`. This removes the old server and the registration that points to it, and keeps an `orchestrator` entry you wrote for your own server. If you still need several CLIs on one task board, stay on v7.24.0.

**[v7.24.0](CHANGELOG.md#7240---2026-12-26)** recovers missed **Antigravity and Grok** conversations. When you open a project in Claude Code, the session-start hook now fills in turns missing from that project's last 7 days for Claude Code, Codex, Antigravity and Grok. It uses the same record markers as the live hooks, so running it again adds nothing. Antigravity also saves an earlier answer to the same request that its Stop hook missed. Antigravity recovery needs Node.js 22.13 or later.

Claude recovery now works for projects whose path contains spaces, dots or non-ASCII letters. For OpenCode, `node hooks/opencode-recover.cjs` counts missed turns from before the plugin was installed and saves them once you add `--project-root <path>`. See [older conversations](skills/mnemo/references/record-storage.md). Update the checkout and rerun `install.bat` or `bash install.sh`.

**[v7.23.0](CHANGELOG.md#7230---2026-12-23)** adds a **skill safety check**. Every push runs `scripts/skill-safety-check.js` over the tracked files, and the badge at the top of this page shows the result. Its eight rules come from the December 2026 skills.sh campaign that spread a Windows infostealer through cloned skills. A pass means those markers are absent; it is not a malware scan. See [what it checks and what it does not](#skill-safety-check).

**Daedalus (`workpm`) is now a source-only module**, so a default install no longer registers `/workpm` or `/daedalus`. Ask for it by name ("use Daedalus to …") or install with `--include-source-only-skills`. `find-skills` was removed, and Olympus workflows install an external skill only after you approve that specific source. Update the checkout and rerun `install.bat` or `bash install.sh`.

**[v7.22.0](CHANGELOG.md#7220---2026-12-16)** adds **OpenCode** to the default installation. To add only OpenCode, run `install.bat --llm opencode` on Windows or `bash install.sh --llm opencode` on macOS and Linux. OpenCode shares Claude's skills. Its dedicated Mnemo plugin saves completed top-level exchanges to `conversations/YYYY-MM-DD-opencode.md`.

The [Ollama guide](docs/opencode.md) covers local models and light mode. On Windows, `scripts/opencode-local.ps1` opens a separate profile and leaves your existing global plugin settings intact. Add `-Light` to disable delegation and automatic compaction. MCP registration remains opt-in through `--register-mcp`.

**[v7.21.0](CHANGELOG.md#7210---2026-12-14)** lets Atlas pick up where a Mnemo handoff left off. In a TermSnap project with a current component map and file assignments, a validated handoff can record the files you reviewed. Run `/atlas` to find gaps. Atlas reuses a review only while the file path, component and contents still match. A moved or edited file returns to the review list. Without `codemap/`, Atlas stops and leaves the project untouched.

Zeus now checks the evidence for a run before reporting success. Codex follows the public entry point to confirm which implementation the project uses, even when an older file still exists.

**v7.20.3** closes the gaps that the third blind run found, plus an ordering problem in v7.20.2. Aphrodite now records its check of the originals you provide in the design brief, so the Experience Contract can cite it before the layout exists. Your `ui` recipes are named as the one thing Aphrodite still looks up itself. An asset that slipped in without a rights check is marked for removal. In Zephermine, a contract change now also adds the test scenario and updates the source verdict before the checklist is rebuilt. Post-hoc source tracing is the one stated exception to the rule that sections change only through a contract change. See the [release notes](CHANGELOG.md#7203---2026-12-04).

**v7.20.2** narrows Aphrodite's resource composition to what an Olympus install can actually run. Olympus ships no design candidate library or candidate search tool, so the candidate-review and re-search steps are gone. When you hand over per-screen originals (your captures, library elements, components or `ui` recipes), Aphrodite opens each one and checks it against the screen's task. It does not adopt an original that does not fit or cannot be opened, tells you so, and treats screens without an original as new design. The mapping table, the paired source/implementation check and the rights check stay as they were. See the [release notes](CHANGELOG.md#7202---2026-12-04).

**v7.20.1** tightens Zephermine's source tracing and Aphrodite's resource composition after a second blind run on new cases (a clinic booking app and a cafe ordering app). Both skills handled every planted defect, and the workers' reports led to these fixes. In Zephermine, a row that only lacks an acceptance criterion now recommends the criterion to add, an AC added during design comes with its test scenario, and a sentence with two results becomes two rows. In Aphrodite, verdicts follow a fixed order, reusing code or assets requires a recorded rights check, and a screen with an unresolved mismatch is reported as a remaining issue rather than done. See the [release notes](CHANGELOG.md#7201---2026-12-04).

**v7.20.0** trims what every session loads. The Mnemo rule blocks that the installer writes into `CLAUDE.md`, `AGENTS.md` and `GEMINI.md` now keep only when to recall, record and hand off. The step-by-step procedures moved to the Mnemo reference `references/memory-rules.md`, which ships with every adapter, so each block is about a quarter smaller (Claude 21.4 → 16.1 KB, Codex 19.7 → 14.4 KB, Antigravity 22.8 → 17.4 KB). After an edit, the hook that lists the decisions resting on that file now shows the five most relevant (current and most recent first) plus a count of the rest, instead of up to twenty lines. The skill-authoring reference moved out of the root `AGENTS.md` into `docs/skill-authoring.md`, and release zips are no longer kept in `skills/`. Zephermine now treats a requirement that the AI dropped from a named source document as undecided until the user confirms the exclusion, and names implemented parts that no acceptance criterion checks as a verification gap (`검증 누락`). A Codex review that had not read this repository's memory checked the moved rules; see the [release notes](CHANGELOG.md#7200---2026-12-03). Update the checkout and rerun `install.bat` or `bash install.sh`.

**v7.19.0** makes Zephermine and Aphrodite check their work against what you actually handed them. When you name a PPT, PDF or existing plan as the requirements baseline, Zephermine records it in `research-decision.md`, copies each requirement into a `## 원문 대조` table in `spec.md` as an `SRC` row (who, when, what action, what result) and judges every row as reflected, partly reflected, excluded or undecided. An acceptance criterion that checks a different result does not count: a notice shown when someone opens the app does not prove that a message reached a person who never opened it. The rows carry into section requirements, `checklist.md` and the final checks, and Poseidon, Daedalus and Clio report the rows that are not fully reflected next to the "M/N proved" count. Competitor research now also covers new workflows in internal apps and links each compared flow to the design decision it changed. When you ask Aphrodite to compose screens from your own design library, it checks every candidate against the screen's task, searches again when nothing fits and marks the screen as new design if still nothing does. Each adopted element is mapped to where it is applied and judged later from a pair of source and implementation captures. Two blind runs caught every planted defect and found one gap, a named source with no table, which is now checked; see the [release notes](CHANGELOG.md#7190---2026-12-03). Update the checkout and rerun `install.bat` or `bash install.sh`.

**v7.18.0** adds `/iris` for REST APIs and MCP servers on their own, without running the full Zephermine design. It writes `api-spec.md` and `mcp-spec.md`, either new or reverse-engineered from existing code, implements them with tests, and checks the code against the spec, with real calls when the server can run. It reads Zephermine's API and MCP guides as its rules instead of copying them. The MCP guide now says when to use Code Mode, where the server exposes only `search` and `execute` and the model writes the code that calls the API. Per-tool definitions stay the default because Code Mode drops the per-tool exposure switch, risk hints and limits; a spec that picks Code Mode must record its safeguards, and Argos checks them. `/iris` has not had a blind trial run yet; see the [release notes](CHANGELOG.md#7180---2026-11-24). Update the checkout and rerun `install.bat` or `bash install.sh`.

**v7.17.0** lets Aphrodite remember design feedback so you do not have to repeat it. At the end of a run, or on its own with `/aphrodite --learn-only`, it collects the remarks you made (repeated ones first), the fixes you made by hand and the changes you reverted. It leaves out bugs and copy edits that only matter on one screen, then proposes numbered rule candidates that quote your own words as the reason. Only the numbers you approve are written to the project's `DESIGN.md` under `## Learned Rules`. The build reads them before implementing, and validation checks each rule against the render and the code. The domain-dictionary template no longer hides zero-width spaces that broke its mermaid block, and the installer moves the leftover `nano-banana` skill copy (removed from the repository in v4.3.4) to backup. The blind before/after comparison ran three cases once each with Claude only; see the [release notes](CHANGELOG.md#7170---2026-11-23). Update the checkout and rerun `install.bat` or `bash install.sh`.

**v7.16.1** fixes issues found during the first Atlas audit of this repository. `/atlas` rechecks the source files before accepting a batch, requires a source line for each defect candidate, and excludes paths marked off limits. TermSnap generates the component map. The Python helper groups files and checks citations against the source. Mnemo now preserves distinct tool calls made in the same second and resumes interrupted observation moves without duplicating records. MCP installers report registration failures and preserve settings outside the requested scope. [Release notes](CHANGELOG.md#7161---2026-11-23).

**v7.16.0** adds `/atlas` to Claude Code, Codex, Antigravity and Grok. It fills in the TermSnap component map (`codemap/component-map.json`) of an existing project in one pass: which files form one feature, what that component is responsible for, and what has to change together. Subagents read the files one batch at a time in the background and each writes one result file; the main session checks every cited `path:line` against the real file and merges the descriptions into the map. Batches come only from TermSnap's own output, a ledger in `codemap/atlas/` lets a run stop and resume, and a result read before the files changed is rejected. The skill does nothing in a project without a TermSnap codemap, and keeping the map current after that stays with the Mnemo handoff. At the time of the v7.16.0 release it had not yet been run end to end on a real project; see the [validation scope](CHANGELOG.md#7160---2026-11-22). Update the checkout and rerun `install.bat` or `bash install.sh`.

**v7.15.0:** The main installers no longer register MCP servers by default. A registered stdio MCP server is started by the CLI at every session start, so a tool that opens one CLI per tab runs one copy of each server per tab. `install.bat` and `install.sh` now register Playwright and the Orchestrator MCP only when you pass `--register-mcp`; `--all` selects the target CLIs and does not turn registration on. The Orchestrator runtime is still installed and built, so it can be registered later. Existing registrations are left as they are: a reinstall does not remove them and does not bring back one you removed or disabled. To stop a server that an earlier install registered, remove it with your CLI (`claude mcp remove <name>`, `codex mcp remove <name>`). See the [MCP setup guide](mcp-configs/README.md) and the [validation scope](CHANGELOG.md#7150---2026-11-22). Update the checkout and rerun `install.bat` or `bash install.sh`.

**v7.14.0:** Mnemo handoffs now ask the session that just changed the code to write the TermSnap component map (`codemap/component-map.json`). TermSnap generates the rest of the codemap from files and code, but which files form one feature and what that component is responsible for has to be written. If the project has no map yet, the `Component map:` line lists the files this session changed and asks to start the map with that part only. If a map exists, the line names the components this session touched so their descriptions can be checked against the change. `validate_handoff.py` warns when the line asks for something and no marker follows (`→ 시작함:` started, `→ 설명:` description checked, `→ 배정함:` assigned, `→ 보류:` deferred); it never blocks the handoff. Projects that do not use the TermSnap codemap get no line. See [writing the component map](skills/mnemo/references/component-map.md) and the [validation scope](CHANGELOG.md#7140---2026-11-22). Update the checkout and rerun `install.bat` or `bash install.sh`.

**v7.13.0** adds `/consistency-audit` to Claude Code, Codex, Antigravity and Grok. Ask it to check an existing feature, such as `/consistency-audit session resume`. It compares entry points with the same input and reports conflicting outcomes, duplicated rules and intentional differences, with source locations. [Usage](skills/consistency-audit/SKILL.md)

**v7.12.0:** Add [llm-provider-setup](skills/llm-provider-setup/SKILL.md) for reusable provider settings: current model discovery, manual model IDs, model-specific reasoning controls, API keys and connection tests. It remains source-only under the existing install policy, so active skill counts stay unchanged. Update the checkout and rerun `install.bat` or `bash install.sh`; use a natural-language request to select the skill. See [validation and scope](CHANGELOG.md#7120---2026-11-18).

**v7.11.0:** State-changing features now carry applicable idempotency, atomicity, partial-success recovery, duplicate-message handling and consistency requirements through existing acceptance criteria and QA. The [reliability contract](skills/code-reviewer/references/reliability-contract.md) connects planning, implementation, UI states, review and verification responsibilities. A single-database feature starts with existing transactions and constraints; it does not automatically require distributed infrastructure.

Minos and Zeus reuse existing API/worker test harnesses when no UI is involved. Required UI checks still remain incomplete when unrun. The skill audit preserves repeated safeguards needed for independent invocation. `command-creator` and `manage-skills` now resolve optional `autoresearch` as a source-only module for eligible skills and require behavioral evaluation before adoption. Memory records use the actual writing CLI, default to the project root, and preserve provenance during explicitly authorized promotion to shared storage.

Installed-Codex validation passed three isolated worker cases (sequential duplicates, concurrent delivery and conflicting input) and exercised memory distillation, manual recording and shared promotion. These fixtures do not establish production database/queue guarantees or a measured performance gain. Update the checkout and rerun `install.bat` or `bash install.sh`. See [validation and scope](CHANGELOG.md#7110---2026-11-17).

**v7.10.0:** Minos adds `/minos --ci-audit --limit 30` for CI history, timing and failure analysis. This report-only mode runs separately from QA generation and repair. It keeps run attempts, parallel elapsed time and missing measurements distinct; it does not change workflows or rerun CI. See the [CI audit contract](skills/minos/references/ci-audit.md).

Public business and service sites now carry their offer, audience, verified copy, CTA outcomes and launch conditions through planning, design, implementation and inspection. Aphrodite owns the screen code and visual critique; Poseidon or Daedalus coordinates functional integration. Minos checks actual outcomes, SEO and Themis provide specialist evidence, and Clio distinguishes QA success from launch readiness. The extension is conditional, so internal tools do not inherit marketing sections or production-launch gates. See the [public-site guide](skills/design-plan/references/public-site-guide.md).

The same workflows now pass state-transition and reuse decisions into implementation, prioritize bugs using observed evidence, and preserve existing acceptance criteria and retry limits. Validation includes synthetic CI exports, local browser QA and installed-Codex checks; these are not production CI, legal review or live-launch certification. Update the checkout and rerun `install.bat` or `bash install.sh`. See [validation and scope](CHANGELOG.md#7100---2026-11-17).

**v7.9.2:** Fixed JSON corruption in Windows Codex-Mnemo notify relays. PowerShell 5.1 and PowerShell 7 `Legacy` mode can remove quotes when forwarding JSON to another process. The installer repairs the known Mnemo and TermSnap wrappers, backs up the original and preserves the existing notification chain. `--check` now rejects the known unsafe forwarding code; it remains a static installation check. Runtime tests verified complete inputs, answers and TermSnap session signals through the installed wrappers on PowerShell 5.1, 7 and 7 `Legacy`. Update and rerun `install.bat` on each affected PC. If TermSnap regenerates its wrapper, rerun the installer. See [Codex-Mnemo](skills/codex-mnemo/SKILL.md).

**v7.9.1:** Aphrodite reserves space for the main work surface before laying out headers and controls. Functional headers start with one row; filters, editing tools and selection actions stay beside their targets. Wireframe and render checks cover the whole header stack, visible content and enlarged text. In the tested 390px order list, the first row moved from 470 to 228px and fully visible items increased from two to three with 16px text. Enlargement failures were preserved, repaired and checked again. These are Phase 2 wireframe results: [comparison](docs/research/2026-11-15-aphrodite-main-first-eval/comparison.html), [evaluation and limits](docs/research/2026-11-15-aphrodite-main-first-eval/result.md).

**v7.9.0:** Planning now trims backward from the goal. Zephermine keeps the deadline it asks about in the interview as a `기한·제약` line in the spec. Just before detailed design (Step 15) it drops plan items that cannot name the success criterion or problem they serve, sorting each as omit, substitute or defer, then writes a one-paragraph adopt / conditional / reject verdict from the decision-maker's seat. It adds no questions, steps or output files. Aphrodite cuts on-screen text. The block catalog has a text budget (a screen head carries a title, one supporting item and the primary action; a block's explanatory sentences default to zero), and eyebrow, subtext and description lines are now optional. The wireframe gate subtracts blocks and copy before judging its five criteria, and judges clarity by whether the screen still reads with the explanatory sentences removed. Blind runs on the same fixture produced a first screen with no explanatory sentences. The first rule also removed the "to be filled" area and left the lower half of the screen empty, so the rule now keeps the skeleton of the screen type. Ambiguities the workers kept reporting are settled too: a screen that fits no Interface Mode is recorded as `Mode: 없음`, and a contract that fails validation only on open strategy or scope decisions ends as `결정 대기` (decision pending) rather than passing. This was checked on one first-run dashboard fixture through the wireframe phase; landing pages were not tested.

**v7.8.1:** Two follow-ups to v7.8.0. First, the Experience Contract template now includes `## System Roles` and `## Role Variants`. The validator already required Role Variants whenever System Roles was declared, but the template had neither heading, so blind runs could not tell whether a Phase 2 draft should carry them. A new test checks that every section the validator can require appears in the template. Second, the industry palette CSV is deleted. After an earlier prune only nine niche rows remained (NFT, quantum computing, drone fleet, three neon accents), and a run without `--type` drew one or two of its three candidates from them. `select-diverse-palettes.js` now picks only from the eleven color lanes in the motion-first playbook, and the lanes now get the stock-accent check the script used to compute and drop.

**v7.8.0:** Aphrodite now decides what a request is about before it reads anything else. Phase 0-1 judges which decision the request touches (strategy, scope, structure, skeleton, surface), writes that judgment as the brief's first line, reads that layer in detail, and reads the more basic layers only as a summary. The summary is a new root `PRODUCT.md` of at most 60 lines: who the product is for, their first task, and what it will not build, each labeled 사용자 (a person decided), AI 권장 (AI-recommended, not confirmed), or 미결 (open). An upstream plan counts as a person's decision only when it records a confirmation. When a request names something upstream already excluded, Aphrodite stops before wireframes with one scope decision for you. Experience Contracts gain an optional `## Open Decisions` table, and open strategy or scope blocks implementation. The dashboard block no longer starts users with no data at four KPI cards, two broken design DB rows were repaired, `/aphrodite <planning_dir>` receives a Zephermine plan, and every CLI reads `PRODUCT.md` with `DESIGN.md` before UI work. A blind before/after run on the same fixture cut the harness text read per run from 2,277–2,569 lines to 813–1,730 ([evaluation](docs/research/2026-11-04-aphrodite-eval/after.md)).

**v7.7.0:** Argos now follows its initial inspection and permitted repairs with a separate final recheck, even when the first inspection found no defects. It reviews the selected scope again and reruns applicable core flows and normal, rejected and boundary cases. New defects return to the existing repair loop; final rechecks are limited to two by default. The report separates findings, repairs, recheck evidence and unrun checks. If the final recheck remains incomplete after a repair, Argos does not report PASS. Read-only and selected-phase requests keep their original scope. The instructions and installation checks have been tested; execution of this new workflow on a real project has not yet been verified.

**v7.6.1:** Two fixes to update notices. First, the update check announced a new version whenever the remote `VERSION` differed from the local one. GitHub's raw file can serve the previous `VERSION` for a few minutes after a push, so installing right after a release said "New version available" for an older version. It now compares the numbers and announces only a higher remote version (7.10.0 is higher than 7.6.0), and it ignores a cached notice from the old check that points to an older version. Second, the session-start update notice never appeared. The installed hook runs from the CLI config folder (for example `~/.claude/hooks`) and looked for `scripts/update-check` next to it, which never exists there; it also wrote its notice to stderr, which Claude Code does not promise to show for a hook that exits 0. The installers now record the repository path in `~/.skill-olympus/repo-root`, the hook finds the checker through it, and the update notice and the Mnemo error count come back as one `systemMessage`, the field the hooks documentation names for messages to the user. This means session start now actually checks GitHub for the version (at most once an hour, with a 5-second timeout), as the privacy policy drafts already said; set `OLYMPUS_UPDATE_CHECK_DISABLE=1` to turn it off. The installer's own notice now reads "New version available: vX, installed vY". Run the installer once so the path gets recorded.

**v7.6.0:** Three changes. First, Aphrodite now measures Korean line breaks. `skills/design-plan/scripts/wrapcheck.mjs`, taken from hanmariyang/giting-skills hangul-wrap v0.2.2 (MIT), rebuilds each line from the on-screen position of every glyph in a Chromium-family browser and reports words split across two lines and text that overflows; with `--text` / `--zoom` at 200% it also reports clipped button text and taps that land on another element. It needs Node 22+ and Chrome, Edge or Chromium, and nothing to install. Four changes from the original: it finds Windows Edge and per-user Chrome, stops waiting for web fonts after `--font-timeout` (default 3000 ms; with a font that never loads the original never finished), waits for the load event and then `--wait`, and documents both options. `references/korean-line-break.md` gives a rule per role (headings `keep-all` + `text-wrap: balance`, body `keep-all` + `text-wrap: pretty`, no `keep-all` in narrow cells, `overflow-wrap: anywhere` for code and URLs, never `break-all`), and Phase 6-4 measures at 360, 390, 768 and 1280 px. Second, for multi-screen mobile apps where users create or book something, Aphrodite reads `references/korean-mobile-app.md` at fixed phases. It adapts the rules of vmc-inner-circle/k-style-ui-ux v0.18.1 (MIT): a flow loop per object (create, view, edit, and a result screen at the end), person cards whose questions set each screen's order, one scenario-facts table that every screen quotes, 7 home, 6 detail and 6 list archetypes chosen by the first-viewport protagonist (classified from 296 screens of 37 Korean apps and 57 mobile sites), Korean app rules for bottom buttons, button wording, badges and selection states, market conventions followed only when two or more apps share them, and a P0/P1 checklist. The Experience Contract gains optional `## Object Flows` and `## Scenario Facts` sections, and the validator fails a flow that ends without a result screen (its last column is the object's own view or create screen, or `n/a`). The plugin's scripts, brand palettes and image search were not brought in; its image search scrapes Bing results and allows copyrighted photos. Third, session-start recovery no longer rewrites unchanged files. It used to rewrite all 72 Codex conversation files and the index on every start and compaction, changing their modified time with identical bytes. It now writes a day file only when its bytes differ, and both recovery scripts skip the index when its JSON value is unchanged.

**v7.5.6:** Two changes. When Mnemo recovers missed user inputs from sessions before 2026-10-12, which have no record marker, it decides by text whether an input is already in that day's conversation file. That check required exactly one blank line after the `User` heading, but older hooks sometimes wrote more, so an input already in the log looked missing and a full-period run (`--all`) would have saved it a second time. It now compares whole User records, ignoring spaces and line breaks; a message that only matches the start of another record still counts as new. On this repository the full-period dry run now writes 0 inputs. Second, the optional Chrome DevTools and GitHub MCP configs are removed. The `install-mcp` scripts no longer list them or install them by name, and `--all` no longer adds Chrome DevTools. GitHub MCP is also gone from the setup guides and the smart-setup recommendations, so Context7 is the only optional MCP. Existing registrations are not touched, and the full uninstall still removes an old `chrome-devtools` registration.

**v7.5.5:** Fixed Claude Code messages typed while an answer was still running never reaching the conversation log. Since v7.0.5 the prompt hook dropped any input whose `prompt_id` matched the previous one without comparing the text, and these messages most likely arrive with the running turn's `prompt_id` (an inference: the official docs don't say when a queued message triggers the hook). Sessions since then lost 8 of 9 such messages, while earlier sessions on the same Claude Code version saved all 15. The session-start recovery that was meant to cover this restored only answer text and never found transcripts under `CLAUDE_CONFIG_DIR` (for example a TermSnap account folder), so nothing showed the loss. Now the Stop hook reads the transcript since the last answer and saves any human input it missed, before the answer and at the time it was sent. Session-start recovery reads both `CLAUDE_CONFIG_DIR` and `~/.claude` and fills in missed user inputs. It restores only each turn's final answer: progress notes between tool calls are skipped, and an unfinished turn in a transcript written in the last 10 minutes is left for the next run. When a save hook gets no input, it now logs to `.claude/mnemo-errors.log` instead of exiting silently. Automatic recovery covers the last 7 days; for older gaps run `skills/mnemo/scripts/reconcile_conversations.py --project-root <project> --days <n>`. Saving in the other CLIs is unchanged.

**v7.5.4:** The repository is no longer a Claude Code plugin marketplace. `.claude-plugin/marketplace.json` and `plugin.json` are removed, along with `scripts/build_plugins.py`, which only read them. The plugin route installed a different product: it loaded all 103 public skills as active `/skill-olympus:<name>` commands, while the installer activates only the entry-point skills and keeps the other 78 as source-only modules, and it brought no Mnemo hooks, MCP servers or rules. `install.bat` / `install.sh` is now the only install path. If you added this repository with `/plugin marketplace add`, the copy already on your machine keeps working but gets no further updates; remove it in `/plugin` and run the installer instead. `VERSION` is now the only version source (`scripts/bump_version.py`), and a test checks that it matches the newest CHANGELOG release.

**v7.5.3:** Two Mnemo fixes. On Windows, a save could fail with `EPERM` when it replaced a state file (for example `.grok-events.json`) while another Mnemo process was checking that file. With four test runs in parallel, the Grok concurrent-save test failed 9 of 120 times. The content was already queued and was written by the next save, but the hook ended with an error. The replacement now waits briefly and retries, and the same run failed 0 of 120 times. Second, when Claude Code uses `CLAUDE_CONFIG_DIR` (for example a TermSnap account folder), the installer updates that folder's `CLAUDE.md` only when `mnemo install.js --check` fails, and the check looked only for the rules block markers. A release that changed only the rules template therefore left the old rules there. The check now compares the block with the template, so the next install updates it, and your own text outside the block is kept. The tests also no longer write to the real Claude and Devin settings when `CLAUDE_CONFIG_DIR` or `APPDATA` is set.

**v7.5.2:** Fixed occasional Mnemo save failures on Windows when several saves run at once. While another process is deleting or renaming a pending file or lock folder, Windows can report `EBADF` or `EPERM` instead of "not found", and the storage check rejected the project root. In a test with 13 concurrent saves, 5 of 60 rounds (about 8%) hit this failure, and because it happened before the pending file was written, the failed turn was not queued for retry. The check now waits briefly and looks again, and still rejects an entry that stays unreadable. The fix applies to all five CLI adapters.

**v7.5.1:** The humanizer skill now ships the MIT license notices of the two projects it adapts, [blader/humanizer](https://github.com/blader/humanizer) and [im-not-ai](https://github.com/epoko77-ai/im-not-ai), as `LICENSE.upstream-humanizer` and `LICENSE.upstream-im-not-ai`. The files are unchanged from upstream and are installed with the skill. Skill rules are unchanged.

**v7.5.0:** The humanizer's Korean module now follows [im-not-ai](https://github.com/epoko77-ai/im-not-ai) `b37e020`. It lists 84 patterns, including the strongest measured signal, the "A가 아니라 B" (not A but B) construction. Hedges and obligations keep their mood: a repeated form is varied or moved rather than turned into an assertion or a suggestion, and medical, legal, policy and negotiation text keeps its hedges. Expressions that people use more often than AI are changed only where they cluster. Self-checks compare counts of hedges, obligation markers and connective commas, and confirm that content anchors (facts, figures and names that must survive) remain. Examples that contradicted these rules were rewritten. Upstream scripts and multi-agent routing were not ported, and rewrite quality has not been measured against the upstream corpus.

**v7.4.3:** Planning leads with evidence, a recommendation and tradeoffs, reusing answers across phases and resumes. Argos and Minos use the shared root-cause debugging procedure within existing repair limits; Zeus preserves their final grades, exploratory QA failures and spent budgets, and checks legacy-state recovery before resuming. Chronos distinguishes `Complete`, `Blocked` and `Exhausted`. Reviews and worker handoffs retain their original scope and baseline, while autoresearch rejects unsupported changes and contaminated evaluation results. See the [workflow improvements](docs/research/2026-10-28-superpowers-olympus-improvements.md) and [planning and resume validation](docs/research/2026-10-28-olympus-proposal-first-improvements.md) for checks and limits. Shorter interviews and full product-pipeline execution across all CLIs have not been demonstrated.

**v7.4.2:** Context7 is optional. The integrated installers register only Playwright by default for Claude, Codex and Antigravity; Grok shares the Claude surface. Existing Context7 registrations, explicit installation and the standalone MCP scripts' `--all` option remain available. Zephermine's section template now checks project dependency versions, existing code and the matching official documentation first, without requiring Context7. Setup guides and resource recommendations follow the same policy. Validation: 53 installer, policy, portable-frontmatter and module-routing checks passed. See the [MCP setup guide](mcp-configs/README.md).

**v7.4.1:** Poseidon and Daedalus keep the main agent responsible for task allocation, dependencies, verification and final integration, while workers implement and run related tests. Tasks follow coherent responsibilities instead of fixed worker or file counts. Related fixes and retests stay with the same worker; dependent work uses one worker or sequential assignments. Direct implementation by the main agent remains a fallback for unavailable or failed delegation. Zeus follows the same contract, including loading the common PM instructions before any optional MCP path. Wave state updates belong to the lead, and review and tripwire gates remain required. Validation covered 73 regression checks, five skill-format checks and independent allocation scenarios; product quality, speed and cost gains have not been measured. See the [workflow guide](docs/workflow-guide.md).

**v7.4.0:** Poseidon and Daedalus now classify failures before retrying. Clear implementation defects get direct fixes; evidence of missing context, poor task decomposition or tool ordering can trigger a bounded comparison within the existing retry budget. The shared policy preserves the selected execution engine and records task recovery separately from evidence that the execution strategy improved. A successful retry with different inputs remains `recovered + unverified`. Mnemo retains the evidence and applicability conditions at handoff; this adds skill instructions, not a new runtime engine.

Minos chooses whether to fix implementation or tests against the current requirements and specification. Zephermine preserves unvalidated demand assumptions and carries reproducible AI evaluation criteria into section acceptance checks; Argos checks that evidence. Daedalus uses the existing contract and tests for small changes that leave the flow unchanged. Targeted regression checks passed 56/56, and two execution-adjustment scenarios ran three times, including the installed Codex catalog path. General quality, speed and cost gains have not been established. See the [execution adjustment validation](docs/research/2026-10-22-execution-adjustment-validation.md) and [Builder workflow comparison](docs/research/2026-10-22-builder-workflow-implementation-validation.md).

**v7.3.0:** Zephermine plans now set tripwires: conditions, fixed while the decision is made, for when to look at it again. Under `## 전략 선택`, a plan names objective metrics with where each is measured and when it is judged (during the build or after launch), then the early signal, the condition to keep going, the threshold to revise and the condition to review stopping. Every number is marked either as verified, with its source, or as an assumption, with how and when it will be checked; a threshold picked from a measured baseline is still an assumption. The riskiest assumption becomes a section with no dependencies, so it is judged in the first Wave. The build harnesses judge at their own boundaries: Poseidon (`/agent-team`) after each Wave's code review and before the next Wave starts, Daedalus (`workpm`) right after the risky-assumption task and before its process check, and Chronos every cycle, parking the remaining issues as product decisions once a revise or stop line is reached. Zeus does not stop; it records the hit in its decision ledger and puts any stop review at the top of its report. The leader assigns the stage, the named owner decides, and a stage already reached is never erased by moving the line afterwards. Safety and legal metrics are switched off at once instead of waiting for review. Athena attaches the same format to GO and CONDITIONAL GO verdicts. In blind audits, workers who saw only the guide caught every defect planted in sample execution logs, including a baseline lowered after the result was in. 272 Node tests passed.

**v7.2.1:** Aphrodite's font-loading guidance no longer trusts `document.fonts.check()`. The call returns `true` for a family name that no `@font-face` declares, even while the text falls back, which is how the Pretendard mistake fixed in v7.2.0 passed review; computed `font-family` only echoes the declaration. The `DESIGN.md` guide and the `ui-ux-auditor` typography check now say to copy the family name from the loaded CSS (`'Pretendard Variable'` for the jsDelivr variable build, `Pretendard` for the static build, `'Pretendard GOV'` for GOV) and to judge loading with `document.fonts.load()` plus a render-width comparison; the guide includes a snippet you can run as is. In a blind run, a worker who saw only the revised text caught a planted defect and exposed a false positive in the first snippet: a heading stack with a Latin font first reported the font as applied under a wrong name. The snippet now measures an unspaced sentence at the real weight against the stack without the checked font. Run verbatim, it loads 5 faces for the right name and 0 for the wrong one. 265 Node tests passed.

**v7.2.0:** `/video-maker` gains brief types and a Capture stage. `narrated` stays the default, `motion-short` makes an unnarrated clip of about ten seconds with Voice and Captions skipped, and `app-promo` records real screens before the script: launch films are built from captured pages, and app demos from a deterministic replay with a virtual camera added afterwards. If capture fails, the run stops instead of drawing a fake UI. Korean narration gets safe defaults: Kokoro (no Korean voice) is not used, Typecast returns word and character timestamps, Gemini TTS is a new provider, and a known TTS script is force-aligned before any free transcription. Render QA now measures frozen frames and loudness and records a hash for every generated or captured asset. The HeyGen HyperFrames bundle reference follows v0.8.168, which moved the storyboard and script formats and needs `HYPERFRAMES_SKIP_SKILLS=1` on CLI runs. Aphrodite's `frontend-design` module adds a `corporate-trust` style recipe, a conditional candidate for regulated, B2B and procurement audiences that have real figures or certifications. Trust-first screens may use a system font stack or a 500–600 weight Pretendard display when `DESIGN.md` records the reason, and the Trust & Authority style trades pulsing metrics for near-zero motion. Recipe font stacks now name `Pretendard Variable` (36 stacks in 10 recipes), the only family the jsDelivr variable CSS declares; before, Korean text silently fell back to the system Gothic (the same sentence measured 446.8 px instead of 389.3 px), and a new contract test catches the mistake. 265 Node tests passed.

**v7.1.1:** Mnemo Doctor and recall now read memory through one shared rule for metadata lines and entry names, fixing false alarms and misses reported from a 467-entry project. Bold headers such as `- **Date**:` no longer split an entry into its subsections, and legacy `### NNN-slug` heading links resolve in the Doctor exactly as recall opens them. Replacement reasons written a few lines below the status line are found. `depends-on` links to entries that do not exist are counted, and a `CURRENT` entry that still depends on an entry it fully replaced is named. Entry files saved with a UTF-8 BOM, which both tools skipped, are read again. Size checks ignore derived dot-files and backup folders, and `--fix`/`--promote-structure` back up the original bytes and keep CRLF line endings. Korean field names are reported, not accepted, because recall and the other CLIs read only the standard names. All five CLIs receive the fix through the shared Mnemo scripts. 260 Python checks passed; on the reporting project, unresolved lifecycle targets fell from 13 to 0 and reasonless replacements from 16 to 0.

**v7.1.0:** Codex-Mnemo adds read-only PM-to-worker history lookup. It finds direct and nested subagents by the PM's exact session ID and returns their messages, tool calls, results and reports with source line numbers. User-created `/fork` conversations are now saved; inherited parent turns remain excluded from recovery. This tracing feature is Codex-only. The shared conversation-saving fixes from v7.0.5 remain available across Claude Code, Codex, Grok, Antigravity and Devin. Storage, recovery, tracing, packaging and policy checks passed (74); installed-hook execution and real worker-history lookup were also verified.

**v7.0.5:** Mnemo fixes conversation omissions across five CLIs. Codex keeps every actual user input, including steering messages, and Claude/Grok retain short answers such as `OK`. Claude preserves identical new prompts and records UUIDs only after a successful write; Antigravity stores every unrecorded user input before the latest answer. A shared writer retains failed content, rolls back partial appends and retries on the next event. Devin also keeps delayed-answer queries within the previous prompt's database row range. Windows concurrent deletion checks retain external-link protection, and installed adapter packages include current reinstall scripts. Windows tests (250), installed-adapter tests (24) and real Claude/Grok/agy/Devin `OK` capture passed. Bash stdin handling, opt-out verification pipes and release-file staging instructions are also fixed.

**v7.0.4:** On Windows, the Claude Code Stop hook no longer wipes the Codex sections of the shared conversation index. `conversations/.mnemo-index.json` holds a `claude` section written by the Claude hooks and `codex`/`codex_aborted` sections written by the Codex reconcile tool, but the PowerShell Stop hook rewrote the file with only `version` and `claude` after every answer. It now updates `claude` and keeps every other section as it is. If it can't read the index, it logs `index-read` to `.claude/mnemo-errors.log` and leaves the file alone instead of replacing it with an empty one; the answer is still saved. The Bash hook and the reconcile tools already kept the other sections. No conversation records were lost: Codex sections dropped earlier are rebuilt from the conversation files the next time the Codex reconcile tool runs.

**v7.0.3:** Codex Mnemo no longer saves subagent turns as your conversation. Codex runs the `notify` hook when a subagent finishes a turn too, and nothing in that input marks a subagent. `save-turn` therefore stored subagent reports as turns. When `input-messages` was empty it took the user text from the newest session in the folder, which was often a subagent session whose only user message is the full AGENTS.md instructions. `save-turn` now opens the session file named by the notify `thread-id` and skips the turn when its `session_meta` marks a subagent, using the same rule as the reconcile tool. For those turns it also skips observations and the Chronos continue loop, so a subagent finishing can't start a `resume` while the parent turn is still running. The changed-file checks still run. Injected messages (AGENTS.md, `<environment_context>` and similar) are no longer saved as user text, and the Windows fallback reads the turn's own session. Turns with no session file, such as `codex exec` runs that keep no session, are saved as before. Records saved earlier stay until reconcile removes them. To see what a full run would change, use `reconcile_codex_conversations.py --all --staging-dir <folder>`; `--dry-run` skips the merge and always reports zero removals.

**v7.0.2:** The Claude Code Mnemo hooks no longer drop the final answer or record machine-injected turns. The Stop hook now saves the `last_assistant_message` that Claude Code passes in, so a hook that runs before the transcript has flushed the final answer no longer stores an earlier progress note in its place; older CLIs without that field still read the transcript. The UserPromptSubmit hook skips turns whose `source` is `system` and `<task-notification>` task notifications; prompts you type and prompts re-entered by `/loop` or scheduled tasks are still saved. Other CLIs are unchanged: Codex and Grok already take the last answer from their hook input, and Antigravity's Stop input carries no answer text, so it keeps reading the transcript.

**v7.0.1:** The `release-notes` skill no longer runs `git add -A` before the release commit, so unrelated edits and untracked files (build output, archives, local settings) stay out of it. It stages `CHANGELOG.md` and the version files it updated and commits them with a pathspec, which also keeps anything already staged for other paths out of the commit. Annotated tags now use `--cleanup=verbatim`, so the CHANGELOG's `###` section headings stay in the tag message instead of being stripped as comments.

**v7.0.0:** Custom agents no longer ship. The 33 standalone reference agents and the two skill-owned compatibility prompts (`chronos-worker`, `gotcha-analyzer`) are removed together with the agent install pipeline: native subagents handle delegation and skills own their procedures. Mermaid state-diagram syntax, which only an agent carried, moved into the `mermaid-diagrams` skill. **Breaking:** `--include-source-only-agents` and the other agent flags are accepted but ignored. Installs move agent files named like any agent Olympus ever shipped (for example `~/.claude/agents/architect.md`) to a timestamped backup folder and delete the generated `AGENTS-CATALOG.md` and agent sync manifests; Codex and Antigravity copies you edited are preserved instead of deleted.

**v6.21.1:** Removed the unused `ai-ml` agent source. Since custom agents became source-only it was never installed or read by any skill, and its Gemini example still taught the retired `google.generativeai` SDK. For LLM API work, follow the project's SDK and the provider's official docs: the built-in `claude-api` skill in Claude Code, `openai-docs` in Codex, and context7 for other libraries. Agent sources are now 35 (33 top-level + 2 skill-owned); none are registered by default.

**v6.21.0:** Aphrodite now measures motion under real browser input when creating, adapting, or replicating a website. Its motion engineering guide covers engine selection, frame timing, physical response, and reference measurement. A Playwright helper records input and state on the same timeline and checks each scene's response, intermediate states, and settling. Missing criteria remain `UNVERIFIED`; numeric checks accompany visual, mobile, and reduced-motion review. See the [guide](skills/design-plan/references/web-motion-engineering.md) and [motion-web assessment](docs/research/2026-10-06-motion-web-assessment.md).

**v6.20.0:** Carry what worked into the next project. `/recipe` harvests something you built well — a UI piece, a backend flow, an MCP tool, an infra script — as a recipe: `recipe.md`, the explanation an LLM reads to rebuild it (what people call `llm.md`: when to use it, the contract, the decisions and the traps), plus a sample that runs on its own. Recipes live in a private library outside this repository and your projects (`CODE_RECIPES_DIR`, default `~/code-recipes`). Harvesting strips the source project (brand values, real APIs, secrets, personal data), asks only whether the code may be reused, runs the sample, and can have a worker with no context rebuild it to prove the recipe is enough. Aphrodite, frontend-design, Zephermine sections and Daedalus look recipes up and reference them as `recipe: <id>@<version>` instead of copying them.

**v6.19.0:** Programs are now designed to be driven by an LLM as well as by people. Zephermine writes a separate `mcp-spec.md` (Step 17A) for web, server and local programs alike: what an agent will be asked to do (starting from what it actually knows — an email, not an id), which functions open as MCP tools (closed by default), and for each tool its risk annotations, call limits, audit trail and error text the model can act on. Tools wrap the REST endpoints by reference instead of copying their schemas; local programs without REST wrap the same internal commands the UI calls, never the database directly. `api-spec.md` stays the HTTP contract and gains a `MCP Tool` column. Daedalus applies the same MCP conventions without a spec, and Argos audits implemented tools against the spec (Phase 3A).

**v6.17.0:** Design and build now share named promises. Zephermine gives every section's acceptance criterion a stable ID (`AC-NN-k`) with an observable behaviour, a trace and a verification, collects them into `checklist.md`, and checks that every problem has an AC, every AC can be verified, and no two AC contradict. Poseidon, Daedalus and Chronos record progress in one `checklist-status.md` ledger (`proved` needs executed evidence; done means every row is `proved`), Argos re-runs that evidence (Phase 4A) and Clio counts unmet AC as a NO-GO blocker. `api-spec.md` now starts from what each screen shows and does, every list endpoint is paginated, errors use one coded format, and list filter/sort columns are backfilled into the index plan. Poseidon's ownership check compares against a start-of-run baseline instead of `HEAD~N`, and autoresearch judges the final skill on holdout inputs it never optimised against. Six custom agents that duplicated same-name skills were removed (42 → 36 agent sources).

**v6.14.1:** Hooks and the health check no longer mistake a name for a working Python. On Windows, `python` and `python3` can be Store aliases that exist on PATH but fail to run; macOS ships only `python3`. The anchor-rebuild and API-validation hooks now use the first of `python`, `py`, `python3` that actually runs, so they no longer skip the rebuild or report false syntax errors, and project roots with spaces work. `install.js --check` tells you how to install Python or turn the aliases off, and agents report the handoff tools as unavailable only when all three fail.

**v6.14.0:** In projects with a TermSnap component map (`codemap/component-map.json`), `create_handoff.py` adds a `Component map:` line that reads TermSnap's `codemap/components/owners.json` and reports this session's files that have no owning component, files that need the map regenerated, and map errors. `validate_handoff.py` warns when those findings carry neither `→ 배정함:` (assigned) nor `→ 보류:` (deferred). Projects without a map get no line. The skill only reads the contract; it never edits the map or re-implements TermSnap's source rules. This release also stops record paths under dot folders (`.github/…`) from losing their leading dot, which had dropped them from Files Modified and anchor lookups.

**v6.13.0:** Mnemo tag lines now carry `learned:NNN` and `gotcha:NNN` alongside `arch:NNN`, and `validate_handoff.py` warns when a memory entry the *current session* touched never reached its tag line, or was written as `arch-057` instead of the colon form. The session comes from the handoff's `session <uuid>` evidence, so other sessions on the same day are not blamed.

**v6.12.0:** Mnemo now bundles its own session-learning and project-skill improvement procedures for standalone installation across Claude Code, Codex, Antigravity, and Grok. Handoffs use explicitly supplied request evidence instead of guessing the session origin.

See [CHANGELOG.md](CHANGELOG.md) and [GitHub Releases](https://github.com/Dannykkh/skill-olympus/releases) for the complete history.

---

## Choose a workflow

Start with the outcome you want. Every workflow works independently; Zeus composes the delivery path
without silently adding the optional business, CEO, or documentation stages.

| I want to… | Start with | Result |
|---|---|---|
| Build a product from one sentence | `/zeus` | Planned, implemented, inspected, tested project plus an evidence report |
| Decide whether an idea is worth building | `/hermes` → `/athena` | Business case followed by a Go/No-Go and scope verdict |
| Turn an unclear feature into an implementation-ready plan | `/zephermine` | Spec, plan, schema, API contract, role-laned flows, RBAC matrix, and QA scenarios |
| Implement an existing plan in dependency-safe waves | `/agent-team` or `/poseidon` | Native-worker implementation plus an integration gate |
| Start coding without a prior spec | `/agent-team "add CSV export"` (free mode) | Researched proposal, implementation, and verification log |
| Design or redesign a real interface | `/aphrodite` | Rendered wireframes and decision checks before visual directions, then `DESIGN.md` and implementation |
| Verify code against the plan | `/argos` | Evidence-linked construction inspection report |
| Design, build, or check a REST API or MCP server on its own | `/iris` | `api-spec.md`/`mcp-spec.md` (new or reverse-engineered from code), the implementation with tests, and a spec-vs-code check with real calls; MCP tools are defined one by one, with Code Mode only for very large APIs |
| Build or audit a TermSnap component map in a project with `codemap/` | `/atlas` | `codemap/component-map.json` with responsibilities and related changes. Atlas [shares file reviews with Mnemo handoffs](skills/mnemo/references/component-map.md#아틀라스와-확인-기록-공유) and assigns only unreviewed or changed files |
| Review security controls separately | `/aegis`, `$aegis login permissions` (Codex), `/aegis operations` | Compares existing evidence with expected protections and reports gaps and next steps without changing files |
| Compare a feature’s rules across entry points | `/consistency-audit session resume` | A read-only report of conflicting results and duplicated rules, with the inputs and source locations that show them |
| Make browser and API tests pass | `/minos` | Playwright tests and bounded repair cycles |
| Keep fixing until a measurable condition is met | `/chronos` | Resumable audit log, verified fixes, or an honest blocker brief |
| Close the project and write the docs | `/clio` | GO/NO-GO, diagrams, PRD, technical guide, and user manual |
| Reuse something you built well in a new project | `/recipe` | A recipe (`recipe.md` + runnable sample) in your private library, rebuilt by reference |

---

<details>
<summary><strong>Detailed inputs and outputs for each primary workflow</strong></summary>

## How the Gods Work — Practical Guide

> The myth above is the flavor. Here is the plain version: what each god is *for* (which work it handles), how you *call* it, and what *files* you get back. Every god works standalone; chained in order, they form the pipeline.

### Strategy & validation — before a line of code

**`/hermes` — Business case (Wayfinder)**
- **When:** validating whether an idea is worth building — demand, market, money.
- **Use:** `/hermes` (aliases: 헤르메스, 사업성)
- **Process:** demand validation → BMC → TAM/SAM/SOM → revenue & pricing → GTM → North Star → cohort. Generates 2-3 scored business-model candidates before committing to one.
- **Output:** `docs/hermes/{project}.md` (analysis + Mermaid) + a domain-term seed Zephermine reuses.
- **Next:** `/athena` to pressure-test, or `/zephermine` to design.

**`/athena` — CEO challenge (Strategist)**
- **When:** deciding *should this be built at all?* before committing resources.
- **Use:** `/athena` (aliases: 아테나, ceo) — auto-reads `docs/hermes/*.md` if present.
- **Process:** demand confidence → moat → scope mode → ROI → verdict.
- **Output:** `docs/athena/{project}.md` — GO / CONDITIONAL GO / NO-GO + scope recommendation (Reduce / Expand / Pivot / Kill).
- **Next:** `/zephermine` if GO.

### Design — turn intent into a buildable spec

**`/zephermine` — Deep design (Architect)**
- **When:** a feature/product needs a thorough spec before implementation.
- **Use:** `/zephermine [spec-path]` (aliases: 젭마인, 제퍼마인)
- **Process:** 26-step pipeline — research → recommendations and focused clarification → spec synthesis (incl. the Role Inventory that fixes every downstream role ID) → 6-expert team review → strategy-candidate scoring (ToT) → plan → DB schema / API spec / flow diagrams → section split → operation & QA scenarios → role-name consistency check.
- **Output:** `docs/plan/<feature>/` → `spec.md`, `plan.md`, `db-schema.md`, `api-spec.md`, `mcp-spec.md`, `flow-diagrams/`, `sections/`, `operation-scenarios.md`, `qa-scenarios.md`, `checklist.md`.
- **Role interview:** step 6 builds on research and existing answers to identify who signs in, their work and prohibited actions, then recommends shared or separate screens. Only unresolved internal facts or scope choices become critical questions; agreed decisions are not asked again. Role defaults are marked `[inferred]` and follow the [interview protocol](skills/zephermine/references/interview-protocol.md).
- **Roles:** the Role Inventory in `spec.md` is the single source of role IDs. `api-spec.md` lists allowed roles per endpoint, `flow-diagrams/` splits role lanes with permission-denial paths, and `operation-scenarios.md` carries the RBAC matrix (role x resource x CRUD) plus denial behaviour. Single-role or unauthenticated projects record `NOT APPLICABLE: single role` and skip all of it.
- **Acceptance checklist:** every section's Acceptance Criteria carry a stable ID (`AC-NN-k`), an observable behaviour, a trace (problem, screen, endpoint, role) and a verification (test, QA case, command). Step 22A collects them into `checklist.md` — the contract between design and build — and the final check verifies every problem has an AC and every AC can be verified. Poseidon and Chronos record progress in the shared `checklist-status.md` ledger (`proved`/`weak`/`missing`/`contradicted`, evidence required for `proved`); Argos re-checks the evidence and Clio counts unmet AC as a NO-GO blocker.
- **API contracts** start with what each screen shows, which actions it supports and how users filter and sort results. Zephermine combines those requirements with database operations to define endpoints in `api-spec.md`. Lists use `page`/`size` and `total` by default, while feeds use cursors. The contract sets page size limits and allowed sort fields, records indexes for filters and sorting in `db-schema.md`, and uses `{ "error": CODE, "message", "details" }` for errors.
- **[Totals and query limits](skills/zephermine/references/api-spec-guide.md)** link each displayed metric to a response field, a calculation, access rules and a time window. Section acceptance criteria specify expected values across page and filter changes and how to verify limits at the data source. The final review checks that the API covers each screen’s requirements.
- **MCP contract:** `mcp-spec.md` is written for web, server and local programs (libraries and static sites record why not). It starts from an agent-task table built on what the agent knows (an email, a shop name, a date — not an id), then fixes the server (transport, process, server instructions, auth, call limits, audit) and defines each tool: what it wraps (a REST endpoint by name, or for local programs the internal command the UI also calls), allowed roles no wider than the wrapped target, MCP annotations, per-tool limits and duplicate guards for outbound sends, and model-facing error text. Exposure is off by default; turning a tool on or lowering its risk needs user confirmation.
- **Diagrams:** `flowchart` always; `stateDiagram-v2` when an entity has 3+ state transitions; `sequenceDiagram` when the ecosystem map has external systems.
- **Modules and harness:** sections are split by feature, not by layer, so one feature owns its data, API, screen and tests and can be opened and fixed on its own. Layer splits (`api-layer`, `frontend`) scatter a feature and are rejected unless an existing codebase forces them. Each section declares a Module Contract — Provides, Consumes, Owns, Composition Point — and `sections/index.md` records the runtime harness: the existing router / DI container / plugin registry the modules register into. Empty Provides means the section is internal work and gets merged; overlapping Owns means a parallel-build conflict and gets raised to the shared foundation.
- **Domain wording:** questions are asked in the industry's own vocabulary, not system terms — "does the support agent see the same coupon screen minus the issue button?" rather than "shared screen with permission variance?". Vocabulary comes from the user's own wording first, then research, then the global domain dictionary (read-only).
- **Next:** `/agent-team` (build) or `/argos` (inspect).

**`/aphrodite` — Design system (Beauty)**
- **When:** a UI project needs an intentional experience, benchmark interpretation, and consistent implementation before the frontend build.
- **Use:** `/aphrodite` (aliases: 아프로디테)
- **Process:** source-mode routing and exact Codex Product Design availability check (recommend once only when confirmed; UNKNOWN stays local) → benchmark evidence and Product Facts/Content Integrity/Asset Provenance → Experience Contract draft → rendered grayscale wireframes on desktop and mobile → check hierarchy, structure, flow, consistency, and clarity → explore 3 visual directions → refine the contract and `DESIGN.md` → implementation or same-contract adapter comparison → rendered UX/accessibility/performance gates. A visual candidate that changes the primary action or information order returns to the wireframe check.
- **Output:** rendered wireframes and a layout blueprint with decision evidence, Experience Contract, `DESIGN.md` (visual tokens), benchmark evidence, and the frontend build. Text and actions stay readable in the wireframe; only media uses placeholders. Separate images for every UI element are unnecessary.
- **Example:** [mobile coffee flow](docs/design-refs/2026-09-29-wireframe-coffee-mobile.png), [desktop home](docs/design-refs/2026-09-29-wireframe-coffee-desktop.png), and [decision record](docs/design-refs/2026-09-29-layout-coffee-demo.md).
- **Decision layers:** Aphrodite first judges which decision a request touches (strategy, scope, structure, skeleton, surface) and reads only that layer in detail. A root `PRODUCT.md` (60 lines max) holds who the product is for, the first task, and what it will not build, each labeled 사용자 (user) / AI 권장 (AI-recommended) / 미결 (open); every CLI reads it with `DESIGN.md` before UI work. A request for something upstream already excluded stops before wireframes with one decision for you. `/aphrodite <planning_dir>` takes a Zephermine plan folder as the source.
- **Per-role screens:** when a Zephermine plan is present, Aphrodite reads its Role Inventory and RBAC matrix instead of inventing role names. Roles marked "shared screen" get a role-variant grid (element x role, valued visible / hidden / disabled / read-only); roles marked "separate screen" get their own layout blueprint. Hidden and disabled are kept distinct — hidden conceals that the permission exists, disabled admits it and blocks. The contract validator requires the variant grid whenever roles are declared.
- **Web motion:** For motion-led scenes, prototype the core interaction, measure references under real input, and verify scene-specific response, intermediate states, and settling. CSS/DOM, existing Motion/GSAP, and Canvas/WebGL are selected by need; numeric checks accompany visual critique and reduced-motion checks. See the [motion engineering reference](skills/design-plan/references/web-motion-engineering.md).
- **Korean screens:** With Korean text, `scripts/wrapcheck.mjs` measures split words, overflow and 200% text size in a real browser before and after fixes ([line-break rules](skills/design-plan/references/korean-line-break.md)). For multi-screen mobile apps where users create or book something, Aphrodite applies flow loops, person cards, a scenario-facts table, screen archetypes and Korean app conventions, and the contract validator rejects a flow with no result screen ([mobile app rules](skills/design-plan/references/korean-mobile-app.md)).
- **Boundary:** Aphrodite owns experience structure, visual behavior, responsive transformations, states, and quality gates. API wiring, persistent state, and business logic remain with `/agent-team`.
- **Next:** Aphrodite directly loads its source-only `frontend-design` and audit modules; use `--product-design` to prefer the installed Codex prototype adapter or `--stitch` for Stitch, then `/agent-team` for application logic.

### Build — write the code

**`/agent-team` (`/poseidon`) — Parallel build (Sea Lord)**
- **When:** a spec with `sections/` exists and you want parallel implementation.
- **Use:** `/agent-team <planning_dir>` (aliases: 포세이돈)
- **Process:** dependency graph → wave grouping → teammates build in waves → mandatory post-merge integration gate (build + full test suite + one E2E). Progress against the design's `checklist.md` goes into the `checklist-status.md` ledger (every AC `proved` with executed evidence), and file ownership is checked against a start-of-run baseline.
- **Output:** implemented code + verification report + `checklist-status.md`; the integration gate is the sole completion authority (code-existence checks are pre-checks only).
- **Next:** `/argos`, `/minos`.

**`/agent-team "<request>"` — Build without a spec (free mode)**
- **When:** no design exists and you want to go straight to implementation.
- **Use:** `/agent-team "add CSV export"`. Poseidon took over the former Daedalus (`workpm`), so asking for Daedalus by name reaches it too.
- **Process:** research → a recommended plan, with alternatives only when a real design choice is open → completion criteria, flow diagram and impact check → waves → verify (tests/lint, bounded retries). Small, well-scoped changes skip the diagram and proposal. API work follows zephermine's list and error conventions (paginated lists, size cap, sort allow-list, one coded error format) even without a spec, and the review checks them along with N+1 queries and filter/sort indexes. MCP work follows the `mcp-spec-guide.md` conventions the same way. See the [direct build guide](skills/zephermine/references/direct-build-guide.md).
- **Output:** working code + decision/activity log.
- **Next:** `/argos`, `/minos`.

Poseidon can adjust task context, decomposition, or tool order when execution evidence
points to a workflow problem. It uses the shared [execution adjustment contract](skills/zephermine/references/execution-adjustment.md)
within the existing retry budget. Task recovery and evidence that a strategy improved are recorded
separately; normal implementation defects still use direct fixes. Mnemo later retains the evidence
and applicability conditions.

### Verify — prove it works

**`/argos` — Construction inspection (Watchman)**
- **When:** after build — confirm the code matches the design artifacts.
- **Use:** `/argos [planning_dir]` (aliases: 아르고스, 감리)
- **Process:** static analysis → runtime checks → API and MCP spec matching → QA and acceptance checks → flow and security checks → permitted repairs → separate final recheck of the selected scope.
- **Output:** `<planning_dir>/verify-report.md`.
- **Next:** review remaining findings and use `/minos` for additional E2E testing when needed.

**`/minos` — E2E test loop (Judge)**
- **When:** you need real browser/E2E tests that actually pass, not "looks done".
- **Use:** `/minos` (aliases: 미노스)
- **Process:** scenarios (from `qa-scenarios.md` or auto-generated) → Playwright code → run → fix-until-pass → browser-exploration QA.
- **Output:** `tests/e2e/{feature}.spec.ts` + `tests/api/{feature}-api.spec.ts` + pass results.
- **Next:** `/clio`.

### Deliver — write it down

**`/clio` — Closer + docs (Chronicler)**
- **When:** the work is done and you need a GO/NO-GO call plus deliverable docs.
- **Use:** `/clio` (aliases: 클리오; legacy `/closer`)
- **Process:** pipeline GO/NO-GO (reads argos/minos and the acceptance ledger + runs build/test; unmet AC block GO) → source-based flow extraction → PRD / technical / manual generation → doc fact-check gate.
- **Output:** `docs/clio/latest/` → `CHECKLIST.md`, `flow-diagrams/`, `PRD.md`, `TECHNICAL.md`, `USER-MANUAL.md`, `FINAL-REPORT.md`.
- **Next:** ship.

### Reuse — carry what worked forward

**`/recipe` — Recipe library**
- **When:** you built something well (a popup, an upload flow, an MCP tool wrapper, a CI script) and want the next project to start from it — or you want to check whether you already have one.
- **Use:** `/recipe harvest <file or folder>`, `/recipe find <words>`, `/recipe use <id>`, `/recipe list`, `/recipe where` (or say "make this a recipe", 레시피로 뽑아줘, llm.md로 추출).
- **Process:** pick proven work and confirm the reuse scope → strip the source project → write `recipe.md` (decisions and traps drawn from Mnemo memory) → run the sample and record the result → optional rebuild by a context-free worker (Claude, Codex, Antigravity, Grok or Devin) → `recipe-lib.js check` and `index`.
- **Output:** `~/code-recipes/<ui|backend|mcp|infra>/<id>/` with `recipe.md` and `sample/`, plus an `index.md` across recipes. Using a recipe rebuilds it in the project's own stack and conventions with a `recipe: <id>@<version>` marker.
- **Next:** when a project improves on a recipe, harvest it again to bump the version.

### Always running — orchestration, loop, memory

**`/zeus` — One command, the whole council (Sovereign)**
- **When:** you want a whole SaaS from one sentence, zero questions.
- **Use:** `/zeus "Build X. React + Spring Boot"` (aliases: 제우스)
- **Process:** seven phases: description parsing → zephermine → agent-team → argos → source-only docker-deploy → minos → final evidence report. Hermes, Athena, and Clio are not implicit Zeus phases. Decisions are automated and logged to a reversible Decision Ledger.
- **Output:** a running app + `docs/zeus/zeus-report.md` (SUCCESS requires proved evidence for planning, implementation, inspection, runtime setup, and tests).
- **Next:** review the Decision Ledger.

**`/chronos` — Tireless fix loop (Time)**
- **When:** "fix everything in X until tests pass" — autonomous and resumable.
- **Use:** `/chronos [scope] --completion-promise '...'` (aliases: 크로노스)
- **Process:** FIND → FIX → VERIFY (a real test run, not self-judgment) per cycle, priority-ordered, one issue per cycle; blocked issues are parked with an Owner Decision Brief, with a capability-escalation step before parking. When the scope has a `checklist.md`, its AC rows are the requirements and progress goes to the shared ledger.
- **Output:** fixes + `docs/chronos/chronos-log.md` audit log (the loop resumes from the log, not memory).
- **Next:** —

**`mnemo` — Cross-CLI memory (Keeper)**

**Project-skill improvement (v6.12.0).** At handoff, Mnemo reviews current-session lessons and failures, then records candidates only for confirmed project-local skills. A separate evaluation compares a bounded change against the original with held-out inputs and regression checks, recording accepted, rejected, deferred, or not-run outcomes. The current LLM supplies short judgments; no Jev API is required.

The four Mnemo adapters bundle these [dedicated procedures](skills/mnemo/references/self-improvement.md), so standalone installation does not require the shared `skill-evolve`, `autoresearch`, or `memory-distill` skills. Those shared skills remain available to their other callers. Run `install.bat` on Windows or `bash install.sh` on macOS/Linux to update the library; installation locations are listed above. Project instruction-block auto-initialization and doctor integration for improvement candidates are not implemented yet. Installed handoff tools have been tested on all four adapters; LLM improvement quality has not been measured.

- **When:** always — and whenever you ask "what did we do before?"
- **Use:** `mnemo` (aliases: 므네모); auto-saves every turn via hooks. Opt-out: `MNEMO_DISABLE=1` (version check: `OLYMPUS_UPDATE_CHECK_DISABLE=1`).
- **Process:** 3-layer memory across sessions and Claude/Codex/Antigravity/Grok, with Devin sharing Claude Mnemo; conversational recall; auto handoff near the context limit.
- **Output:** `MEMORY.md` (index, ≤100 lines) + `memory/<category>/NNN-slug.md` with an `index.md` per category (semantic, one file per entry) + `conversations/*.md` (episodic) + `docs/handoffs/*.md` (session boundary — the input port for memory).
- **Next:** when memory feels stale, run `mnemo_doctor.py --chart`; the workflow below says what runs when.

**Mnemo workflow — what runs when**

| When | What happens | Tool | Needs Python |
|------|--------------|------|--------------|
| Every turn (automatic) | Save the prompt, the reply, and tool observations; classify observations by error *shape*, not by the word "error"; rotate logs at 10 MB while preserving the distill baseline | hooks (PowerShell / bash) | no |
| When you ask about a past conversation | Search tags, titles, and bodies; return questions with their responses, linked decisions, and evidence within an output budget | `recall.py` (read-only) | yes |
| **Right after you edit a file (automatic)** | **"Which decisions rest on this file?" is delivered to the model as hook context, once per file per session.** No lookup is requested and none is typed — knowing which trunk you are on becomes reading, not judgement | `save-tool-use` (Claude, Grok) · `antigravity-hook` (Antigravity) | no |
| Before touching a file (manual) | The same question on demand, plus "when, why, and how did this file change?" from handoffs. "Nothing found" is a valid answer — it may be a new trunk | `build_anchor_index.py --file X`, `harvest_lineage.py --file X` | yes |
| When a decision crystallizes | The entry is born holding its evidence: `evidence:` (conversation file + turn time), `alternatives:` (what lost and why, and what would bring it back), `depends-on:`, `sources:`, `files:`. Written then, not later — the moment you know both the old and the new state is the only one | agent, by rule | no |
| End of session | The agent supplies the verified request and evidence with `--origin` and `--origin-source` (both required together); absent evidence stays TODO, and previous handoffs are linked only with `--continues-from`. The scaffold fills `Files Modified` from the observation log (only that session's when the origin evidence names `session <uuid>`), and offers the existing entries that rest on the files you touched as supersede candidates; it also rebuilds the anchor index for every CLI, and in projects with a TermSnap component map it reports this session's unowned files and the components the session touched; where TermSnap's codemap exists but no map has been written, it lists the files this session changed so the map can start from just that part ([authoring procedure](skills/mnemo/references/component-map.md)). Then validate: a supersede target that does not exist is a gate; decisions that never reached memory, and entries this session touched whose number never reached its tag line (`arch:NNN`, `learned:NNN`, `gotcha:NNN`, colon form only), and component-map items (assignment, description review, starting the map) left neither done nor deferred, are warnings | `create_handoff.py` → `validate_handoff.py` | yes |
| Periodically — and automatically at the first handoff after 30 days | Combined memory diagnostics cover entry evidence (links that do not open, anchors living only in prose), decision lineage (`SUPERSEDED` without a reason, a `CURRENT` entry resting on a superseded one, `depends-on` targets that do not exist), unattached conversations (days no trunk reaches, ranked by decision vocabulary), and open decisions - a live entry that cannot say what would change its mind, because `CURRENT` means "not yet replaced", not "still true". `--chart` records the visit so the next one reports only what changed; `--fix` still repairs the same three mechanical things, and entry-body changes require a separate explicit mode | `mnemo_doctor.py [--chart] [--fix]` | yes |
| When existing memories need current link and evidence formatting | Repair unambiguous existing references in place and promote explicit conversation links to `evidence:`. Back up original bytes and preserve entry IDs, dates, authors, and lifecycle decisions; unresolved references remain for review | `mnemo_doctor.py --upgrade-memory` | yes |
| When the doctor points at it | Stale anchors with CodeMap move candidates; promote prose anchors to `files:` lines; split an oversized `memory/X.md`; move observations the old hook misfiled | `check_memory_anchors.py`, `mnemo_doctor.py --promote-structure`, `split_memory_file.py`, `reclassify_observations.py` | yes |

Rules that hold it together: memory is **project-local**; links between entries use **entry numbers** (`[[041-…]]`, `g:072`) while tags stay for search. A plain Doctor diagnosis writes no files. Repairs, upgrades, structural promotion, and visit records require explicit flags; upgrades and structural promotion back up original files. Verified, unambiguous references can be repaired mechanically; lifecycle decisions and conditions for reconsidering them remain with the agent and user.

**The thread that ties it together.** A memory entry is a claim; the conversation is its evidence; nothing used to link them. So the entry ID is now the key: the conversation tag line carries `arch:NNN` (or `learned:NNN`, `gotcha:NNN`), the entry carries `files:`, and a derived index turns that around so a *file* can name the decisions resting on it. Hooks deliver that index the moment you edit, on Claude, Grok and Antigravity — three runtimes, three different mechanisms (`additionalContext`, the same schema again, and `injectSteps` behind a two-stage relay), one experience. On Codex, Olympus records the turn through `notify` and uses the rule and scaffold to guide decision lookups during edits. All four CLIs write conversations into the same project store, which is why that is the part worth guaranteeing first.

**Conversational context and existing memories.** Mnemo also recalls ordinary chat: preferences, promises, reasons, and changed conditions. It searches tags, titles, and bodies without embeddings or a vector database; a code map is optional for programming tasks. The shared read-only [`recall.py`](skills/mnemo/scripts/recall.py) returns questions with their responses and follows replacement decisions, dependencies, and evidence links within an output budget. The current agent supplies keywords and synonyms and judges whether the evidence still applies.

The existing Doctor now includes `--upgrade-memory`. It repairs unambiguous existing references in place and promotes explicit conversation links to `evidence:`, backing up the original bytes while preserving entry IDs, dates, authors, and lifecycle decisions. Unresolved references remain for review. The original `--fix` repairs retain their scope; upgrades are a separate explicit command.

From the repository root, with Python 3 and Node.js:

```bash
# Read-only recall and diagnosis
python -B -X utf8 skills/mnemo/scripts/recall.py --project-root . --term "preferences" --term "promises" --max-chars 12000
python -B -X utf8 skills/mnemo/scripts/mnemo_doctor.py --project-root .

# Modify existing memories with original-file backups
python -B -X utf8 skills/mnemo/scripts/mnemo_doctor.py --project-root . --upgrade-memory
```

All five CLIs use the common recall and Doctor helpers:

| CLI | Mnemo package |
|---|---|
| Claude Code | `mnemo` |
| Codex CLI | `codex-mnemo` |
| Antigravity CLI | `antigravity-mnemo` |
| Grok Build | `grok-mnemo` on the Claude compatibility surface |
| Devin CLI | Shared Claude `mnemo`, with Devin-native capture hooks |

Update with `install.bat` on Windows or `bash install.sh` on macOS/Linux. See the [recall contract](skills/mnemo/references/recall.md), [upgrade contract](skills/mnemo/docs/memory-hygiene.md), and [2026-10-05 verification](docs/plan/2026-10-05-mnemo-context-recall-audit/doctor-upgrade-results.md): 243 Python tests and 25 Node tests passed, with installed-package checks and a Devin producer integration test using a session-database fixture. Final LLM answer accuracy was not measured, and a new live Devin model turn was not run in that validation.

For the five integrated CLIs, hooks keep saving turns with Node.js without Python; write the handoff by hand from `skills/mnemo/references/handoff-template.md`. Devin assistant capture requires Python 3. Details: [`skills/mnemo/SKILL.md`](skills/mnemo/SKILL.md) · [`skills/mnemo/docs/memory-hygiene.md`](skills/mnemo/docs/memory-hygiene.md).

</details>

---

## Cross-CLI Support

One source library and the same user-facing workflows, with runtime-native defaults for each CLI.
The five runtimes below have installer targets and dedicated adapters.

| Feature | Claude Code | Codex CLI | Antigravity CLI | Grok Build | OpenCode |
|---------|------------|-----------|------------|------------| --- |
| Skills | 25 active in `~/.claude/skills/` | 24 active in `~/.codex/skills/` | 24 active in `~/.gemini/antigravity-cli/skills/` | same 25 from Claude compatibility layer | 25 shared via Claude |
| Custom agents | none by default (`~/.claude/agents/` only on opt-in) | none by default; Codex requires `.toml` | none by default (`~/.gemini/config/agents/` only on opt-in) | none from Olympus by default | none |
| Memory (Mnemo) | save-response hook | save-turn hook | native `Stop` hook | grok-mnemo hook | opencode-mnemo plugin |
| Gotchas/Learned | save-tool-use hook | save-turn hook | turn-level `Stop` hook | grok-mnemo hook | completed turns |
| Orchestration | native workers; optional MCP | native workers; optional MCP | native workers; optional MCP | native workers; MCP PM host only | native task, optional MCP |
| Install | no-argument installer prepares assets; CLI commands run when `claude` exists | same installer prepares assets; MCP commands run when `codex` exists | same installer writes skills, hooks, and `mcp_config.json`; `agy` is needed only to run Antigravity | shared Claude assets; grok-mnemo runs when Grok home exists | shared skills and dedicated plugins |

### Devin CLI: Claude skills with native Mnemo hooks

Devin reads the Claude Code skill directory, including `/mnemo`. The detected-CLI install adds only
Devin-specific conversation capture and a small rule block; it does not add another full Olympus
sync target or claim MCP, agent, or workflow parity. Native hooks save user prompts and assistant
replies under the same project `conversations/` store used by the five integrated CLIs. Python 3
reads assistant text from Devin's local session database. This capture was verified with Devin CLI
3000.11.3 on Windows; macOS and Linux runtime capture is not yet verified. See the
[adapter and verification steps](skills/devin-mnemo/SKILL.md).

### Portable Agent Skills hosts

The hosts below implement Agent Skills, but Olympus does not yet claim end-to-end runtime support
for them. A skill being discoverable does not prove that its scripts, slash aliases, hooks,
permissions, subagent delegation, or completion loop behave the same way.

| Host | What is portable now | What is still missing for Olympus parity |
|------|----------------------|-------------------------------------------|
| [Cursor](https://prod.cursor.com/docs/skills) | Reads local Claude and Codex skill directories as compatibility sources | Dedicated install policy, aliases, hooks/Mnemo, MCP, and overlap audit against Cursor built-ins |
| [GitHub Copilot](https://docs.github.com/en/copilot/concepts/agents/about-agent-skills) | Supports standard project and personal Agent Skills | The current global Claude install is not a Copilot personal root; installer, aliases, hooks/Mnemo, and orchestration adapters are absent |
| [Pi](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md) | Implements Agent Skills and can be configured to read Claude/Codex roots | No default install target or runtime adapter; explicit invocation uses Pi's `/skill:<name>` form |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent/blob/main/website/docs/guides/work-with-skills.md) | `install-hermes.*` installs 22 active skills and the source catalog under `~/.hermes` | Olympus aliases, plugins/hooks/Mnemo, MCP, and orchestration mapping are absent |
| [OpenClaw](https://github.com/openclaw/openclaw/blob/main/docs/tools/skills.md) | `install-openclaw.*` installs 22 active skills and the source catalog under `~/.openclaw` | Plugin packaging, Olympus aliases, hooks/Mnemo, MCP, and native-subagent verification are absent |

The accurate short claim is therefore: **integrated on Claude Code, Codex CLI, Antigravity CLI, Grok Build, and
OpenCode; Claude skill compatibility and native Mnemo conversation capture on Devin CLI; skills-only
installation on OpenClaw and Hermes Agent; portable skill bodies for other Agent Skills hosts.** [Paperthin](https://github.com/LilMGenius/paperthin)'s broader
"on any agent" wording describes a lightweight skill-format surface; it would overstate Olympus's
hooked, stateful harness today.

Cross-CLI sync is handled by `sync-claude-skills.js`, `sync-codex-assets.js`, `sync-antigravity-assets.js`,
and the skills-only `sync-portable-skills.js`.
Codex skills install globally only by default, avoiding duplicate discovery from this repo's
`.agents/skills`; use `node scripts/sync-codex-assets.js --include-project-skills` only for an
isolated project-mirror test. All runtimes use a fail-closed skill allowlist. Its cross-runtime union
contains 28 skills: 22 user entry points and 6 `agent-team`/`mnemo` adapters. Each runtime excludes
3 or 4 incompatible adapters, leaving Claude with 25 active skills and Codex/Antigravity/standalone Grok
with 24; Grok and OpenCode read Claude's shared 25. The catalog lists the exact path to each of the 77
source-only modules. Antigravity keeps them under `~/.gemini/antigravity-cli/skills/.olympus/source-skills/`.
Claude and Codex use `.olympus/source-skills/` under their respective homes and Grok and OpenCode read the Claude copy. Activate every compatible source-only skill with `--include-source-only-skills`,
or only the legacy eight coding guides with `--include-broad-coding-skills`. Source-only skills can be
requested in natural language through the catalog; use the full opt-in when a native `/skill-name`
menu entry is required, because some CLIs reject unknown slash names before model routing.
Directories whose names match this repository's skill sources are installer-managed and may be
replaced or removed on sync; unrelated local skill names are preserved. Customize the repository
source or use a distinct local name instead of editing an installed Olympus copy in place.
No custom agents ship to any runtime surface. The retired `--include-source-only-agents`, `--include-project-agents`, `--include-passive-agents` and `--include-broad-coding-agents` options are still accepted so existing scripts keep working, and they install nothing.

Agent-using skills keep their orchestration logic and map semantic roles to each CLI's built-ins:

| Semantic role | Claude | Codex | Antigravity | Grok | OpenCode |
|---------------|--------|-------|--------|------| --- |
| Read-only exploration | `Explore` | `explorer` | `research` | `explore` | `explore` |
| File changes and commands | `general-purpose` / named teammate | `worker` | Main or an explicitly defined write-capable agent | `general-purpose` | `general` |

The main context owns shared state and completion decisions. Workers get a unique file or return-only task; when delegation is unavailable or brings no parallel benefit, the same workflow runs sequentially in the main context.

---

## Memory System (Mnemo)

3-layer persistent memory that survives across sessions and CLIs.

```
Session A: work → #tags saved → automatic or explicit handoff → MEMORY.md updated
Session B: check/read MEMORY.md → past search → context restored
```

| Layer | Storage | Loaded |
|-------|---------|--------|
| **Index** | `MEMORY.md` | Read first if not loaded (≤ 100 lines / 5 KB) |
| **Semantic** | `memory/*.md` | On demand |
| **Episodic** | `conversations/*.md` | On search |

Includes deterministic gotcha/learned capture:
- **Errors** → hooks append scrubbed events to `memory/gotchas/observations.jsonl`
- **Successes** → hooks append scrubbed events to `memory/learned/observations.jsonl`
- **Distillation** → session handoffs use the bundled Mnemo `session-learning.md` procedure for new observations from the current session; explicit backlog rebuilds use the source-only `memory-distill` module. There is no always-on analyzer agent
- **Backlog diagnosis** → observation logs are append-only and never truncated; backlog is judged by delta against the `.mnemo-distill-offset` marker (hooks handle this via `.mnemo-status.md`), never by cumulative line count

---

## What's Inside

### Skill sources (105; default union 28, 24 or 25 active per installed surface)

The table is the source inventory, not the startup registry. Low-frequency format tools, provider integrations, framework cookbooks, and generators remain source-only until explicitly invoked through the catalog or installed with the opt-in flag.

| Category | Skills | Highlights |
|----------|--------|------------|
| **AI Tools** | codex, antigravity, agent-team, llm-provider-setup + 5 more | Native multi-agent orchestration, provider settings with model and reasoning controls |
| **Pipeline** | zephermine, zeus, argos, minos, closer, shipping-and-launch | Zero-interaction full dev pipeline, launch checklist |
| **Frontend** | react-dev, frontend-design, theme-factory, stitch, seo-audit, ui-ux-auditor, data-visualization + 5 more | 9 palettes, 47 font pairings, 84 styles, 14 themes (4 Hangul), SEO+AEO+GEO dual-score audit (search / AI visibility), chart selection guide |
| **Development** | iris, docker-deploy, database-schema-designer, deprecation-and-migration, documentation-and-adrs, social-login, code-reviewer + 7 more | REST API and MCP spec → build → check (Iris), Docker, DB design, ADR, migration, social login, code quality |
| **Business** | biz-strategy, ceo, estimate, okr, daily-meeting-update | CEO coaching, cost estimation, OKR, standup |
| **Testing** | minos, auto-continue-loop, flow-verifier, consistency-audit, aegis, themis + 3 more | Business-rule consistency, Chronos loop, Playwright QA, privacy-policy generator (Themis) |
| **Memory** | mnemo, devin-mnemo, memory-compact, project-gotchas, memory-distill, recipe, atlas | Whole-project TermSnap component map authoring (Atlas), 3-layer memory, Devin conversation hooks, raw distillation (rebuild), cross-project code recipes (`recipe.md` + runnable sample, private `~/code-recipes`) |
| **Docs** | mermaid-diagrams, diagram-design, marp-slide, docx, pdf, draw-io, domain-dictionary + 3 more | Diagrams, editorial diagram rendering (.mmd → branded HTML+SVG, vendored from cathrynlavery/diagram-design MIT), presentations, documents, domain dictionary (DDD UL) |
| **Meta** | autoresearch, skill-judge, manage-skills, plugin-forge, release-notes + 3 more | Skill auto-optimization (Hill Climbing, judged on holdout inputs), management, release |
| **Git** | commit-work, release-notes, deploymonitor | Conventional commits, CHANGELOG |
| **Media** | video-maker | Script → TTS → composition → captions → render on Remotion (React/TSX) or HyperFrames (HTML/CSS/GSAP), one engine per project. Brief types for narrated videos, unnarrated motion shorts, and app promos (a Capture stage records real screens and stops instead of faking UI). Pluggable TTS (Typecast, HeyGen, ElevenLabs, Gemini, Edge TTS, Kokoro) with Korean-safe defaults; freeze-frame and loudness checks in render QA |
| **Research** | reddit-researcher | Market research + lead scoring |
| **Translation** | ko-en-translator | Korean↔English bidirectional translation |
| **Utilities** | humanizer, jira, datadog-cli, excel2md + 3 more | AI pattern removal, integrations |

### Agents (none ship)

No custom agents ship. Normal delegation uses each CLI's native subagents; procedural behavior lives in skills, and a skill's own rules live in its `references/`. The reference agents that used to live in `agents/` and the two skill-owned compatibility prompts were removed together with the agent install pipeline: none was installed, read by a skill, or spawned after v5.0.0. Installing again moves Olympus agent copies left by older versions to `_pruned-stale-olympus/` and deletes the generated `AGENTS-CATALOG.md`.

### Hooks (9)

| Hook | Event | Purpose |
|------|-------|---------|
| reconcile-conversations | SessionStart | Backfill missed Claude/Codex/Antigravity/Grok turns from the original sessions |
| save-response | Stop | Auto-save assistant responses with #tags |
| save-tool-use | PostToolUse | Tool logging + gotchas/learned observation |
| save-conversation | UserPromptSubmit | Persist user input |
| check-new-file | PreToolUse | Reducing entropy check |
| protect-files | PreToolUse | Sensitive file protection |
| validate-api | PostToolUse | API file validation |
| loop-stop | Stop | Chronos auto-iteration |
| orchestrator-detector | UserPromptSubmit | Skill hints for explicit Zeus and Agent Team requests |

---

## Native Multi-Agent Orchestration

`/agent-team` (Poseidon) distributes work to the current CLI's native workers. With a Zephermine plan it runs the sections in waves. Without one it researches and proposes first, then runs the same waves. When native delegation is unavailable, the main agent runs the same contract sequentially.

Version 8.0.0 removed the separate Daedalus PM (`workpm`) and the Orchestrator MCP server with its `pmworker` terminals. Reinstalling removes the old runtime and the registration that points to it. An `orchestrator` entry you wrote for your own server stays.

---

## Ecosystem and credits

Olympus uses the open `SKILL.md` model and learns from the broader agent-skills ecosystem:

- [Agent Skills specification](https://agentskills.io/specification) — portable skill structure
- [Anthropic Skills](https://github.com/anthropics/skills) — official examples and complex document workflows
- [Vercel skills CLI](https://github.com/vercel-labs/skills) — cross-agent discovery and installation ecosystem
- [Superpowers](https://github.com/obra/superpowers) — methodology-first agent workflows
- [Paperthin](https://github.com/LilMGenius/paperthin) — low-level, cross-agent design patterns
- [humanizer](https://github.com/blader/humanizer) — English AI-writing patterns behind the `humanizer` skill
- [im-not-ai](https://github.com/epoko77-ai/im-not-ai) — Korean AI-writing taxonomy and corpus measurements behind the humanizer's Korean module

Vendored components keep their upstream license files inside the relevant skill directories.

---

## Documentation

- [Setup and installer options](SETUP.md)
- [Workflow guide](docs/workflow-guide.md)
- [Skill registry and collision recovery](docs/skill-registry-migration.md)
- [Changelog](CHANGELOG.md)

## Contributing

Issues and pull requests are welcome. Before opening a PR, read [AGENTS.md](AGENTS.md), keep one
canonical skill source under `skills/`, and run the repository tests.

```powershell
$tests = (Get-ChildItem scripts/tests -Filter '*.test.js').FullName
node --test $tests
```

```bash
node --test scripts/tests/*.test.js
```

If Olympus saves you a planning pass, a failed handoff, or a debugging loop, starring the repository
helps other solo builders find it.

---

## Korean GS certification preflight

`gs-certification` prepares a product for Korea's GS (Good Software) certification through an **explicit, optional workflow**.
It separates grades 1 and 2 and connects requirements, product documentation, executable tests, defects, and regression evidence.
It does not run automatically during ordinary development.

### Install and invoke

```powershell
# Windows: synchronize Claude, Codex, Antigravity, Grok, and OpenCode
install.bat --all
```

```bash
# macOS/Linux/Git Bash
bash install.sh
```

The default installation keeps this skill **source-only**, discoverable through each CLI's skill catalog.
Grok shares Claude's installation surface. A default slash registration is not required or assumed.
From the product project, request:

```text
Run a Korean GS grade 1 certification preflight.
Check readiness for Korean GS grade 2; do not modify product code.
Prepare for Korean GS grade 1, fix the findings, and run regression tests.
```

The workflow asks for a missing grade. Grade 1 quality evaluation and grade 2 quality/business-suitability evaluation
use separate profiles and results. The selected institution, criteria revision, build, and environment are recorded.
A check-only request does not authorize product changes or external submission.

### ISO basis and execution

The [TTA service description](https://cs.tta.or.kr/tta/introduce/introCont.do?tabMode=cont&tnc_cls_no=T000127&tnc_lab=T000003&up_tnc_cls_no=T000020)
identifies ISO/IEC 25023 (quality measurement), 25041 (evaluation guidance), and 25051 (product/documentation requirements and testing).
The workflow resolves actual criteria, measurement methods, and thresholds from the selected institution's current grade- and product-specific requirements.

**Scope and criteria → measurement/test design → execution → defects and regression → documentation/evidence audit → readiness report**

| Owner | Responsibility when GS preflight is requested |
|---|---|
| GS skill | Criteria mapping, grade-specific plans, evidence and defect ledgers, readiness decision |
| Code reviewer | Server authorization, input/business validation, meaningful test assertions |
| api-tester / Minos | Positive, negative, boundary, direct API, and regression tests |
| Clio | Product description and user manual review, documented procedure reproduction |
| Argos | Criteria, measurements, execution evidence, documentation, and defect closure audit |

Only the required modules run. The workflow does not automatically run Hestia cleanup or every installed skill.
A Python runner executes reviewed project test commands and records timestamps, exit codes, and output hashes.
`EVIDENCE_COMPLETE` means automated evidence collection is complete; Argos must review it before READY.

### Outputs and limits

Artifacts go under `docs/gs-certification/grade-{1|2}/{run-id}/`: criteria, test plans, execution evidence,
document reviews, defects, and audit results. READY / NEEDS_WORK / INCOMPLETE are internal preflight decisions,
**not official certification or accredited test reports**. Missing criteria, equipment, accounts, or evidence remain unverified.

The loopback HTTP fixture verifies authorization/input defects, denied-write side effects, grade gaps,
grade-2 business assertions, timeouts, and preservation of previous evidence. It does not certify a real product or every ISO clause.
Crash recovery, persistent data after restart, and database restoration **still require product-specific tests and are not covered by the sample**.

[Skill](skills/gs-certification/SKILL.md) · [Execution protocol](skills/gs-certification/references/execution-protocol.md) ·
[Sources](skills/gs-certification/references/sources.md)

## License

[MIT](LICENSE)

---

**Last Updated:** 2026-12-27
