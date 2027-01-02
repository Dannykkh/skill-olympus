**语言:** [English](README.md) | [한국어](README-ko.md) | [日本語](README-ja.md) | 简体中文

# Skill Olympus

### 为你的编码智能体配上一支持续工作的产品团队。

从规划、实现、验收、测试到文档和跨会话记忆，一套流程贯穿到底。
各个 CLI 自带的原生智能体仍然是主要执行者。

[![Stars](https://img.shields.io/github/stars/Dannykkh/skill-olympus?style=flat)](https://github.com/Dannykkh/skill-olympus/stargazers)
[![Forks](https://img.shields.io/github/forks/Dannykkh/skill-olympus?style=flat)](https://github.com/Dannykkh/skill-olympus/network/members)
[![Latest release](https://img.shields.io/github/v/release/Dannykkh/skill-olympus?display_name=tag)](https://github.com/Dannykkh/skill-olympus/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Skill safety check](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml/badge.svg?branch=master)](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml)
[![Website](https://img.shields.io/badge/website-live-E4B700)](https://dannykkh.github.io/skill-olympus/zh-cn/)
![Claude Code](https://img.shields.io/badge/Claude_Code-supported-D97757?logo=anthropic&logoColor=white)
![Codex CLI](https://img.shields.io/badge/Codex_CLI-supported-412991?logo=openai&logoColor=white)
![Antigravity CLI](https://img.shields.io/badge/Antigravity_CLI-supported-4285F4?logo=google&logoColor=white)
![Grok Build](https://img.shields.io/badge/Grok_Build-supported-000000)
![OpenCode](https://img.shields.io/badge/OpenCode-supported-383838)
![Devin CLI](https://img.shields.io/badge/Devin_CLI-Claude_skills%2BMnemo-6A5ACD)
![OpenClaw](https://img.shields.io/badge/OpenClaw-skills--only-5B4B8A)
![Hermes Agent](https://img.shields.io/badge/Hermes_Agent-skills--only-8A5A44)

Skill Olympus 面向使用 **Claude Code**、**Codex CLI**、**Antigravity CLI** 或
**Grok Build** 或 **OpenCode** 的独立开发者。Devin CLI 也能读取 Claude 技能，并用专用 Mnemo hooks
保存对话。你可以按需调用专门能力，也可以让 Zeus 推进完整的交付流程。

```text
/zeus "用 React、Spring Boot 和 PostgreSQL 构建一个小型库存管理 SaaS"
```

一句需求会转化为可保存的设计资料、实现、验收、可执行测试和证据报告。仅仅耗尽对话
轮次不算完成。

[快速开始](#快速开始) · [选择工作流](#选择工作流) · [CLI 支持](#cli-支持) · [English 详细版](README.md)

> Olympus 不是把大量提示词全部塞进上下文。默认只公开 22 个清晰入口，底层 77 个
> source-only 模块会在真正需要时通过目录读取。

---

## 为什么使用 Olympus

| 你的目标 | Olympus 提供的能力 |
|---|---|
| **从一句话开始构建产品** | `/zeus` 串联规划、实现、验收、运行环境、测试和最终报告 |
| **持续修复而不假装成功** | `/chronos` 执行 FIND → FIX → VERIFY，并如实记录失败和阻塞 |
| **证明实现符合设计** | `/argos` 对照规格、代码、API、QA 场景、流程图和安全边界 |
| **真正运行浏览器测试** | `/minos` 生成并执行 Playwright 场景，在有限循环内修复失败 |
| **跨会话保留记忆** | `mnemo` 通过标签和证据查找对话上下文，整理现有记忆，并通过交接延续工作 |
| **保持较小的启动上下文** | 少量入口只在需要时加载 source-only 模块 |

仓库公开跟踪 105 个技能源。默认 allowlist 包含 22 个通用入口和 6 个运行时适配器，共 28 个；
集成 CLI 会启用 24 或 25 个，skills-only 主机会启用 22 个，其余 77 个保持 source-only。

---

## 安装前：哪些内容会改变

集成安装器会更新全局 CLI 环境，因此规则也会影响其他项目。安装范围包括技能、目录、hooks 和下列规则；只有传入 `--register-mcp` 时才会注册 MCP 服务器；OpenClaw 与 Hermes Agent 仍然仅安装技能。

| CLI | 更新的全局规则 |
|---|---|
| Claude Code | `~/.claude/CLAUDE.md` 中的 `MNEMO` 区块 |
| Codex | `${CODEX_HOME:-~/.codex}/AGENTS.md` 中的 `CODEX-MNEMO` 区块 |
| Antigravity CLI | `~/.gemini/GEMINI.md` 中的 `ANTIGRAVITY-MNEMO` 区块 |
| Grok Build | `~/.grok/rules/grok-mnemo.md` 和 Claude 共享规则 |
| OpenCode | `~/.config/opencode/AGENTS.md` (`OPENCODE-MNEMO`) |
| Devin CLI | Windows 下 `%APPDATA%/devin/AGENTS.md`，macOS/Linux 下 `~/.config/devin/AGENTS.md` 的 `DEVIN-MNEMO` 区块；hooks 注册在 `config.json` |

v6.1.2 统一了按提问语言回复、优先查看 `codemap/index.md`、按记忆→对话链接与标签→正文→限定范围的原始会话查找历史工作的规则。只读请求不写文件；技能目录、文档、交接和验证流程按各 CLI 的原生机制处理。

**重新安装会替换管理区块内的全部内容，包括你的修改。** Claude、Codex、Antigravity 保留标记外的个人规则；Grok 的管理规则文件则整体替换。集成安装器会在修改前将这些规则文件及 Codex 配置、通知 wrapper 备份到 `~/.olympus/install-backups/`。单独运行适配器安装器不会执行这一步。

安装结束时自动检查规则、注册状态和已安装的 hooks，并保存 `verification.json`；未执行的检查标为 `NOT RUN`。先运行 `node scripts/install-state.js restore "<manifest.json>"` 查看恢复范围，再添加 `--apply` 执行。恢复以整个文件为单位，包括完整的 Codex 配置；安装后有新修改则停止。详见[备份范围与验证限制](docs/global-agent-rules.md)。

- 个人偏好写在管理标记之外，Grok 使用单独的个人规则文件。要让后续安装也采用自己的默认值，请修改自己维护的检出目录中的[规则源模板](docs/global-agent-rules.md)。
- Mnemo 将对话副本保存到项目的 `conversations/`。以 `MNEMO_DISABLE=1` 环境变量启动 CLI 可停止保存 hooks，但不会停止显式文件写入或 CLI 自身的会话记录。
- 只删除注入规则时，移除对应标记区块或 Grok 管理规则文件。hooks 仍在，重新安装也会恢复规则。[卸载适配器的步骤](docs/global-agent-rules.md#customize-disable-remove)会保留已有对话、记忆和交接文档。
- 现有 Codex 安装器会配置 `config.toml` 的 `notify` 并设置 `tui.notifications=false`, `tui.animations=true`, `tui.whimsy=false`。通知链的保留条件和卸载后的恢复方式见[详细指南](docs/global-agent-rules.md)。

### 开关 Codex Astra 输入框的星光效果

Codex CLI 使用 Astra 模型时，输入框背景可能显示闪烁的星光。下图是效果开启时的截图（静态图片）。

![Codex Astra 输入框背景的星光效果](docs/images/codex-astra-composer-stars.png)

`install.bat` 或 `install.sh` 的 Codex 安装步骤会**在全局启用加载指示器等常规终端动画，并关闭星光等装饰效果**。Windows 配置文件为 `%USERPROFILE%\.codex\config.toml`，macOS/Linux 为 `~/.codex/config.toml`。若设置了 `CODEX_HOME`，请编辑该目录下的 `config.toml`。

```toml
# 修改第一个 [表] 之前的现有配置项
tui.animations = true
tui.whimsy = false
```

`animations` 控制常规动画，`whimsy` 控制 Astra 星光等装饰效果。如果已有 `[tui]` 表，请修改其中的 `animations` 和 `whimsy`，不要重复添加上面的点分键。

**要重新开启星光，请保持 `animations=true`，将 `whimsy` 改为 `true`，然后重启 Codex。** 安装或重新安装会应用 `animations=true`、`whimsy=false`；即使之前的安装将 `animations` 设为 `false`，也会更新为 `true`。卸载 Olympus 后这些设置仍会保留。[官方配置模式](https://developers.openai.com/codex/config-schema.json) · [配置详情](docs/global-agent-rules.md)

本次规则整理不要求额外指定模型、推理强度或权限值。更新后启动新会话。更多设置条件与恢复工具限制见[全局规则指南（韩语）](docs/global-agent-rules.md)。

### 技能安全检查

每次推送都会运行 [`scripts/skill-safety-check.js`](scripts/skill-safety-check.js) 检查所有受跟踪的文件，顶部徽章显示 `master` 的最新结果（[工作流运行记录](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml)）。规则来自 2026 年 12 月的 skills.sh 攻击活动：被克隆的技能让智能体运行随附脚本，脚本再释放 Windows 信息窃取程序（[JFrog 分析](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/)）。

| 受跟踪文件出现以下情况时检查失败 | 规则 |
|---|---|
| 位于已提交的 `node_modules` 目录中 | `bundled-node-modules` |
| 是编译产物或可执行文件 | `binary-file` |
| 在同一个脚本中解码、解压后执行代码 | `obfuscated-loader` |
| 脚本中含有 2,000 个字符以上的编码字符串 | `encoded-blob` |
| 指示智能体在技能安装后立即运行某些内容 | `install-autorun` |
| 下载代码并用一条命令直接执行 | `remote-pipe-exec` |
| 跳过确认提示安装外部技能 | `unattended-skill-install` |
| 含有不可见的 Unicode 标签字符或双向控制字符 | `hidden-instruction-chars` |

**通过只表示没有发现上述特征。它不是恶意软件扫描或安全审计，也不能证明代码无害。** 安装器仍会按上文所述修改全局 CLI 配置并安装 hooks。后四条规则不适用于 `docs/`，因为调研笔记会引用其他项目的安装命令。仅用文字描述危险流程的内容无法通过模式匹配发现。唯一的例外连同理由列在脚本的 `ALLOWLIST` 中；你自行安装的第三方技能不在本仓库的检查范围内。

在本地运行 `node scripts/skill-safety-check.js` 可重复同一检查。要在安装前检查下载的技能，请指定该目录：`node scripts/skill-safety-check.js --root <目录> --no-git`。

Olympus 工作流只把外部技能的搜索结果作为未验证的候选项报告，只有在你批准具体来源后才会安装外部技能。

---

## 快速开始

需要 Git 和 Node.js LTS。目标 AI CLI 可以在 Olympus 之前或之后安装；如果稍后才安装 CLI，
再次运行同一个安装器即可完成依赖该 CLI 的注册步骤。

### 安装五个集成运行时

```bash
git clone https://github.com/Dannykkh/skill-olympus.git
cd skill-olympus

# Windows
.\install.bat

# macOS/Linux
chmod +x install.sh && ./install.sh
```

不带参数运行就是默认完整安装，目标为 Claude、Codex、Antigravity、Grok 和 OpenCode。即使 CLI
可执行文件不在 `PATH` 中，安装器也会准备相关文件；只有必须调用 CLI 的步骤
会被跳过。

只安装 OpenCode 时，运行 `install.bat --llm opencode` 或 `bash install.sh --llm opencode`。

检测到 Devin CLI 时，安装器还会安装 [Devin-Mnemo](skills/devin-mnemo/SKILL.md)。Devin
读取 Claude 技能（包括 `/mnemo`），原生 `UserPromptSubmit`、`Stop`、`SessionEnd` hooks
将对话保存到 `conversations/*-devin.md`。单独安装和检查可运行
`node skills/devin-mnemo/install.js` 与 `node skills/devin-mnemo/install.js --check`。
读取助手回复需要 Python 3 和本地会话数据库。已通过 Windows 上的真实 Devin 回合验证；
macOS 和 Linux 的运行时保存尚未验证。

安装器默认不注册 MCP 服务器。已注册的 stdio MCP 服务器会在 CLI 每次启动会话时一同启动，
因此每个服务器都会按打开的会话数量产生进程。传入 `--register-mcp`
（`install.bat --register-mcp`、`./install.sh --register-mcp`）后，才会为 Claude、Codex、Antigravity 和
OpenCode 注册 `playwright`。正常重新安装不会改动已有的注册，只会移除旧版本注册的
Orchestrator 服务器。
只注册单个服务器时，可分别运行 `node install-mcp.js <名称>`（Claude）、
`node install-mcp-codex.js <名称>`（Codex）或
`node install-mcp-antigravity.js <名称>`（Antigravity）；可用 `playwright` 和可选的
`context7`。
优先核对项目依赖版本并查阅官方文档，按需使用 Context7。
详见 [MCP 设置指南](mcp-configs/README.md)。

### 先试试这些工作流

```text
/zeus "用 React、Spring Boot 和 PostgreSQL 构建一个小型库存管理 SaaS"
/chronos "修复结账流程，直到测试通过"
/aphrodite "围绕运营人员每天的任务重新设计这个仪表盘"
/argos docs/plan/checkout
/mnemo "我们对认证方案做过什么决定？"
```

与技能描述相符的自然语言请求也可以触发工作流。使用 slash 名称可以更明确地指定意图。

### 为应用实现 LLM 提供商设置

可以直接说：**“使用 llm-provider-setup 技能配置 LLM 连接。”**
[提供商设置技能](skills/llm-provider-setup/SKILL.md)默认面向 OpenAI、Anthropic、Google Gemini
和 xAI。它沿用项目现有结构，实现 API 密钥管理、模型选择与 ID 手动输入、按模型配置推理选项，
以及连接测试。每次实现或修改设置时，都要重新搜索各提供商的官方模型资料。生成的设置界面在
打开、切换提供商或更换 API 密钥时，重新获取该账户的模型列表，并提供手动刷新。

更新仓库后运行 `install.bat` 或 `bash install.sh`。默认安装会将该技能放入各 CLI 的
**source-only 目录与索引**，Grok 共享 Claude 的副本。`/llm-provider-setup` 默认不会注册为
slash 命令，请用自然语言指定。已确认安装文件与源文件一致；真实提供商 API 调用和五个 CLI
各自的模型执行流程尚未验证。

### OpenClaw 和 Hermes Agent：skills-only 安装

专用安装器会安装 22 个通用用户入口和 77 个 source-only 模块，不会安装插件、hooks、
Mnemo、MCP、自定义智能体，也不会安装五个集成 CLI 的专用适配器。

```powershell
# Windows
.\install-openclaw.bat
.\install-hermes.bat

# 也可以通过面向 TermSnap 的安装器显式选择
.\install.bat --llm openclaw,hermes
```

```bash
# macOS/Linux
bash ./install-openclaw.sh
bash ./install-hermes.sh
```

给主机专用安装器加上 `--uninstall`，只会移除 Olympus 在该主机管理的技能。正常更新前
不需要先卸载。

<details>
<summary><strong>更新与 source-only 模块</strong></summary>

```powershell
git pull
.\install.bat
```

重新运行安装器只会按当前策略同步 Olympus 管理的名称，不会删除名称不同的第三方技能。
同名但被修改过的内容不会丢失，而会移动到 `_olympus-preserved`。

Antigravity 将 `SKILLS-CATALOG.md` 和 `source-skills/` 一起放在 `~/.gemini/antigravity-cli/skills/.olympus/` 下。

source-only 表示保留当前版本的 `SKILL.md` 和配套文件，但不把它们注册到 CLI 的自动发现
目录。若要把所有兼容模块重新加入 slash 菜单和自动匹配，请使用：

```powershell
.\install.bat --include-source-only-skills
```

完整规则请参阅[技能注册表迁移指南](docs/skill-registry-migration.md)。

</details>

---

## 工作原理

Zeus 是整个流程的控制层：它把请求拆成设计任务，推进实现与验收，准备运行环境，执行
测试并生成证据报告。Chronos 保存持续状态，Zephermine 产出设计，当前 CLI 的原生工作者
负责实现。只有 Argos、Docker 和 Minos 的验证证据齐备后，流程才允许返回 SUCCESS。

Zephermine 和 Poseidon 先查阅现有代码、文档和领域研究，给出依据、推荐方案及其取舍。
阶段切换或恢复执行时会沿用已有回答，只询问资料无法解决的决策或内部事实。
不依赖这些回答的工作可在已约定的范围内继续。

<p align="center">
  <img src="docs/assets/skill-olympus-system-overview.svg" alt="Skill Olympus v6 全景图：4 个集成 CLI、2 个 skills-only 主机、Zeus 六阶段交付流程，以及 Chronos 持续性轨道和 Mnemo 记忆轨道" width="1100">
</p>

```text
需求
  → Chronos：持续状态与完成条件
  → Zephermine：研究与设计资料
  → Native workers：实现与局部测试
  → Argos：规格一致性验收
  → Docker：可复现运行环境
  → Minos：Playwright 运行验证
  → 带证据的最终报告
```

Chronos 的 `Complete` 要求所有需求均有证据且验证通过；`Blocked` 和 `Exhausted` 仍表示未完成。
搁置的问题会附上 Owner Decision Brief，阶段切换或恢复执行不会重置原有重试上限。

---

## 选择工作流

| 场景 | 调用方式 | 主要产物 |
|---|---|---|
| 从一句话构建到交付 | `/zeus` | 设计、实现、验收、运行环境、测试、报告 |
| 实现前明确需求 | `/zephermine` | 规格、API、QA 场景、流程图 |
| 多个工作者并行实现 | `/agent-team` | 明确文件归属的并行实现和集成结果 |
| 没有预先设计就直接推进 | `/agent-team "添加 CSV 导出"`（自由模式） | 调研、任务拆分、实现、验证 |
| 重新设计 UI | `/aphrodite` | 先渲染并检验线框图，再完成 Experience Contract、视觉方向与实现 |
| 单独设计、实现或检查 REST API 与 MCP 服务器 | `/iris 添加订单查询 MCP` | `api-spec.md`、`mcp-spec.md`、附带测试的实现，以及通过实际调用完成的核对。MCP 默认逐个定义工具，只有大型 API 才考虑 Code Mode |
| 对照设计验收实现 | `/argos` | 基于证据的符合或不符合判定 |
| 单独检查安全措施 | `/aegis`、`$aegis 登录 权限`（Codex）、`/aegis 运维` | 对照现有防护设置与验证记录，报告结论、依据和优先措施，不修改文件 |
| 核对同一功能在不同入口的业务规则 | `/consistency-audit 恢复会话` | 列出相同条件下结果不同的入口及重复实现的规则，附上输入和代码位置 |
| 修复直到 QA 通过 | `/minos` | Playwright 测试和修复日志 |
| 持续逐项修复 | `/chronos` | 审计日志、验证结果、可恢复状态 |
| 检查 TermSnap 组件地图的遗漏 | `/atlas` | [与交接流程共享的检查记录](skills/mnemo/references/component-map.md)以及未检查和已变更的文件清单 |
| 查找过去的决定 | `/mnemo` | 对话搜索、语义记忆、会话交接 |

完整技能、智能体参考和 hook 清单请查看[英文 README](README.md#whats-inside)。

---

## Mnemo — 对话上下文与现有记忆

Codex 会保存用户通过 `/fork` 分支后的对话。只读工具 [`trace_subagents.py`](skills/codex-mnemo/scripts/trace_subagents.py) 根据 PM 会话 ID 查找工作者，并返回消息、工具调用、执行结果和报告及其原始行号。它排除继承的父会话历史并隐藏 private 内容。用法见 [Codex-Mnemo](skills/codex-mnemo/SKILL.md)。

Mnemo 也处理日常聊天中的偏好、约定、原因和条件变化。它不使用嵌入或向量数据库，而是搜索标签、标题和正文；代码地图供开发任务按需使用。只读工具 [`recall.py`](skills/mnemo/scripts/recall.py) 成对返回问题与回答，并在输出上限内追踪替代决定、依赖关系和证据链接。当前智能体提供关键词与同义词，并判断证据是否仍然适用。

现有 Doctor 新增了 `--upgrade-memory`。它在原文件中修正已确认且唯一的引用，并将明确的对话链接整理为 `evidence:`。更新前备份原始字节，保留条目编号、日期、作者和生命周期决定；未确认的引用留待检查。原有 `--fix` 的修正范围保持不变，整理记忆需要单独显式执行。

在安装了 Python 3 和 Node.js 的环境中，从仓库根目录运行：

```bash
# 只读检索与诊断
python -B -X utf8 skills/mnemo/scripts/recall.py --project-root . --term "偏好" --term "约定" --max-chars 12000
python -B -X utf8 skills/mnemo/scripts/mnemo_doctor.py --project-root .

# 备份原文件并更新现有记忆
python -B -X utf8 skills/mnemo/scripts/mnemo_doctor.py --project-root . --upgrade-memory
```

Claude Code、Codex、Antigravity 和 Grok 的适配器均包含共用的检索与 Doctor 工具。Devin 共享 Claude 的 `mnemo`，并使用 Devin 原生 hooks 保存对话。Windows 使用 `install.bat` 更新，macOS/Linux 使用 `bash install.sh`。

[检索约定](skills/mnemo/references/recall.md) · [整理约定](skills/mnemo/docs/memory-hygiene.md) · [2026-10-05 验证记录](docs/plan/2026-10-05-mnemo-context-recall-audit/doctor-upgrade-results.md)说明了范围和证据。Python 243 项、Node 25 项测试、已安装包检查，以及使用会话数据库 fixture 的 Devin 保存 hook 集成测试均已通过。最终 LLM 回答准确率尚未测量，此次更新后也未执行 Devin 模型的新真实对话回合。

---

## CLI 支持

| 主机 | 支持级别 | 主要集成 |
|---|---|---|
| Claude Code | 集成 | skills、hooks、Mnemo、MCP、原生子智能体 |
| Codex CLI | 集成 | skills、基于 notify 的 Mnemo、MCP、原生子智能体 |
| Antigravity CLI | 集成 | skills、原生 hooks、Mnemo、MCP、原生工作流 |
| Grok Build | 集成 | 与 Claude 共享的 skill 表面、hooks、Mnemo、原生工作者 |
| [OpenCode](docs/opencode.md) | 集成 | 共享 Claude 技能、专用 Mnemo 插件、可选 MCP 和原生 task |
| Devin CLI | Claude 技能兼容 + Mnemo | 共享 Claude 技能，Devin 原生 hooks 保存对话；MCP 和智能体集成尚未验证 |
| OpenClaw | skills-only | 可移植技能和 source-only 目录 |
| Hermes Agent | skills-only | 可移植技能和 source-only 目录 |

skills-only 并不代表不支持。它表示通用 `SKILL.md` 工作流可以使用，但 Olympus 不负责该
主机的专用 hook、记忆、MCP 或智能体注册。

---

## 文档

- [完整英文 README](README.md)
- [安装与选项](SETUP.md)
- [工作流指南](docs/workflow-guide.md)
- [技能注册表与冲突恢复](docs/skill-registry-migration.md)
- [变更记录](CHANGELOG.md)

## 参与贡献

欢迎提交 Issue 和 Pull Request。发起 PR 前请阅读 [AGENTS.md](AGENTS.md)，并运行仓库测试。

```powershell
$tests = (Get-ChildItem scripts/tests -Filter '*.test.js').FullName
node --test $tests
```

```bash
node --test scripts/tests/*.test.js
```

如果 Olympus 帮你减少了一次返工、一次中断的交接或一轮调试，请为仓库点亮 Star，帮助
更多独立开发者发现它。

---

## 许可证

[MIT](LICENSE)

---

**最后更新：** 2027-01-03

[한국 GS 인증 / Korean GS certification — installation, ISO basis, grades, and validation limits](README.md#korean-gs-certification-preflight)

## [v8.5.1](CHANGELOG.md#851---2027-01-03) — 安装器只备份你修改过的技能

安装器现在只备份你修改过的技能。此前，运行技能的 Python 脚本会留下缓存文件，安装器会误以为技能被修改过，并在下次安装时备份。另一方面，在 Codex 和 Antigravity 中，你修改过的 Mnemo 文档可能会在没有备份的情况下被覆盖。现在，安装器会先把修改过的副本移到 `_olympus-preserved`，再进行安装。Mnemo 的交接检查也不再对已写入记忆的决定发出警告。

更新后首次安装时，Mnemo 可能还会被备份最后一次。以前的备份不会自动删除，请先确认其中没有需要保留的修改，再自行清理。如需更新，请获取最新代码，运行 `install.bat` 或 `bash install.sh`，然后重启 CLI。

## [v8.5.0](CHANGELOG.md#850---2027-01-03) — 调整降低 MCP 服务器 token 用量的标准

Claude Code、Codex 和 Antigravity 只在需要时加载工具说明，因此不必为了节省 token 而合并工具，而是按任务逐个定义。规格中则要写明[服务器说明](skills/zephermine/references/mcp-spec-guide.md#conventions)。例如，会员管理服务器可以写：“查找会员并更改其角色。遇到与会员或邮箱有关的请求时，使用本服务器的工具。”这样客户端就知道何时该查找这些工具。

Code Mode 由模型编写调用 API 的代码，只有在 API 多达数百个，或需要连续处理大量调用时才考虑使用。Argos 也能识别 Code Mode 服务器中的工具，并核对服务器说明是否与规格一致。我们尚未实际构建 Code Mode 服务器，也没有按新标准完整运行过 `/iris`。如需使用，请获取最新代码，运行 `install.bat` 或 `bash install.sh`，然后重启 CLI。

## [v8.4.1](CHANGELOG.md#841---2026-12-30) — 补上 Aegis 单项检查遗漏的内容

使用 [Aegis](skills/aegis/SKILL.md) 只检查某一范围时，原先会漏掉两项内容，现已补上。`/aegis 上传` 还会检查数据库账号是否有权限在服务器上写入 WebShell，`/aegis DB` 还会检查已保存的值之后在其他查询中再次使用的情况。Aegis 只读取配置和现有记录。完整检查（`/aegis`）此前已包含这两项。

## [v8.4.0](CHANGELOG.md#840---2026-12-30) — 按输入值的使用位置检查防护

名为 `O'Brien` 的客户应当能够正常注册、能被搜索到，管理报表之后读取已保存的姓名时也应正确显示。[检查表](skills/code-reviewer/references/security-audit.md#사용-지점별-방어와-확인-값)涵盖 SQL、HTML、模板、XML、重定向、系统命令、文件路径等 14 种使用位置，其中大多数都提供了无害的测试值，可在隔离的测试环境中直接发送给服务器。

Argos 在完整审查时会追踪输入值流向哪些位置，Minos 也可以在 API 测试中使用同样的值。对于 SQL 注入是否可能被用来写入 WebShell，审查时只检查数据库账号的文件和命令权限，不会真的创建文件或执行命令。这是一套检查标准，不能代替渗透测试。升级时请先获取最新代码，运行 `install.bat` 或 `bash install.sh`，然后重启 CLI。

## [v8.3.0](CHANGELOG.md#830---2026-12-27) — 在开发时验证仪表盘总额和查询范围

假设 3 笔付款合计 5,500 韩元，列表每页显示 2 笔，那么两页显示的总额都应为 5,500 韩元。缩小日期范围，排除其中一笔 3,500 韩元的付款后，即使前两行没有变化，总额也应降至 2,000 韩元。[测试示例](skills/zephermine/references/test-scenario-guide.md#표시-수치와-조회-범위)涵盖了这两种情况。

Zephermine 定义统计口径和查询上限。只开发 API 时，Iris 根据测试数据计算预期值并核对响应。开发范围包括页面时，Poseidon 还会核对页面显示的数值。为发现服务器先读取全部记录再截取一页的问题，还会检查实际执行的数据库查询是否应用了筛选条件、日期范围和分页限制。

## [v8.2.0](CHANGELOG.md#820---2026-12-27) — 在开发过程中更新测试计划

实现过程中遇到新的分支或异常情况时，先更新[测试计划](docs/workflow-guide.md#테스트를-작성하고-실행하는-시점)，再继续开发。例如，发现“再次购买”页面单独计算运费时，就在原有验收标准中补充再次购买时按折后金额应收取的运费，并同步编写测试。

Poseidon 在功能完成时检查改动及受影响的调用方，在最终集成时核对完整测试套件的结果。Minos 根据需求独立寻找反例。如果清单的备注以 `재검증 대기:`（待重新验证）开头，即使该项之前已通过，Zeus 也会将其视为尚未验证。

## [v8.1.0](CHANGELOG.md#810---2026-12-27) — 使用 Aegis 单独检查安全措施

运行 `/aegis` 即可用 [Aegis](skills/aegis/SKILL.md) 检查当前项目，也可以用 `/aegis DB 上传` 或 `/aegis 运维` 限定范围。在 Codex 中，使用 `$aegis 登录 权限` 可对照现有测试记录，确认登录用户只能查阅获准访问的数据、修改获准更改的字段。

Aegis 根据官方建议核对配置、测试和部署记录，分别列出已确认的问题、缺少证据的项目和优先措施。它不会修改文件或向目标服务器发送请求。升级时请先获取最新代码，运行 `install.bat` 或 `bash install.sh`，然后重启 CLI。

## v8.0.0 — 实现统一由 Poseidon 负责

没有设计文档也可以用 `/agent-team "添加 CSV 导出"` 直接开始实现。Poseidon 会先调研并提出方案，然后按照与有设计时相同的 Wave 执行。单独的 Daedalus 技能（`workpm`）、Orchestrator MCP 服务器和 `pmworker` 终端方式已移除。说“用 Daedalus …”时，也会由 Poseidon 处理。

更新检出目录后，重新运行 `install.bat` 或 `bash install.sh`。安装程序会清除旧服务器及指向它的注册，并保留你自己创建的 `orchestrator` 注册。如果仍需让多个 CLI 共用一个任务看板，请继续使用 v7.24.0。详情请参阅[更新日志](CHANGELOG.md#800---2026-12-27)。

## v7.24.0 — 恢复 Antigravity 和 Grok 遗漏的对话

在 Claude Code 中打开项目时，会话启动钩子会检查该项目最近 7 天的记录，并补上 Claude Code、Codex、Antigravity 和 Grok 遗漏的轮次。它使用与实时保存相同的记录标记，因此重复运行不会产生重复内容。如果 Antigravity 的 Stop 钩子漏掉了同一请求的较早回答，会在保存下一个回答时一并补上。恢复 Antigravity 对话需要 Node.js 22.13 或更高版本。

路径中包含空格、点或非 ASCII 字符的项目现在也能恢复 Claude 对话。对于 OpenCode，运行 `node hooks/opencode-recover.cjs` 可统计安装插件之前遗漏的轮次，加上 `--project-root <路径>` 则会保存。更早的对话请参阅[记录存储约定](skills/mnemo/references/record-storage.md)。更新检出目录后重新运行 `install.bat` 或 `bash install.sh`。

## v7.23.0 — 新增技能安全检查，Daedalus 改为 source-only

每次推送都会运行 `scripts/skill-safety-check.js` 检查所有受跟踪的文件，README 顶部的徽章显示结果。八条规则来自 2026 年 12 月的 skills.sh 攻击活动，该活动通过克隆技能传播 Windows 信息窃取程序。通过只表示没有发现这些特征，并不是恶意软件扫描。详见[检查范围与限制](#技能安全检查)。

Daedalus（`workpm`）现在是 source-only 模块，默认安装不再注册 `/workpm` 和 `/daedalus`。请按名称请求（“用 Daedalus …”），或使用 `--include-source-only-skills` 安装。`find-skills` 已删除。Olympus 工作流只有在你批准具体来源后才会安装外部技能。更新检出目录后重新运行 `install.bat` 或 `bash install.sh`。

## v7.22.0 — 默认安装包含 OpenCode

如果只想添加 OpenCode，请在 Windows 上运行 `install.bat --llm opencode`，在 macOS 或 Linux 上运行 `bash install.sh --llm opencode`。OpenCode 与 Claude 共享技能。专用 Mnemo 插件会把主会话中已完成的问答保存到 `conversations/YYYY-MM-DD-opencode.md`。

在 Windows 上，`scripts/opencode-local.ps1` 可以使用[独立的 Ollama 配置](docs/opencode.md)，保留现有全局插件设置。加上 `-Light` 可关闭子任务委派和自动摘要。需要注册 MCP 时，请指定 `--register-mcp`。

## v7.21.0 — Atlas 与 Mnemo 交接流程共享文件检查记录

如果项目有 TermSnap 组件地图和最新的文件归属表，就可以在验证交接文档时记录已实际检查的文件。下次运行 `/atlas` 时，只有路径、所属组件和内容都一致的文件才会沿用上次的检查结果。移动过、修改过或尚未检查的文件仍需检查。如果没有 `codemap/`，Atlas 会直接退出，不会创建目录。

Zeus 在报告成功之前会核对本次运行的验证记录。即使旧实现仍然存在，Codex 也会从公开入口追踪调用路径，确认项目实际使用的代码。

## v7.20.3 — 修正第三次盲测指出的问题和依据顺序

修正了第三次盲测发现的漏洞，以及 v7.20.2 引入的顺序问题。Aphrodite 会把对用户所给原件的确认结果写进设计简报，这样在布局完成之前，Experience Contract 就能以该记录为依据。文档写明 Aphrodite 自己查找的只有用户的 `ui` 配方；未经权利确认就进入构建的素材会标记为待移除。Zephermine 在变更契约时会一并补上测试场景，并在重建检查清单之前先更新原文判定。"章节只能通过契约变更修改"这条规则明确写出了唯一的例外：事后补写原文对照。[发行说明](CHANGELOG.md#7203---2026-12-04)

## v7.20.2 — 自有资源组合只处理用户提供的原件

Aphrodite 的自有资源组合收窄到仅安装 Olympus 就能实际运行的范围。Olympus 不提供设计候选库，也没有候选检索工具，因此去掉了候选评估和重新检索步骤。提供各页面的参考原件（自己的截图、库中元素、组件、`ui` 配方）后，Aphrodite 会逐个打开并与该页面的任务对照；不合适或打不开的原件不采用并告知用户，没有原件的页面按新设计处理。页面对应表、原件与实现的截图对照、使用权确认保持不变。[发行说明](CHANGELOG.md#7202---2026-12-04)

## v7.20.1 — 补上第二次盲测发现的漏洞

用从未见过的案例（诊所预约应用、咖啡店点单应用）重新做了盲测，并反映了结果。两个技能都找出了全部预埋缺陷，作业者指出的漏洞已修正。Zephermine 对只缺验收条件的行，会把应补充的验收条件写成建议方案；设计阶段新增的验收条件会附带测试场景；包含两个结果的句子拆成两行。Aphrodite 按固定顺序做原件对照判定，代码或资产复用要求有使用权确认记录，仍有未解决不一致的页面作为遗留问题报告，而不算完成。[发行说明](CHANGELOG.md#7201---2026-12-04)

## v7.20.0 — 减少每次会话都要读取的指令

安装程序写入 `CLAUDE.md`、`AGENTS.md`、`GEMINI.md` 的 Mnemo 规则块现在只保留何时回忆、记录和交接。具体步骤移到了随每个适配器一起安装的 Mnemo 参考文档 `references/memory-rules.md`，每个规则块缩小约四分之一（Claude 21.4 → 16.1KB，Codex 19.7 → 14.4KB，Antigravity 22.8 → 17.4KB）。编辑文件后列出该文件所依赖决定的钩子，不再输出最多 20 行，而是按有效决定、最新决定的顺序显示 5 条，并附上其余条数。根目录 `AGENTS.md` 中的技能编写参考资料移到了 `docs/skill-authoring.md`，发布用 zip 不再放在 `skills/` 里。Zephermine 对于 AI 从指定原文中排除的需求，在用户确认排除之前一律记为「未决」；对于已实现但没有验收条件来确认的部分，标为「验证缺失」。移动后的规则由未读取本仓库记忆的 Codex 交叉检查。[发行说明](CHANGELOG.md#7200---2026-12-03)

## v7.19.0 — 把需求原文和设计资源一路对照到实现

Zephermine 和 Aphrodite 现在会拿用户实际提供的资料来对照结果。把 PPT、PDF 或现有策划书指定为需求基准后，Zephermine 会在 `research-decision.md` 中记录这一点，把每条需求作为 `SRC` 行（谁、何时、做什么、得到什么结果）写入 `spec.md` 的 `## 원문 대조` 表，并把每一行判定为已反映、部分反映、排除或未决。验证的是另一种结果的验收条件不算反映：打开应用才看到的提示，不能证明没打开应用的员工收到了消息。这些行会延续到章节需求、`checklist.md` 和最终检查；Poseidon、Daedalus 和 Clio 会在「M/N proved」旁边一并报告未完全反映的原文行。同类产品调研现在也覆盖内部应用的新业务流程，并把比较过的流程与它改变的设计决定连起来。让 Aphrodite 用自有设计资源组合页面时，它会把候选与页面任务对照，没有合适的就重新搜索，仍然没有就标为新设计；采用的元素会在对应表中固定到应用位置，实现后再把原始截图和实现截图配成一对来判定。两次盲测找出了全部预埋缺陷，并发现、补上了「指定了原文却没有对照表」会被漏掉的漏洞。[发行说明](CHANGELOG.md#7190---2026-12-03)

## v7.18.0 — `/iris`：单独设计、实现和检查 REST API 与 MCP 服务器

新增 `/iris`，不必运行完整的 Zephermine 设计，就能单独处理 REST API 或 MCP 服务器。它会新写 `api-spec.md`、`mcp-spec.md`，或从现有代码反推出来，按规格实现并附带测试，然后对照规格与代码；服务器能启动时还会实际调用确认。规约直接读取 Zephermine 的 API 与 MCP 指南，不做复制。MCP 指南新增了何时选择 Code Mode 的标准。Code Mode 指 MCP 服务器只提供 `search` 和 `execute` 两个工具，由模型编写调用 API 的代码。由于按工具的开放开关、风险标注和调用上限都会消失，默认仍是按工具定义；选择 Code Mode 的规格必须写明防护手段，Argos 会检查这些内容。`/iris` 尚未进行盲测。[发行说明](CHANGELOG.md#7180---2026-11-24)

## v7.17.0 — Aphrodite 把设计反馈学进 DESIGN.md

Aphrodite 现在会记住收到的设计反馈，同样的话不必说两遍。在完整运行结束时，或用 `/aphrodite --learn-only` 单独调用时，它会收集你提过的意见（重复的优先）、你手动改过的地方和撤回的修改，排除功能缺陷和只对某个页面有意义的文案修改，然后以你的原话为理由，给出带编号的规则候选。只有你选中的编号会写入项目 `DESIGN.md` 的 `## Learned Rules`；实现前会读取这些规则，验证阶段会逐条对照页面和代码。domain-dictionary 模板中隐藏的、会破坏 mermaid 代码块的不可见字符已删除。安装程序会把 v4.3.4 已从仓库删除、但仍留在安装目录中的 `nano-banana` 技能移到备份位置。修改前后的盲测比较在三个案例上用 Claude 各运行一次。[发行说明](CHANGELOG.md#7170---2026-11-23)

## v7.16.1 — 修复 Atlas 的源码核对和 Mnemo 的记录恢复

本次更新修复了在此仓库首次运行 Atlas 时发现的问题。`/atlas` 在验证每批结果时会重新检查源文件，要求每个缺陷候选项注明对应的源码行，并排除禁止读取的路径。TermSnap 生成地图，Python 工具负责文件分批和引文核对。Mnemo 现在会保留同一秒内的不同调用，中断后也能继续移动观察记录，避免重复。MCP 安装程序会报告注册失败，并保留指定范围以外的配置。[发行说明](CHANGELOG.md#7161---2026-11-23)

## v7.16.0 — `/atlas`：一次填好现有项目的组件地图

Claude Code、Codex、Antigravity 和 Grok 现在可以使用 `/atlas`。它一次填好现有项目的 TermSnap 组件地图（`codemap/component-map.json`）：哪些文件构成一个功能、该组件负责什么、修改时哪些地方必须一起改。子代理在后台按批次读取文件，每个批次写一个结果文件；主会话把引用的 `路径:行号` 与实际文件逐一核对，再把说明合并进地图。批次只根据 TermSnap 的输出生成，`codemap/atlas/` 中的台账让运行可以中断后继续，文件改动之前读出的结果不会被接受。在没有 TermSnap 代码地图的项目中它什么也不做。之后的维护仍由 Mnemo 交接负责。发布 v7.16.0 时，尚未在实际项目中完成端到端运行。请参阅[验证范围](CHANGELOG.md#7160---2026-11-22)。更新仓库后重新运行 `install.bat` 或 `bash install.sh`。

## v7.15.0 — 只有加上 `--register-mcp` 才会注册 MCP 服务器

统一安装程序默认不再注册 MCP 服务器。已注册的 stdio MCP 服务器会在 CLI 每次启动会话时一并启动，因此在每个标签页各开一个 CLI 的工具中，一个服务器会按标签页数量运行多份。`install.bat` 和 `install.sh` 只有在加上 `--register-mcp` 时才会注册 Playwright 和 Orchestrator MCP。`--all` 用于选择目标 CLI，不会开启注册。Orchestrator 运行时仍会照常安装并构建，之后可以再注册。已有的注册保持不变：重新安装不会删除它们，也不会恢复你自己删除或停用的项目。要停止之前安装时注册的服务器，请在 CLI 中直接删除（`claude mcp remove <名称>`、`codex mcp remove <名称>`）。请参阅 [MCP 配置指南](mcp-configs/README.md)和[验证范围](CHANGELOG.md#7150---2026-11-22)。更新仓库后重新运行 `install.bat` 或 `bash install.sh`。

## v7.14.0 — 由刚修改代码的会话编写组件地图

Mnemo 交接现在会让刚修改过代码的会话来编写 TermSnap 组件地图（`codemap/component-map.json`）。代码地图的其余部分由 TermSnap 根据文件和代码生成，但哪些文件构成一个功能、该组件负责什么，需要有人写下来。项目还没有地图时，`Component map:` 一行会列出本次会话修改的文件，并要求只用这一部分开始编写地图。已有地图时，该行会指出本次会话改动的组件，以便核对其说明是否与这次修改相符。如果该行提出的事项后面没有标记（`→ 시작함:` 已开始、`→ 설명:` 已核对说明、`→ 배정함:` 已分配、`→ 보류:` 暂缓），`validate_handoff.py` 会发出警告，但不会阻止交接。不使用 TermSnap 代码地图的项目不会出现该行。另见[组件地图编写方法](skills/mnemo/references/component-map.md)（韩文）和[验证范围](CHANGELOG.md#7140---2026-11-22)。更新后请重新运行 `install.bat` 或 `bash install.sh`。

## v7.13.0 — 核对同一功能在不同入口的行为

在 Claude Code、Codex、Antigravity 或 Grok 中输入 `/consistency-audit 恢复会话` 即可检查现有功能。即使没有代码改动，也能对照各入口在相同输入下的结果，并标明行为冲突、重复实现的业务规则及设计上允许的差异。[用法](skills/consistency-audit/SKILL.md)

## v7.12.0 — 复用 LLM 提供商连接设置

新增 [llm-provider-setup](skills/llm-provider-setup/SKILL.md)，将最新模型获取、模型 ID 手动输入、按模型配置推理选项、API 密钥和连接测试整理为可复用流程。技能遵循现有安装策略，以 source-only 方式提供，默认启用的技能数量不变。更新后请重新运行 `install.bat` 或 `bash install.sh`，再用自然语言指定该技能。另见[验证范围](CHANGELOG.md#7120---2026-11-18)。

## v7.11.0 — 状态变更可靠性与技能间的一致性

涉及状态变更的功能现在会将适用的幂等性、原子性、部分成功后的恢复、消息重复消费和数据一致性要求纳入现有验收标准与QA。[可靠性契约](skills/code-reviewer/references/reliability-contract.md)连接规划、实现、界面状态、审查和验证的职责。单一数据库内的功能优先使用现有事务与约束，不会一律要求分布式架构。

Minos和Zeus在没有UI的任务中使用现有API与worker测试。必需的UI检查未执行时，仍记为未完成。技能审查保留了独立调用所需的重复指令。`command-creator` 和 `manage-skills` 仅针对符合条件的技能，将可选的 `autoresearch` 作为source-only模块直接读取，并经实际行为评估后采用。记忆记录实际编写内容的CLI，默认保存在项目根目录；明确获准提升到共享存储时，也会保留原始来源。

已使用安装后的Codex技能通过3个隔离worker案例（顺序重复、并发投递、输入冲突），并实际执行记忆整理、手动记录和共享提升。这些结果不代表生产数据库或消息队列的保证，也不是性能提升的测量结果。更新后请重新运行 `install.bat` 或 `bash install.sh`。另见[验证范围](CHANGELOG.md#7110---2026-11-17)。

## v7.10.0 — CI审计与公开网站交接

Minos新增 `/minos --ci-audit --limit 30`，用于分析CI执行历史、耗时和失败原因。该模式只分析并报告，与QA生成和修复流程分开；区分重试attempt、并行任务的实际经过时间和未测量数据，不修改工作流或重新运行CI。请参阅[CI审计契约](skills/minos/references/ci-audit.md)。

公开的商业与服务网站现在会将服务内容、目标访客、有依据的文案、CTA结果和上线条件从规划传递到设计、实现和验收。Aphrodite负责页面代码与视觉检查，Poseidon或Daedalus负责功能连接与集成。Minos的实际行为测试、SEO与Themis的专项审计、Clio的上线准备判定分别保留各自证据，不会混为全面通过。管理界面和内部工具不强制添加营销区块或生产上线检查。详见[公开网站指南](skills/design-plan/references/public-site-guide.md)。

状态转换和复用方案也会交给实现者，缺陷按观测证据排序，并保留现有验收标准和重试上限。验证覆盖合成CI导出数据、本地浏览器QA和已安装的Codex技能，不代表生产CI、法律审查或真实上线的全面认证。更新后请重新运行 `install.bat` 或 `bash install.sh`。另见[验证范围](CHANGELOG.md#7100---2026-11-17)。

## v7.9.2 — 修复Windows notify中转时的JSON损坏

修复了Codex-Mnemo notify中转时JSON引号丢失的问题。PowerShell 5.1和PowerShell 7的`Legacy`模式在向另一个进程传递参数时可能破坏JSON。安装程序会备份并修复已知的Mnemo、TermSnap中转脚本，同时保留原有通知流程。`--check`现在会报告已知的不安全转发代码，但它仍是静态安装检查，不能证明实际保存成功。已通过PowerShell 5.1、7和7 `Legacy`运行实际安装的脚本，确认输入、回答及TermSnap通知中的会话ID得到保留。请在受影响的电脑上更新并重新运行`install.bat`。TermSnap重新生成中转脚本后也需要再次安装。[Codex-Mnemo用法](skills/codex-mnemo/SKILL.md)。

## v7.9.1 — 先为主要工作内容留出空间

Aphrodite 先确定主要工作区域的位置和大小，再安排页头与操作控件。功能页面的页头默认从一行开始，筛选、编辑工具和批量操作放在作用对象附近。线框图和实际渲染都检查顶部总高度、可见内容以及放大文字后的布局。在390px宽的采购订单列表中，正文保持16px，首条记录的起始位置从470px上移到228px，首屏完整显示的记录从2条增至3条。放大时发现的问题保留了原始结果，并在完善指引、修复示例后重新验证。本次验证限于 Phase 2 线框图。[前后对比](docs/research/2026-11-15-aphrodite-main-first-eval/comparison.html) · [实测结果与限制](docs/research/2026-11-15-aphrodite-main-first-eval/result.md)。

## v7.9.0 — 设计从目标倒推并做减法：Zephermine 的倒推检查与 Aphrodite 的文字预算

Zephermine 会把访谈中问到的截止日期写进 spec 的 `기한·제약` 一行。在进入详细设计之前（Step 15），它把说不出对成功标准或问题有何贡献的计划项归为“省略、替代、延后”并移出计划，再站在决策者的位置用一段话给出“采纳、有条件采纳、退回”的判断。问题、步骤和产出文件都没有增加。Aphrodite 减少界面上的文字。区块目录新增文字预算（页面头部只放标题、一项辅助信息和主要操作；区块内的说明句默认为 0），eyebrow、副标题和说明行改为可选元素。线框图关卡在评判五项标准之前先删减区块和文案，并以“去掉说明句后是否仍能看懂”来判断清晰度。在同一示例上的盲测中，首屏的说明句降为 0。最初的规则连“待填充区域”也删掉，使屏幕下半部分空白，因此改为保留该页面类型的骨架。执行者反复指出的含糊之处也一并理清：没有合适的 Interface Mode 时记为 `Mode: 없음`；契约校验仅因目的或范围未决而失败时，以 `결정 대기`（等待决定）结束，而不是算作通过。验证范围是一个首次使用仪表盘示例，执行到线框图阶段；落地页尚未验证。

## v7.8.1 — 契约模板补上角色小节，删除行业调色板 CSV

这是 v7.8.0 的两项后续。第一，Experience Contract 模板加入了 `## System Roles` 和 `## Role Variants`。声明 System Roles 时验证器会要求 Role Variants，但模板里没有这两个小节，盲测时无法判断 Phase 2 草稿是否应包含它们。新增的测试会核对验证器可能要求的每个小节都在模板中。第二，删除了行业调色板 CSV。之前清理后只剩 9 行冷门行业（NFT、量子计算、无人机调度，其中 3 个霓虹色），不带 `--type` 运行时，3 个候选中有 1–2 个来自这里。`select-diverse-palettes.js` 现在只从 motion-first 手册的 11 条色彩通道中挑选，并对通道应用此前只计算却未使用的库存色检查。

## v7.8.0 — Aphrodite 先判定请求涉及的决策层，并读取 PRODUCT.md

Aphrodite 在读取任何内容之前，先判定请求涉及哪一层决策（strategy、scope、structure、skeleton、surface），写在简报第一行；该层详细读取，更基础的层只读摘要。摘要是新增的根目录 `PRODUCT.md`（不超过 60 行），记录目标用户、首要任务和不做的内容，每项决策标注 `사용자`（由人决定）、`AI 권장`（AI 推荐，未确认）或 `미결`（未决）。上游规划文档只有记录了人的确认时才算由人决定。如果请求的是上游已排除的功能，Aphrodite 会在线框图之前停下，只提交一项范围决策。Experience Contract 新增可选的 `## Open Decisions` 表，目的或范围未决时不进入实现。没有数据的用户的仪表盘不再默认以 4 张 KPI 卡片开始，修复了设计数据库中损坏的两行，并可通过 `/aphrodite <planning_dir>` 接收 Zephermine 规划。所有 CLI 在 UI 工作前都会同时读取 `DESIGN.md` 和 `PRODUCT.md`。在同一示例上进行的改造前后盲测中，每次运行读取的工具文档从 2,277–2,569 行降至 813–1,730 行（[评估](docs/research/2026-11-04-aphrodite-eval/after.md)）。

## v7.7.0 — Argos 最终复查

Argos 完成初次检查和获准的修复后，即使没有发现缺陷，也会进行一次独立复查。它会重新审查选定范围，并再次运行适用的核心流程以及正常、拒绝和边界值案例。新发现的缺陷进入现有修复循环；最终复查默认最多两轮。报告分别记录发现、修复、复查证据和未运行的检查。修复后的最终复查未完成时，不会判为 PASS。只读和指定阶段的范围保持不变。说明和安装相关检查已通过，新的流程尚未在实际项目中验证。

## v7.6.1 — 修复两处更新提示（发布后立即安装时的误报、会话启动时从未出现的提示）

第一，更新检查只要远程 `VERSION` 与本地不同就提示有新版本。推送后几分钟内，GitHub 原始文件可能仍返回旧的 `VERSION`，所以发布后立即安装时，会针对一个更低的版本显示“New version available”。现在按数字比较，只有远程更高时才提示（7.10.0 高于 7.6.0），并忽略旧检查留下的“指向更低版本”的缓存。第二，会话启动时的更新提示从未出现过。已安装的钩子在 CLI 配置目录（例如 `~/.claude/hooks`）中运行，却在旁边查找 `scripts/update-check`，而那里没有这个文件；它还把提示写到 stderr，而 Claude Code 并不保证会显示以退出码 0 结束的钩子的 stderr。现在安装程序会把仓库位置记录到 `~/.skill-olympus/repo-root`，钩子通过这条记录找到检查脚本，并把更新提示和 Mnemo 错误数提示合并成一个 `systemMessage` 返回，这是钩子文档指定的面向用户的消息字段。因此，会话启动时现在会真正向 GitHub 检查版本（最多每小时一次，5 秒超时），这与隐私政策草案中已写明的行为一致；如需关闭，请设置 `OLYMPUS_UPDATE_CHECK_DISABLE=1`。安装程序自己的提示改为“New version available: vX, installed vY”。请运行一次安装程序，以便记录仓库位置。

## v7.6.0 — Aphrodite 实测韩文换行，新增多屏移动应用规则，不再重写未变化的对话文件

本次有三项变化。第一，Aphrodite 现在会实测韩文换行。从 hanmariyang/giting-skills 的 hangul-wrap v0.2.2（MIT）移植的 `skills/design-plan/scripts/wrapcheck.mjs` 在 Chromium 系浏览器中读取每个字在屏幕上的位置来重建每一行，找出一个词被拆到两行的地方和溢出的文字；把 `--text` / `--zoom` 设为 200% 时，还会找出按钮文字被截断、点按落到别的元素上的地方。只需要 Node 22 及以上和 Chrome、Edge 或 Chromium，不用安装任何包。与原脚本相比改了四处：会查找 Windows 的 Edge 和用户目录下的 Chrome；等待网页字体超过 `--font-timeout`（默认 3000 ms）就停止（遇到永远加载不完的字体时，原脚本不会结束）；在 load 事件之后再等待 `--wait`；帮助中写明了这两个选项。`references/korean-line-break.md` 按位置给出处理方式（标题 `keep-all` + `text-wrap: balance`，正文 `keep-all` + `text-wrap: pretty`，窄单元格不加 `keep-all`，代码和 URL 用 `overflow-wrap: anywhere`，不用 `break-all`），Phase 6-4 在 360、390、768、1280 px 下测量。第二，对于用户会创建或预约某些东西的多屏移动应用，Aphrodite 会在固定阶段读取 `references/korean-mobile-app.md`。这份文档移植自 vmc-inner-circle/k-style-ui-ux v0.18.1（MIT）的规则，包括：为每个对象填写创建、查看、编辑和结尾（结果页）的流程闭环；决定每个页面信息顺序的人物卡；所有页面都引用的一张事实表；按首屏主角划分的首页 7 种、详情 6 种、列表 6 种页面类型（根据 37 个韩国应用和 57 个移动网站的 296 个页面归纳）；底部按钮、按钮文案、徽章、选中状态等韩国应用规则；只采用两个以上应用共有的市场惯例；以及 P0/P1 检查清单。Experience Contract 新增可选的 `## Object Flows` 和 `## Scenario Facts` 两节，校验脚本会判定没有结果页就结束的流程失败（最后一列是该对象自己的查看页、创建页或 `n/a`）。插件的脚本、品牌调色板和图片搜索都没有引入；其图片搜索会抓取 Bing 结果页并允许使用有版权的照片。第三，会话启动时的恢复不再重写未变化的文件。以前每次启动和压缩时，都会用相同内容重写 72 个 Codex 对话文件和索引，只改变了修改时间。现在只有字节不同时才写入日期文件，两个恢复脚本在索引的 JSON 值相同时都不再写入。

## v7.5.6 — 防止旧会话输入恢复时重复保存，移除 Chrome DevTools 和 GitHub MCP

Mnemo 从没有记录标记的 2026-10-12 之前的会话中恢复漏存的用户输入时，会根据当天的对话文件里是否已有相同文字来判断是否已保存。这个比较只认 `User` 标题后恰好一个空行的情况，而旧钩子有时会多写几个空行，于是已保存的输入看起来像是漏存，全时段恢复（`--all`）可能会再保存一次。现在会忽略空格和换行的差异，比较整条 User 记录的正文；只与另一条记录开头相同的消息仍算作新输入。在本仓库上，全时段试运行现在写入 0 条。另外，删除了原本可选安装的 Chrome DevTools 和 GitHub MCP 配置。`install-mcp` 脚本的列表和按名称安装中不再提供它们，`--all` 也不再安装 Chrome DevTools。安装指南和智能设置推荐中也去掉了 GitHub MCP，可选 MCP 现在只有 Context7。已有的注册不受影响，完整卸载仍会清理旧的 `chrome-devtools` 注册。

## v7.5.5 — 修复 Claude Code 回答过程中发送的消息未写入对话记录的问题

在 Claude Code 回答过程中发送的消息没有写入对话记录。从 v7.0.5 起，提示钩子会把与上一条 `prompt_id` 相同的输入当作重复丢弃，而不比较内容；回答过程中发送的消息很可能带着正在进行的轮次的 `prompt_id`（这是推断：官方文档没有说明排队的消息何时触发钩子）。此后的会话中，这类消息 9 条丢了 8 条，而同一 Claude Code 版本更早的会话 15 条全部保存。本应补上这些缺口的会话启动恢复只恢复回答文本，也找不到 `CLAUDE_CONFIG_DIR`（如 TermSnap 账户文件夹）下的原始会话，因此丢失没有任何提示。现在 Stop 钩子会在原始会话中查找上一次回答之后的用户输入，把漏存的输入按发送时间保存在回答之前。会话启动恢复会同时查看 `CLAUDE_CONFIG_DIR` 和 `~/.claude`，并补上漏存的用户输入。回答每轮只恢复最终回答：不写入工具调用之间的进度说明，最近 10 分钟内有更新的会话中未结束的轮次留到下次运行。保存钩子没有收到输入时，不再静默退出，而是记录到 `.claude/mnemo-errors.log`。自动恢复范围是最近 7 天；更早的缺口请运行 `skills/mnemo/scripts/reconcile_conversations.py --project-root <项目> --days <天数>`。其他 CLI 的保存方式没有变化。

## v7.5.4 — 不再作为 Claude Code 插件市场分发

本仓库不再作为 Claude Code 插件市场使用。已删除 `.claude-plugin/marketplace.json`、`plugin.json`，以及只读取这两个文件的 `scripts/build_plugins.py`。通过插件方式安装时，103 个公开技能会全部以 `/skill-olympus:名称` 启用（安装器只启用入口技能，其余 78 个保持为 source-only 模块），而且不会安装任何 Mnemo 钩子、MCP 和规则。现在唯一的安装方式是 `install.bat`/`install.sh`。如果你曾用 `/plugin marketplace add` 添加过本仓库，本机已有的副本仍可使用，但不会再更新；请在 `/plugin` 中删除它，然后运行安装器。版本只由 `VERSION` 管理（`scripts/bump_version.py`），测试会检查它与 CHANGELOG 最新版本一致。

## v7.5.3 — 修复 Mnemo 在 Windows 上的保存错误，以及 CLAUDE_CONFIG_DIR 中规则未更新的问题

在 Windows 上，Mnemo 替换状态文件（如 `.grok-events.json`）的瞬间，如果另一个 Mnemo 进程正在检查该文件，保存会以 `EPERM` 失败。以 4 个并行方式运行测试时，Grok 并发保存测试 120 次中失败 9 次。内容已在待处理文件夹中，会在下一次保存时写入，但钩子以错误结束。现在会短暂等待后重试，同样条件下 120 次中失败 0 次。另外，当 Claude Code 使用 `CLAUDE_CONFIG_DIR`（如 TermSnap 账户文件夹）时，安装程序只在 `mnemo install.js --check` 失败时才更新该文件夹的 `CLAUDE.md`，而这项检查只确认规则块是否存在。因此，只修改了规则模板的版本不会同步到该文件夹。现在会将规则块内容与模板比较，下次安装时即会更新，规则块之外你自己写的内容保持不变。测试在设置了 `CLAUDE_CONFIG_DIR` 或 `APPDATA` 的环境中也不再写入真实的 Claude 和 Devin 配置。

## v7.5.2 — 修复 Windows 上 Mnemo 并发保存偶尔失败的问题

当另一个进程正在删除或重命名待处理文件或锁文件夹时，Windows 可能返回 `EBADF` 或 `EPERM`，而不是"不存在"，存储边界检查因此拒绝了项目根目录。在同时保存 13 条记录的测试中，60 轮里有 5 轮（约 8%）出现这种失败；由于发生在写入待处理文件之前，失败的那一轮对话也不会进入重试队列。现在会短暂等待后重新检查，始终无法读取的条目仍会被拒绝。五个 CLI 适配器均已适用。

## v7.5.1 — humanizer 附带上游许可证声明

humanizer 技能所基于的两个项目（[blader/humanizer](https://github.com/blader/humanizer)、[im-not-ai](https://github.com/epoko77-ai/im-not-ai)）的 MIT 许可证原文已作为 `LICENSE.upstream-humanizer` 和 `LICENSE.upstream-im-not-ai` 加入。原文未作修改，会随技能一起安装。技能规则没有变化。

## v7.5.0 — humanizer 韩语模块与 im-not-ai 最新版对齐

humanizer 的韩语模块已按 [im-not-ai](https://github.com/epoko77-ai/im-not-ai) `b37e020` 重新同步。模式共 84 个，新增了实测中最强的信号——“A가 아니라 B”（不是 A 而是 B）句式。推测和义务表达不再改成断定或建议，只变换形式或移动位置；医疗、法律、政策和谈判文书保留委婉表达。人比 AI 更常用的表达只在密集出现时才修改。自检会比较委婉标记、义务标记和连接词尾逗号的数量，并确认内容锚点（必须保留的事实、数字和名称）仍在。与这些规则矛盾的示例已重写。上游脚本和多代理结构没有移植，也没有用上游语料测量改写质量。

## v7.4.3 — 先给出研究与推荐方案，保留失败和恢复状态

设计先给出依据、推荐方案及其取舍，并在阶段切换与恢复执行时沿用已有回答。Argos 和 Minos 在原有修复上限内使用共通的根因调试流程；Zeus 保留最终评级、探索性 QA 失败和已用重试次数，核对旧路径状态的恢复依据后再继续。Chronos 区分 `Complete`、`Blocked` 和 `Exhausted`。评审和工作者交接保留原有范围与基线，autoresearch 不采纳缺乏依据的修改或受到优化反馈污染的评估结果。[工作流改进记录](docs/research/2026-10-28-superpowers-olympus-improvements.md)和[设计与恢复验证记录](docs/research/2026-10-28-olympus-proposal-first-improvements.md)说明了检查结果与边界。尚未证明访谈耗时缩短，也未在所有 CLI 上运行完整的产品开发流程。

## v7.4.2 — Context7 改为可选安装

集成安装器现在只为 Claude、Codex 和 Antigravity 默认注册 Playwright，Grok 共享 Claude 的安装。已有的 Context7 注册、指定名称的安装和独立 MCP 脚本的 `--all` 选项均保留。Zephermine 的章节模板取消了 Context7 必需项，优先核对项目依赖版本、现有代码并查阅对应版本的官方文档。安装指南和资源推荐同步更新。安装器、策略、通用 frontmatter 和模块路径检查共 53 项通过。详见 [MCP 设置指南](mcp-configs/README.md)。

## v7.4.1 — 主智能体负责分工，工作者负责实现与相关测试

Poseidon 和 Daedalus 的主智能体负责分工、依赖协调、验证和最终整合，工作者负责实现与相关测试。任务按照需要共同判断的责任范围划分，不再为了满足固定人数或文件数而拆分。相关修复和复测由同一工作者继续处理；有顺序依赖的任务交给一名工作者或依次分配。主智能体直接实现仅作为无法委派或委派失败时的后备路径。Zeus 遵循同一约定，并在选择可选 MCP 路径之前读取通用 PM 指令。任务状态由主智能体更新，保留每个 Wave 的评审和触发线判定。已完成 73 项回归检查、5 项技能格式检查及独立分工场景审查；实际产品的质量、速度和成本改进尚未测量。详见[工作流指南](docs/workflow-guide.md)。

## v7.4.0 — 在执行过程中调整方法，分别记录任务恢复与改进效果

Poseidon 和 Daedalus 在重试前先判断失败原因。明确的实现缺陷直接修复；有证据表明上下文、任务拆分或工具顺序存在问题时，才在原有重试预算内比较调整方案，并保留当前执行引擎。即使任务恢复成功，如果输入条件已改变，也会记为 `recovered + unverified`，不把成功直接归因于执行方法的改进。Mnemo 在交接时保存证据和适用条件。本次更新补充的是技能执行流程，没有新增执行引擎。

Minos 根据当前需求和规范决定修改实现还是测试。Zephermine 保留需求尚未验证的状态，把可复现的 AI 评估条件传入各节验收标准，再由 Argos 核查证据。Daedalus 对不改变处理流程的小范围修改使用现有契约和测试进行验证。相关回归检查 56 项通过；执行调整的两类案例共运行 3 次，也验证了 Codex 通过全局目录加载模块的路径。尚未证明普遍的质量、速度或成本提升。[验证记录](docs/research/2026-10-22-execution-adjustment-validation.md)・[Builder 工作流比较](docs/research/2026-10-22-builder-workflow-implementation-validation.md)。

## v7.3.0 — 在计划中设定触发线，并在实现的每个节点判定

Zephermine 的计划现在会设定触发线（tripwire）：在做决定时就事先定好的"重新审视条件"。在 `## 전략 선택` 下，计划要为客观指标写明计量位置和判定区间（实现中、上线后），再写出早期信号、继续条件、调整阈值和考虑停止的条件。每个数字都要标明是附有出处的"已验证"，还是写明验证方法和时间的"假设"；从实测基线中选出的阈值仍然是假设。风险最高的假设会拆成没有依赖的独立分节，在第一个 Wave 中判定。判定由实现编排器在各自的节点进行：Poseidon（`/agent-team`）在每个 Wave 的代码评审之后、下一个 Wave 开始之前判定，Daedalus（`workpm`）在风险假设任务完成后和工序检查前判定，Chronos 每个循环判定，一旦触及调整或停止审视线，就把剩余问题作为产品决策搁置。Zeus 不会停下，而是记入决策台账，并把停止审视放在报告最前面。阶段由负责人标定，决定由判定者做出；已经触及的阶段不会因事后移动阈值而被抹去。安全和法律类指标不等审视，立即关闭。Athena 也会给 GO 和 CONDITIONAL GO 的结论附上同样格式的触发线。让只拿到指南的执行者做盲测审查时，对方找出了示例执行记录中预埋的全部缺陷，包括看到结果后才调低的基线。272 项 Node 测试通过。

## v7.2.1 — 字体加载验证不再以 `document.fonts.check()` 为依据

字体加载验证说明不再信任 `document.fonts.check()`。对于没有任何 `@font-face` 声明的字体名，即使文字正在回退到系统字体，这个调用也会返回 `true`；v7.2.0 修复的 Pretendard 错误正是因此通过了检查，而 computed `font-family` 也只是原样返回声明值。Aphrodite 的 `DESIGN.md` 指南和 `ui-ux-auditor` 的排版检查现在要求从所加载的 CSS 中照抄 family 名称（jsDelivr 可变 CSS 为 `'Pretendard Variable'`，静态 CSS 为 `Pretendard`，GOV 为 `'Pretendard GOV'`），并以 `document.fonts.load()` 的结果加渲染宽度比较来判定；指南中附有可直接运行的判定代码。把修订后的段落单独交给执行者做盲测审查时，对方找出了预埋的缺陷，也发现了第一版判定代码的误判：拉丁字体在前的标题字体栈中，即使名称写错也会显示为已应用。现在判定代码以实际字重测量不含空格的句子，并与去掉待检字体后的字体栈比较。照原样运行指南中的代码，名称正确时加载 5 个 face，错误时为 0 个。265 项 Node 测试通过。

## v7.2.0 — 视频 brief 类型、应用宣传截取与信任优先设计配方

`/video-maker` 新增 brief 类型和 Capture 阶段。默认是 `narrated`；`motion-short` 制作约 10 秒、无旁白和字幕的动态短片；`app-promo` 在写脚本前先录制真实界面：发布影片使用截取的页面，应用演示先确定性回放，再在后期加入虚拟镜头。截取失败时会停止，而不是伪造界面。韩语旁白有了安全默认值：没有韩语音色的 Kokoro 不再使用，Typecast 返回词级和字级时间戳，新增 Gemini TTS 提供方，已知 TTS 脚本时先做强制对齐，再考虑自由转写。渲染 QA 现在以数值测量冻结帧和响度，并为每个生成或截取的素材记录哈希。HeyGen HyperFrames 模块参照已对齐 v0.8.168：该版本移动了 storyboard 和 script 格式文件的位置，CLI 运行需要 `HYPERFRAMES_SKIP_SKILLS=1`。Aphrodite 的 `frontend-design` 模块新增 `corporate-trust` 风格配方，仅在面向受监管行业、B2B 或公共采购且有真实数据或认证时作为条件候选。信任优先的界面只要在 `DESIGN.md` 中写明理由，就可以使用系统字体栈或 Pretendard 500–600 字重的标题；Trust & Authority 风格不再使用闪动的指标，改为几乎静止的动效。10 个配方中的 36 处字体栈加入了 `Pretendard Variable`：jsDelivr 可变字体 CSS 只声明了这个名称，此前韩文会悄悄回退到系统黑体（同一句话宽 446.8px，而不是 389.3px），新的契约测试会发现这种错误。265 项 Node 测试通过。

## v7.1.1 — 修复 Mnemo Doctor 的误报和漏报

Mnemo Doctor 和 recall 现在用同一套共享规则读取元数据行和条目名称，修复了在一个含 467 条记忆的项目中报告的误报和漏报。带有 `- **Date**:` 等粗体头部的条目不再按小标题拆分，旧式 `### NNN-slug` 标题链接在 Doctor 中的解析方式与 recall 完全一致。写在状态行下方几行的替换原因也能被识别。指向不存在条目的 `depends-on` 会被计数，仍依赖自己已完全替换之条目的 `CURRENT` 会被单独指出。两种工具此前都会跳过的 UTF-8 BOM 条目文件现在可以读取。大小检查排除点前缀派生文件和备份文件夹，`--fix`/`--promote-structure` 会备份原始字节并保留 CRLF 换行。韩文字段名不会被接受而是被报告，因为 recall 和其他 CLI 只读取标准名称。修复通过共享的 Mnemo 脚本同时适用于五个 CLI。260 项 Python 检查已通过；在报告该问题的项目中，未解析的生命周期目标从 13 降为 0，无原因的替换从 16 降为 0。

## v7.1.0 — 查询 Codex 工作者历史

通过 PM 的准确会话 ID 查找直接及嵌套的子智能体，只读查询消息、工具调用、执行结果和报告，并返回原始行号。用户通过 `/fork` 分支后的对话也会保存，恢复时排除继承的父会话轮次。此查询功能仅支持 Codex。v7.0.5 的统一保存修复继续适用于 Claude Code、Codex、Grok、Antigravity 和 Devin。74 项检查已通过，并验证了已安装 hook 的执行和实际工作者历史查询。

## v7.0.5 — 修复对话保存遗漏

Claude Code、Codex、Antigravity、Grok 和 Devin 的 Mnemo 使用统一的保存逻辑。短回复 `OK`、回答前的追加输入及含反斜杠的原文都会保留。写入失败的内容存入 `conversations/.mnemo-pending/`，在下次保存事件中重试。Claude 在确认回答正文已保存后才登记 UUID。Devin 仅在上一条提示对应的数据库行范围内读取延迟出现的回答。

所有保存适配器都需要 Node.js，Devin 的回答读取还需要 Python 3。Windows 的 250 项测试、已安装适配器的 24 项测试，以及实际 Claude、Grok、agy、Devin 的 `OK` 保存验证均已通过。重新安装所用的代码也已更新。详见[统一保存契约](skills/mnemo/references/record-storage.md)。

## v6.17.0 — 验收标准成为带 ID 的约定

设计与实现现在共享带名称的约定。zephermine 为每个分区的验收标准分配固定 ID（`AC-NN-k`），写明可观察的行为、依据和验证方式，汇总到 `checklist.md`，并检查每个问题都有 AC、每个 AC 都能验证、AC 之间没有矛盾。Poseidon、Daedalus 和 Chronos 在同一个 `checklist-status.md` 台账中记录进度（`proved` 需要实际执行的证据，只有全部为 `proved` 才算完成），Argos 重新执行这些证据进行核查（Phase 4A），Clio 把未达成的 AC 计为 NO-GO 原因。`api-spec.md` 现在从每个页面显示和操作的内容出发，所有列表接口都必须分页，错误使用统一的编码格式，列表的筛选和排序列会回填到索引计划中。Poseidon 的所有权检查改为与开始时的基线比较，而不是 `HEAD~N`；autoresearch 用从未参与优化的 holdout 输入做最终判定。删除了与同名技能重复的 6 个自定义代理（代理源 42 → 36）。

[更新日志](CHANGELOG.md)

## v6.14.1 — 按能否运行而非名称判断 Python

钩子和安装检查不再把只有名称的 Python 误认为可用的解释器。Windows 上的 `python`、`python3` 可能是出现在 PATH 中却无法运行的应用商店别名，而 macOS 默认只有 `python3`。锚点索引重建钩子和 API 校验钩子现在使用 `python`、`py`、`python3` 中第一个真正能运行的命令，因此不再跳过重建或报告虚假的语法错误，在包含空格的项目路径下也能正常工作。`install.js --check` 会说明如何安装 Python 或关闭这些别名；只有三者都失败时，代理才会报告交接工具不可用。

[更新日志](CHANGELOG.md)

## v6.14.0 — Mnemo 交接中的组件地图检查

在存在 TermSnap 组件地图（`codemap/component-map.json`）的项目中，`create_handoff.py` 会写入一行 `Component map:`。它读取 TermSnap 生成的 `codemap/components/owners.json`，报告本次会话的文件中没有归属组件的文件、需要重新生成地图的文件以及地图错误。若这些结果既没有 `→ 배정함:`（已分配）也没有 `→ 보류:`（暂缓），`validate_handoff.py` 会发出警告。没有地图的项目不会出现该行。技能只读取契约文件，不修改地图，也不重新实现 TermSnap 的源文件判定规则。此外还修复了以点开头的文件夹（`.github/…`）路径丢失开头的点、从而被 Files Modified 和锚点查询遗漏的问题。

[更新日志](CHANGELOG.md)

## v6.13.0 — Mnemo 标签保留字段

标签行的保留字段在 `arch:NNN` 之外新增 `learned:NNN` 和 `gotcha:NNN`。当**当前会话**修改过的记忆条目编号未出现在标签行中，或被写成 `arch-057` 这样的连字符形式时，`validate_handoff.py` 会发出警告。会话通过交接来源中的 `session <uuid>` 确定，因此不会混入同一天其他会话的条目。Windows 使用 `install.bat` 更新，macOS/Linux 使用 `bash install.sh`。

[更新日志](CHANGELOG.md)

## v6.12.0 — Mnemo 更新

Claude Code、Codex、Antigravity 和 Grok 的 Mnemo 适配器现已包含专用的会话学习、项目本地技能改进及对比评估流程。单独安装无需共享的 `skill-evolve`、`autoresearch` 或 `memory-distill` 技能。交接时通过 `--origin` 和 `--origin-source` 成对传入已确认的需求与证据，不再推测来源。Windows 使用 `install.bat` 更新，macOS/Linux 使用 `bash install.sh`。项目规则自动初始化和 doctor 候选改进集成尚未实现，LLM 改进判断质量尚未测量。

[专用流程](skills/mnemo/references/self-improvement.md) · [更新日志](CHANGELOG.md)
