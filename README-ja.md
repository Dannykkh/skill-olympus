**言語:** [English](README.md) | [한국어](README-ko.md) | 日本語 | [简体中文](README-zh-CN.md)

# Skill Olympus

### コーディングエージェントに、動き続けるプロダクトチームを。

設計、実装、監査、テスト、文書化、そして次のセッションへの引き継ぎまで。
CLIが備えるネイティブエージェントは、そのまま活用します。

[![Stars](https://img.shields.io/github/stars/Dannykkh/skill-olympus?style=flat)](https://github.com/Dannykkh/skill-olympus/stargazers)
[![Forks](https://img.shields.io/github/forks/Dannykkh/skill-olympus?style=flat)](https://github.com/Dannykkh/skill-olympus/network/members)
[![Latest release](https://img.shields.io/github/v/release/Dannykkh/skill-olympus?display_name=tag)](https://github.com/Dannykkh/skill-olympus/releases/latest)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Skill safety check](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml/badge.svg?branch=master)](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml)
[![Website](https://img.shields.io/badge/website-live-E4B700)](https://dannykkh.github.io/skill-olympus/ja/)
![Claude Code](https://img.shields.io/badge/Claude_Code-supported-D97757?logo=anthropic&logoColor=white)
![Codex CLI](https://img.shields.io/badge/Codex_CLI-supported-412991?logo=openai&logoColor=white)
![Antigravity CLI](https://img.shields.io/badge/Antigravity_CLI-supported-4285F4?logo=google&logoColor=white)
![Grok Build](https://img.shields.io/badge/Grok_Build-supported-000000)
![OpenCode](https://img.shields.io/badge/OpenCode-supported-383838)
![Devin CLI](https://img.shields.io/badge/Devin_CLI-Claude_skills%2BMnemo-6A5ACD)
![OpenClaw](https://img.shields.io/badge/OpenClaw-skills--only-5B4B8A)
![Hermes Agent](https://img.shields.io/badge/Hermes_Agent-skills--only-8A5A44)

Skill Olympusは、**Claude Code**、**Codex CLI**、**Antigravity CLI**、**Grok Build**、**OpenCode**を使う
個人開発者向けの実践的なハーネスです。Devin CLIはClaudeのスキルを読み込み、専用の
Mnemoフックで会話を保存できます。必要な専門機能やZeusの一括ワークフローを利用できます。

```text
/zeus "React、Spring Boot、PostgreSQLで小規模な在庫管理SaaSを作って"
```

一つの依頼から、保存可能な設計資料、実装、監査、実行テスト、根拠付きレポートまでを
つなげます。ターンを使い切っただけでは、完了と判定しません。

[クイックスタート](#クイックスタート) · [ワークフローを選ぶ](#ワークフローを選ぶ) · [CLI対応](#cli対応) · [Englishの詳細版](README.md)

> Olympusは、大量のプロンプトを常時読み込む仕組みではありません。普段は22個の
> 入口だけを公開し、下位モジュール77個は必要になった時点でカタログから読み込みます。

---

## Olympusを使う理由

| やりたいこと | Olympusが加えるもの |
|---|---|
| **一文からプロダクトを作る** | `/zeus`が設計、実装、監査、実行環境、テスト、最終レポートを一つにつなぐ |
| **途中で止まらない修正ループ** | `/chronos`が FIND → FIX → VERIFY を繰り返し、失敗やブロッカーも正直に記録する |
| **仕様どおりに作れたか確かめる** | `/argos`が仕様、コード、API、QAシナリオ、図、セキュリティ境界を照合する |
| **ブラウザテストを実際に動かす** | `/minos`がPlaywrightシナリオを生成・実行し、上限付きのループで失敗を直す |
| **セッションをまたいで記憶する** | `mnemo`がタグと根拠から会話の文脈を探し、既存の記憶を整備し、ハンドオフで作業をつなぐ |
| **開始時のコンテキストを軽くする** | 少数の入口から、必要なsource-onlyモジュールだけを読む |

公開スキルソースは105個です。標準のallowlistは共通の入口22個とランタイム用アダプター6個の
計28個です。統合CLIでは24個または25個、skills-onlyホストでは22個が有効になります。
残り77個はsource-onlyです。

---

## インストール前に変わるものを確認する

統合インストーラーはグローバル環境を更新するため、ルールは他のプロジェクトにも適用されます。スキルだけでなく、カタログ、フックも対象です。MCPサーバーは`--register-mcp`を指定したときだけ登録されます。OpenClawとHermes Agentはskills-onlyです。

| CLI | 更新するグローバルルール |
|---|---|
| Claude Code | `~/.claude/CLAUDE.md` の `MNEMO` ブロック |
| Codex | `${CODEX_HOME:-~/.codex}/AGENTS.md` の `CODEX-MNEMO` ブロック |
| Antigravity CLI | `~/.gemini/GEMINI.md` の `ANTIGRAVITY-MNEMO` ブロック |
| Grok Build | `~/.grok/rules/grok-mnemo.md` とClaudeの共有ルール |
| OpenCode | `~/.config/opencode/AGENTS.md` (`OPENCODE-MNEMO`) |
| Devin CLI | Windowsでは`%APPDATA%/devin/AGENTS.md`、macOS/Linuxでは`~/.config/devin/AGENTS.md`の`DEVIN-MNEMO`ブロック。フックは`config.json`に登録 |

v6.1.2では、依頼と同じ言語での応答、`codemap/index.md`を先に確認するコード探索、記憶→会話リンク・タグ→本文→範囲を絞った元セッションの確認を共通化しました。読み取り専用の依頼ではファイルを書きません。カタログ、文書、引き継ぎ、検証は各CLIの仕組みに合わせます。

**再インストール時は管理ブロック内の編集も置き換わります。** Claude・Codex・Antigravityではマーカー外の個人ルールを残し、Grokの管理ファイルは全体を置き換えます。統合インストーラーは変更前に対象ルールとCodex設定・通知wrapperを`~/.olympus/install-backups/`へ保存します。個別アダプターのインストールには、このバックアップ処理は適用されません。

インストールの最後にルール・登録・インストール済みフックを検証し、結果を`verification.json`へ保存します。未実行の検査は`NOT RUN`と表示します。`node scripts/install-state.js restore "<manifest.json>"`で復元対象を確認し、`--apply`で適用します。Codex設定全体を含むファイル単位の復元で、インストール後の編集があれば停止します。[バックアップ範囲と検証の限界](docs/global-agent-rules.md)を確認してください。

- 個人設定はマーカー外、Grokでは別の個人ルールファイルに書きます。次回のインストールにも変更を反映したい場合は、管理しているチェックアウトの[正本テンプレート](docs/global-agent-rules.md)を編集します。
- Mnemoはプロジェクトの`conversations/`に会話のコピーを保存します。CLI起動時の環境変数`MNEMO_DISABLE=1`で保存フックを停止できますが、明示的なファイル作成やCLI本来のセッション保存は別です。
- ルールだけを外す場合は管理ブロック、またはGrokの管理ファイルを削除します。フックは残り、次回インストールでルールは復元されます。アダプター全体の[削除手順](docs/global-agent-rules.md#customize-disable-remove)では既存の会話・記憶・引き継ぎ文書を残します。
- Codexの既存インストーラーは`config.toml`の`notify`を設定し、`tui.notifications=false`, `tui.animations=true`, `tui.whimsy=false`にします。通知チェーンの保持条件と削除後の復旧は[詳細ガイド](docs/global-agent-rules.md)で確認してください。

### Codex Astraの星のエフェクトを切り替える

Codex CLIでAstraモデルを使うと、入力欄の背景に星がきらめくことがあります。以下は有効な状態のスクリーンショットです（静止画）。

![Codex Astraの入力欄に表示される星](docs/images/codex-astra-composer-stars.png)

`install.bat`または`install.sh`のCodexインストール処理は、**スピナーなどの通常のアニメーションを有効にし、星などの装飾を全プロジェクトで無効にします**。設定先はWindowsでは`%USERPROFILE%\.codex\config.toml`、macOS/Linuxでは`~/.codex/config.toml`です。`CODEX_HOME`を指定した場合は、そのフォルダーの`config.toml`を編集します。

```toml
# 最初の [テーブル] より前にある既存の値を編集
tui.animations = true
tui.whimsy = false
```

`animations`は通常のアニメーション、`whimsy`はAstraの星などの装飾を制御します。すでに`[tui]`があれば、その中の`animations`と`whimsy`を編集し、上のキーを重複して追加しないでください。

**星を再び表示するには、`animations=true`のまま`whimsy=true`に変更し、Codexを再起動します。** インストール・再インストール時には`animations=true`、`whimsy=false`を適用します。以前のインストールで`animations=false`になっていた場合も`true`に更新します。Olympusを削除しても設定は残ります。[公式設定スキーマ](https://developers.openai.com/codex/config-schema.json) · [設定の詳細](docs/global-agent-rules.md)

このルール変更のためにモデル・推論強度・権限の値を追加する必要はありません。更新後は新しいセッションを開始してください。詳しい設定条件と復旧ツールの制限は[グローバルルールガイド（韓国語）](docs/global-agent-rules.md)にあります。

### スキル安全チェック

プッシュのたびに[`scripts/skill-safety-check.js`](scripts/skill-safety-check.js)が追跡対象の全ファイルを検査し、冒頭のバッジが`master`の最新結果を示します（[ワークフローの実行履歴](https://github.com/Dannykkh/skill-olympus/actions/workflows/skill-safety.yml)）。ルールは2026年12月のskills.shキャンペーンに基づきます。複製されたスキルがエージェントに同梱スクリプトを実行させ、そのスクリプトがWindows向け情報窃取マルウェアを展開しました（[JFrogの分析](https://research.jfrog.com/post/leaderboardcoup-skills-sh-campaign-windows-infostealer/)）。

| 追跡ファイルが次に当てはまると失敗 | ルール |
|---|---|
| コミットされた`node_modules`の中にある | `bundled-node-modules` |
| コンパイル済みファイルまたは実行ファイルである | `binary-file` |
| 一つのスクリプト内でデコード・展開してからコードを実行する | `obfuscated-loader` |
| スクリプトに2,000文字以上のエンコード文字列がある | `encoded-blob` |
| スキルのインストール直後に何かを実行するようエージェントに指示する | `install-autorun` |
| コードをダウンロードして一つのコマンドでそのまま実行する | `remote-pipe-exec` |
| 確認を省略して外部スキルをインストールする | `unattended-skill-install` |
| 見えないUnicodeタグ文字や双方向制御文字を含む | `hidden-instruction-chars` |

**合格は、これらの痕跡がないことを示すだけです。マルウェアスキャンでも監査でもなく、コードが無害である証明にはなりません。** インストーラーは上記のとおりグローバル設定を変更し、フックをインストールします。下の四つのルールは`docs/`には適用しません。調査ノートが他プロジェクトのインストールコマンドを引用しているためです。危険な手順を文章で説明しているだけの場合は、パターンでは検出できません。例外は一件で、理由とともにスクリプトの`ALLOWLIST`に記載しています。利用者が別途インストールした第三者のスキルは対象外です。

ローカルでは`node scripts/skill-safety-check.js`で同じチェックを実行できます。ダウンロードしたスキルをインストール前に確認するには、そのフォルダーを指定します: `node scripts/skill-safety-check.js --root <フォルダー> --no-git`

Olympusのワークフローは、外部スキルの検索結果を未検証の候補として報告します。外部スキルは、利用者が特定の提供元を承認した後にだけインストールします。

---

## クイックスタート

GitとNode.js LTSが必要です。対象のAI CLIはOlympusの前後どちらでインストールしても
かまいません。CLIを後から入れた場合は、同じインストーラーをもう一度実行してください。

### 五つの統合ランタイムをインストール

```bash
git clone https://github.com/Dannykkh/skill-olympus.git
cd skill-olympus

# Windows
.\install.bat

# macOS/Linux
chmod +x install.sh && ./install.sh
```

引数なしが標準のフルインストールです。Claude、Codex、Antigravity、Grok、OpenCodeの五つを対象に
します。CLIの実行ファイルが`PATH`になくてもファイルは配置され、実行
ファイルを必要とする処理だけがスキップされます。

OpenCodeだけを対象にする場合は `install.bat --llm opencode` または `bash install.sh --llm opencode` を実行します。

Devin CLIが検出されると、[Devin-Mnemo](skills/devin-mnemo/SKILL.md)もインストールされます。
DevinはClaudeのスキル（`/mnemo`を含む）を読み、専用の`UserPromptSubmit`・`Stop`・
`SessionEnd`フックで`conversations/*-devin.md`に会話を保存します。単独で導入・確認するには
`node skills/devin-mnemo/install.js`と`node skills/devin-mnemo/install.js --check`を使います。
応答本文の取得にはPython 3とローカルセッションDBが必要です。Windowsの実際のDevinターンで
動作を確認済みで、macOS・Linuxでの実行検証は未実施です。

インストーラーは標準ではMCPサーバーを登録しません。登録されたstdio MCPサーバーはCLIが
セッションを開始するたびに起動されるため、サーバー1つにつき開いているセッションの数だけ
プロセスが増えます。`--register-mcp`（`install.bat --register-mcp`、
`./install.sh --register-mcp`）を指定すると、Claude、Codex、Antigravity、OpenCodeに`playwright`を
登録します。通常の再インストールでは既存の登録はそのまま残り、旧バージョンが登録した
Orchestratorサーバーだけを解除します。
1つだけ登録するには、Claudeでは`node install-mcp.js <名前>`、
Codexでは`node install-mcp-codex.js <名前>`、Antigravityでは
`node install-mcp-antigravity.js <名前>`を実行してください。`playwright`と任意の
`context7`を指定できます。
まずプロジェクトの依存バージョンと公式ドキュメントを確認し、Context7は必要に応じて使います。
[MCP設定ガイド](mcp-configs/README.md)も参照してください。

### 最初に試すワークフロー

```text
/zeus "React、Spring Boot、PostgreSQLで小規模な在庫管理SaaSを作って"
/chronos "決済フローのテストが通るまで直して"
/aphrodite "運用担当者の一日の仕事を軸に、このダッシュボードを設計し直して"
/argos docs/plan/checkout
/mnemo "認証方式について何を決めた？"
```

説明に合う自然言語の依頼からも起動できます。slash名を使うと、意図したワークフローを
明確に指定できます。

### アプリのLLMプロバイダー設定を作る

**「llm-provider-setupスキルでLLMの接続設定を作って」**と依頼してください。
[プロバイダー設定スキル](skills/llm-provider-setup/SKILL.md)は、OpenAI・Anthropic・Google
Gemini・xAIを標準の対象とします。既存のプロジェクト構成に合わせ、APIキー管理、モデルの選択と
IDの直接入力、モデル別の推論設定、接続テストを実装します。設定を作成・変更するたびに各社の
公式モデル情報を検索します。作成する設定画面では、画面を開いたときやプロバイダー・APIキーを
変えたときに、そのアカウントのモデル一覧を取得し直します。手動更新も用意します。

リポジトリの更新後に `install.bat` または `bash install.sh` を実行してください。標準では各CLIの
**source-onlyカタログ**に登録され、GrokとOpenCodeはClaudeのコピーを共有します。`/llm-provider-setup` は
標準のslashコマンドには登録されないため、自然言語で指定します。インストール済みファイルと
正本の一致は確認済みです。実際のプロバイダーAPI呼び出しと、五つのCLIそれぞれでモデルが
この手順を実行する検証は未実施です。

### OpenClawとHermes Agentはskills-only

専用インストーラーは、共通のユーザー向けスキル22個とsource-onlyモジュール77個を
導入します。プラグイン、フック、Mnemo、MCP、カスタムエージェント、五つの統合CLI専用
アダプターは導入しません。

```powershell
# Windows
.\install-openclaw.bat
.\install-hermes.bat

# TermSnap向けインストーラーから明示的に選ぶ場合
.\install.bat --llm openclaw,hermes
```

```bash
# macOS/Linux
bash ./install-openclaw.sh
bash ./install-hermes.sh
```

ホスト別インストーラーに`--uninstall`を付けると、そのホストでOlympusが管理するスキル
だけを削除します。通常の更新では、先にアンインストールする必要はありません。

<details>
<summary><strong>更新とsource-onlyモジュール</strong></summary>

```powershell
git pull
.\install.bat
```

インストーラーを再実行すると、Olympusが管理する名前だけを現在のポリシーに合わせて
更新します。名前の異なる外部スキルは残ります。同名の変更済みスキルは削除せず、
`_olympus-preserved`へ移します。

Antigravity では `~/.gemini/antigravity-cli/skills/.olympus/` に `SKILLS-CATALOG.md` と `source-skills/` をまとめて配置します。

source-onlyとは、現在の`SKILL.md`と関連ファイルを保持したまま、CLIの自動検出
ディレクトリには登録しない状態です。全モジュールをslashメニューと自動マッチングへ
戻す場合は、次のオプションを使います。

```powershell
.\install.bat --include-source-only-skills
```

詳しくは[スキルレジストリ移行ガイド](docs/skill-registry-migration.md)を参照してください。

</details>

---

## 仕組み

Zeusは、依頼を設計へ分解し、実装、監査、実行環境の準備、テスト、根拠レポートまで
進めるハーネス層です。Chronosで継続状態を持ち、Zephermineで設計し、現在のCLIが
備えるネイティブワーカーで実装します。Argos、Docker、Minosの証拠がそろうまで、
SUCCESSを返しません。

ZephermineとPoseidonは、既存のコード・文書・ドメイン調査をもとに、根拠、推奨案とその制約を先に示します。
工程やセッションが変わっても回答を引き継ぎ、資料では解決できない判断や社内の事実だけを確認します。
その回答に依存しない作業は、合意した範囲で続けます。

<p align="center">
  <img src="docs/assets/skill-olympus-system-overview.svg" alt="4つの統合CLI、2つのskills-onlyホスト、Zeusの6段階デリバリーハーネス、Chronosの継続性レール、Mnemoの記憶レールを示すSkill Olympus v6の全体図" width="1100">
</p>

```text
依頼
  → Chronos: 継続状態と完了条件
  → Zephermine: 調査と設計資料
  → Native workers: 実装と局所テスト
  → Argos: 仕様との照合
  → Docker: 再現可能な実行環境
  → Minos: Playwrightによる実行検証
  → 根拠付き最終レポート
```

Chronosの`Complete`には、すべての要件を満たす証拠と検証の通過が必要です。`Blocked`と
`Exhausted`は未完了として扱い、保留した問題にはOwner Decision Briefを残します。
工程の切り替えや再開によって、元の再試行上限がリセットされることはありません。

---

## ワークフローを選ぶ

| 状況 | 呼び出し | 主な成果物 |
|---|---|---|
| 一文から最後まで作る | `/zeus` | 設計、実装、監査、実行環境、テスト、レポート |
| 実装前に要件を固める | `/zephermine` | 要求仕様、API、QAシナリオ、フロー図 |
| 複数ワーカーで実装する | `/agent-team` | 所有権を分けた並列実装と統合結果 |
| 設計なしで実装を進める | `/agent-team "CSV出力を追加"`（自由モード） | 調査、タスク分割、実装、検証 |
| UIを再設計する | `/aphrodite` | 視覚表現より先にワイヤーフレームを描画・検証し、Experience Contract、デザイン方針、実装へ進む |
| REST API や MCP サーバーだけを設計・実装・点検する | `/iris 注文照会の MCP を追加` | `api-spec.md`・`mcp-spec.md`、テスト付きの実装、実際の呼び出しによる照合。MCP はツールごとの定義が既定で、大きな API でのみ Code Mode を検討 |
| 実装を仕様と照合する | `/argos` | 根拠付きの適合・不適合判定 |
| セキュリティだけを確認する | `/aegis`、`$aegis ログイン 権限`（Codex）、`/aegis 運用` | 既存の設定と検証記録を照合し、判定の根拠と優先すべき対策を報告。ファイルは変更しません |
| 同じ機能を別の経路から使ったときの結果を調べる | `/consistency-audit セッション再開` | 同じ条件で結果が変わるケースと、複数箇所に実装されたルールをコードの行番号とともに報告 |
| QAが通るまで直す | `/minos` | Playwrightテストと修正ログ |
| 一件ずつ修正を続ける | `/chronos` | 監査ログ、検証結果、再開可能な状態 |
| TermSnap のコンポーネントマップの確認漏れを探す | `/atlas` | [引き継ぎと共有する確認記録](skills/mnemo/references/component-map.md)と未確認・変更済みのファイル一覧 |
| 過去の決定を探す | `/mnemo` | 会話検索、意味記憶、ハンドオフ |

全スキル、エージェント参考資料、フックの一覧は[英語版README](README.md#whats-inside)に
まとめています。

---

## Mnemo — 会話の文脈と既存の記憶

Codex では、ユーザーが `/fork` で分岐した会話も保存します。読み取り専用の [`trace_subagents.py`](skills/codex-mnemo/scripts/trace_subagents.py) は PM のセッション ID からワーカーを探し、メッセージ・ツール呼び出し・実行結果・報告を元の行番号とともに表示します。親から引き継いだ履歴は除外し、private の内容を伏せます。使い方は [Codex-Mnemo](skills/codex-mnemo/SKILL.md) を参照してください。

Mnemoは、普段の会話にある好み、約束、理由、条件の変化も扱います。埋め込みやベクトルDBを使わず、タグ・見出し・本文を検索します。コードマップは開発作業で任意に利用するものです。読み取り専用の [`recall.py`](skills/mnemo/scripts/recall.py) は質問と応答を組にして返し、置き換えられた決定・依存関係・根拠リンクを出力上限の範囲でたどります。検索語や同義語は現在のエージェントが指定し、根拠が今も当てはまるかを判断します。

既存のDoctorに `--upgrade-memory` を追加しました。確認できる一意の参照を既存ファイル内で修正し、明示的な会話リンクを `evidence:` に整えます。元のバイト列をバックアップし、項目番号・日付・作成者・状態の決定を保ちます。未確認の参照はレビュー対象として残します。従来の `--fix` の修正範囲は変わらず、更新は別の明示的なコマンドです。

Python 3とNode.jsがある環境で、リポジトリのルートから実行します。

```bash
# 読み取り専用の検索と診断
python -B -X utf8 skills/mnemo/scripts/recall.py --project-root . --term "好み" --term "約束" --max-chars 12000
python -B -X utf8 skills/mnemo/scripts/mnemo_doctor.py --project-root .

# 元のファイルをバックアップして既存の記憶を更新
python -B -X utf8 skills/mnemo/scripts/mnemo_doctor.py --project-root . --upgrade-memory
```

Claude Code・Codex・Antigravity・Grokの各アダプターに共通の検索・Doctorを同梱しています。DevinはClaudeの `mnemo` を共有し、会話の保存にはDevin専用フックを使います。Windowsは `install.bat`、macOS/Linuxは `bash install.sh` で更新します。

[検索の契約](skills/mnemo/references/recall.md) · [更新の契約](skills/mnemo/docs/memory-hygiene.md) · [2026-10-05の検証](docs/plan/2026-10-05-mnemo-context-recall-audit/doctor-upgrade-results.md)に範囲と根拠を記録しています。Python 243件・Node 25件のテスト、インストール済みパッケージの確認、セッションDBのfixtureを使ったDevin保存フックの統合テストが通りました。最終的なLLMの回答精度は未測定で、この変更後のDevinモデルによる新たな実会話ターンも未実施です。

---

## CLI対応

| ホスト | 対応レベル | 主な統合 |
|---|---|---|
| Claude Code | 統合 | skills、hooks、Mnemo、MCP、ネイティブサブエージェント |
| Codex CLI | 統合 | skills、notifyベースMnemo、MCP、ネイティブサブエージェント |
| Antigravity CLI | 統合 | skills、native hooks、Mnemo、MCP、ネイティブワークフロー |
| Grok Build | 統合 | Claude共有skill表面、hooks、Mnemo、ネイティブワーカー |
| [OpenCode](docs/opencode.md) | 統合 | Claudeとスキルを共有、専用Mnemoプラグイン、任意のMCP、ネイティブのtask |
| Devin CLI | Claudeスキル互換＋Mnemo | Claudeスキル共有、Devinネイティブフックによる会話保存。MCP・エージェントの統合サポートは未検証 |
| OpenClaw | skills-only | 移植可能なスキルとsource-onlyカタログ |
| Hermes Agent | skills-only | 移植可能なスキルとsource-onlyカタログ |

OpenClawとHermesでskills-onlyとしているのは、未対応という意味ではありません。共通の
`SKILL.md`ワークフローは利用できますが、ホスト固有のフック、メモリ、MCP、エージェント
登録まではOlympusが所有しない、という境界を示しています。

---

## ドキュメント

- [詳細な英語版README](README.md)
- [セットアップとインストーラーのオプション](SETUP.md)
- [ワークフローガイド](docs/workflow-guide.md)
- [スキルレジストリと競合の復旧](docs/skill-registry-migration.md)
- [変更履歴](CHANGELOG.md)

## コントリビューション

IssueとPull Requestを歓迎します。PRを送る前に[AGENTS.md](AGENTS.md)を読み、次のテストを
実行してください。

```powershell
$tests = (Get-ChildItem scripts/tests -Filter '*.test.js').FullName
node --test $tests
```

```bash
node --test scripts/tests/*.test.js
```

Olympusが設計のやり直し、途切れた引き継ぎ、デバッグループのどれか一つでも減らせたら、
GitHubでStarを付けてもらえると、ほかの個人開発者にも見つけてもらいやすくなります。

---

## ライセンス

[MIT](LICENSE)

---

**最終更新:** 2027-01-03

[한국 GS 인증 / Korean GS certification — installation, ISO basis, grades, and validation limits](README.md#korean-gs-certification-preflight)

## [v8.5.1](CHANGELOG.md#851---2027-01-03) — 編集したスキルだけをバックアップするように修正

インストーラーは、編集したスキルだけをバックアップするようになりました。これまでは、スキルの Python スクリプトを実行したときにできるキャッシュを編集とみなし、次のインストールでバックアップしていました。一方、Codex と Antigravity では、編集した Mnemo の文書がバックアップなしで上書きされることがありました。今後は、編集済みのコピーを `_olympus-preserved` へ移してからインストールします。記憶に保存した決定を未保存と警告していた Mnemo の引き継ぎ検査も修正しました。

更新後の最初のインストールでは、Mnemo が最後にもう一度だけバックアップされることがあります。以前のバックアップは自動では削除されません。残したい変更がないか確かめてから、手動で整理してください。更新するには最新のソースを取得し、`install.bat` または `bash install.sh` を実行して CLI を再起動してください。

## [v8.5.0](CHANGELOG.md#850---2027-01-03) — MCP サーバーのトークン消費を抑える基準を見直し

Claude Code、Codex、Antigravity はツールの説明を必要なときだけ読み込みます。そのため、トークンを節約する目的でツールをまとめず、作業ごとに一つずつ定義します。その代わり、仕様書に[サーバーの案内文](skills/zephermine/references/mcp-spec-guide.md#conventions)を書きます。会員管理のサーバーなら「会員を検索し、役割を変更する。会員やメールアドレスに関する依頼では、このサーバーのツールを使う」のように書き、クライアントがツールを探すべき場面を判断できるようにします。

モデルが API を呼ぶコードを書く Code Mode は、API が数百に及ぶ場合や、多くの呼び出しを続けて処理する場合にだけ検討します。Argos は Code Mode サーバーのツールも識別し、サーバーの案内文が仕様と一致するかを照合します。Code Mode サーバーの実装と、新しい基準での `/iris` の通し実行はまだ行っていません。利用するには最新のソースを取得し、`install.bat` または `bash install.sh` を実行して CLI を再起動してください。

## [v8.4.1](CHANGELOG.md#841---2026-12-30) — Aegis の範囲を絞った確認で漏れていた項目を追加

[Aegis](skills/aegis/SKILL.md) で範囲を絞ったときに漏れていた 2 項目を補いました。`/aegis アップロード` は、DB アカウントからサーバーに Web シェルを作成できる状態かどうかも確認します。`/aegis DB` は、保存した値を後から別のクエリで使う場合も確認します。Aegis が読むのは設定と既存の記録だけです。全体の確認（`/aegis`）には、どちらも以前から含まれています。

## [v8.4.0](CHANGELOG.md#840---2026-12-30) — 入力値が使われる場所ごとに防御を確認

`O'Brien` という名前の顧客は、問題なく登録でき、検索でも見つかり、保存した名前を後から読み出す管理者向けレポートでも正しく表示される必要があります。[確認表](skills/code-reviewer/references/security-audit.md#사용-지점별-방어와-확인-값)は SQL、HTML、テンプレート、XML、リダイレクト、コマンド、ファイルパスなど 14 種類の用途を扱います。その多くに、隔離したテスト環境でサーバーへ直接送る無害な値を用意しました。

Argos は全体の検査で入力値がどこで使われるかを追跡し、Minos は同じ値を API テストに利用できます。SQL インジェクションから Web シェルを作成できる状態かどうかは、DB アカウントのファイル権限とコマンド権限で確認します。実際にファイルを作成したり、コマンドを実行したりはしません。これは確認の基準であり、ペネトレーションテストの代わりにはなりません。更新するには最新のソースを取得し、`install.bat` または `bash install.sh` を実行して CLI を再起動してください。

## [v8.3.0](CHANGELOG.md#830---2026-12-27) — ダッシュボードの合計とデータの取得範囲を実装時に検証

決済が3件で合計5,500ウォンなら、一覧を1ページに2件ずつ表示しても、どのページでも総額は5,500ウォンです。期間を絞って3,500ウォンの決済を除くと、先頭の2件は同じでも総額は2,000ウォンに変わります。[テスト例](skills/zephermine/references/test-scenario-guide.md#표시-수치와-조회-범위)では、この両方を確認します。

Zephermine が集計条件と取得上限を定めます。API のみを実装する場合は Iris がテストデータから求めた期待値と応答を照合し、画面も実装する場合は Poseidon が表示値まで確認します。サーバーが全件を読み込んでから一部だけを返す処理も見つけられるよう、実際のクエリに絞り込み条件、期間、取得件数の上限が反映されているかを確認します。

## [v8.2.0](CHANGELOG.md#820---2026-12-27) — 実装中にテスト計画を見直す

実装中に新たな分岐や例外に気づいたら、作業を進める前に[テスト計画](docs/workflow-guide.md#테스트를-작성하고-실행하는-시점)を更新します。たとえば、再注文画面で送料を別途計算していると分かったら、割引後の金額に応じた再注文時の送料を既存の受け入れ条件に追記し、実装と並行してテストを書きます。

Poseidon は機能の完成時に変更箇所と影響を受ける呼び出し元を検証し、最終統合時にテスト全体の結果を確認します。Minos は要件をもとに独自に反例を探します。Zeus はチェックリストの備考が `재검증 대기:`（再検証待ち）で始まる項目を、前回合格していても未検証として扱います。

## [v8.1.0](CHANGELOG.md#810---2026-12-27) — Aegis でセキュリティだけを確認

[Aegis](skills/aegis/SKILL.md) は `/aegis` でプロジェクト全体を確認します。`/aegis DB アップロード` や `/aegis 運用` で範囲を絞れます。Codex では `$aegis ログイン 権限` で、ログイン後のデータ参照や項目の変更が権限の範囲内に収まることを既存のテスト記録から確認できます。

設定やテスト・デプロイの記録を公式の推奨事項と照合し、確認できた問題、根拠が不足している項目、優先すべき対策を報告します。ファイルの変更や対象サーバーへのリクエストは行いません。更新するには最新のソースを取得し、`install.bat` または `bash install.sh` を実行して CLI を再起動してください。

## v8.0.0 — 実装は Poseidon に一本化

設計がなくても `/agent-team "CSV出力を追加"` で実装を始められます。Poseidon が調査と提案を先に行い、設計がある場合と同じ Wave で実装します。独立していた Daedalus スキル（`workpm`）と、Orchestrator MCP サーバー、`pmworker` ターミナルは廃止しました。「Daedalusで…」と頼んでも Poseidon が引き受けます。

チェックアウトを更新してから `install.bat` または `bash install.sh` を再実行してください。古いサーバーとそれを指す登録を削除し、自分で作成した `orchestrator` の登録は残します。複数の CLI を 1 つのタスクボードで動かす必要がある場合は、v7.24.0 を使い続けてください。詳細は[変更履歴](CHANGELOG.md#800---2026-12-27)をご覧ください。

## v7.24.0 — Antigravity と Grok の抜けた会話を復旧

Claude Code でプロジェクトを開くと、セッション開始フックがそのプロジェクトの直近 7 日間を確認し、Claude Code、Codex、Antigravity、Grok で抜けていたターンを補います。リアルタイム保存と同じ記録マーカーを使うため、再実行しても重複しません。Antigravity は、同じ依頼への以前の回答を Stop フックが取りこぼした場合、次の回答と一緒に保存します。Antigravity の復旧には Node.js 22.13 以降が必要です。

パスに空白、ドット、ASCII 以外の文字を含むプロジェクトでも Claude の会話を復旧できるようになりました。OpenCode では `node hooks/opencode-recover.cjs` でプラグイン導入前に抜けたターンを数え、`--project-root <パス>` を付けると保存します。さらに古い会話については[記録の保存仕様](skills/mnemo/references/record-storage.md)を参照してください。チェックアウトを更新してから `install.bat` または `bash install.sh` を再実行してください。

## v7.23.0 — スキル安全チェックを追加、Daedalus は source-only に

プッシュのたびに `scripts/skill-safety-check.js` が追跡対象の全ファイルを検査し、README 冒頭のバッジが結果を示します。8 つのルールは、複製スキルで Windows 向け情報窃取マルウェアを配布した 2026 年 12 月の skills.sh キャンペーンの手口に基づきます。合格はそれらの痕跡がないことを示すだけで、マルウェアスキャンではありません。[検査範囲と限界](#スキル安全チェック)を確認してください。

Daedalus（`workpm`）は source-only モジュールになり、標準インストールでは `/workpm` と `/daedalus` が登録されません。「Daedalusで…」と名前で依頼するか、`--include-source-only-skills` を付けてインストールします。`find-skills` は削除しました。Olympus のワークフローは、利用者が特定の提供元を承認した後にだけ外部スキルをインストールします。チェックアウトを更新してから `install.bat` または `bash install.sh` を再実行してください。

## v7.22.0 — OpenCode を標準インストールに追加

OpenCode だけを追加するには、Windows では `install.bat --llm opencode`、macOS と Linux では `bash install.sh --llm opencode` を実行します。Claude とスキルを共有し、専用の Mnemo プラグインがメインセッションで完了したやり取りを `conversations/YYYY-MM-DD-opencode.md` に保存します。

Windows では `scripts/opencode-local.ps1` を使って、既存のグローバル設定を変えずに [Ollama 用の別プロファイル](docs/opencode.md) を開けます。`-Light` を付けるとサブエージェントへの委任と自動要約を無効にします。MCP の登録には `--register-mcp` を指定してください。

## v7.21.0 — Atlas と Mnemo の引き継ぎでファイルの確認記録を共有

TermSnap のコンポーネントマップと最新のファイル割り当てがあるプロジェクトでは、引き継ぎ文書の検証時に、実際に確認したファイルを記録できます。次に `/atlas` を実行すると、パス、所属コンポーネント、内容がすべて一致するファイルの確認結果を再利用します。移動・編集したファイルや未確認のファイルは確認対象に残ります。`codemap/` がなければ、Atlas はフォルダーを作らずに終了します。

Zeus は成功を報告する前に、その実行の検証結果を確認します。Codex は古い実装が残っていても、公開エントリーポイントから呼び出しをたどって実際に使われているコードを確認します。

## v7.20.3 — 3 回目のブラインド検証の指摘と根拠の順序を直す

3 回目のブラインド検証で見つかった隙間と、v7.20.2 で生じた順序の問題を直しました。Aphrodite は渡された原本の確認結果をデザインブリーフに残すため、レイアウトを作る前でも Experience Contract がその記録を根拠として示せます。Aphrodite が自分で探すのはユーザーの `ui` レシピだけだと明記し、権利確認なしに入った素材は削除対象として記録します。Zephermine は契約変更のときにテストシナリオも一緒に追加し、チェックリストを作り直す前に原文の判定を更新します。セクションは契約変更でしか変えないという規則には、事後の原文照合という例外を一つだけ明記しました。[リリースノート](CHANGELOG.md#7203---2026-12-04)

## v7.20.2 — 手持ちリソースの組み合わせを、渡された原本だけに絞る

Aphrodite の手持ちリソースの組み合わせを、Olympus のインストールだけで実際に動く範囲に絞りました。Olympus にはデザイン候補のライブラリも候補検索ツールもないため、候補評価と再検索の段階を外しました。画面ごとの参考原本（手持ちのキャプチャ、ライブラリの要素、コンポーネント、`ui` レシピ）を渡すと、Aphrodite が一つずつ開いてその画面のタスクと照合します。合わない原本や開けない原本は採用せずに知らせ、原本のない画面は新規設計とします。画面ごとの対応表、原本と実装のキャプチャ照合、使用権の確認はそのままです。[リリースノート](CHANGELOG.md#7202---2026-12-04)

## v7.20.1 — 2 回目のブラインド検証で見つかった隙間を埋める

初めて見る事例（医院の予約アプリ、カフェの注文アプリ）でブラインド検証をやり直した結果を反映しました。両スキルとも仕込んだ欠陥をすべて検出し、作業者が指摘した隙間を修正しました。Zephermine は受け入れ条件だけが欠けた行に追加すべき条件文を推奨案として書き、設計中に追加した受け入れ条件にはテストシナリオを添え、結果が二つある文は二行に分けます。Aphrodite は原本照合の判定を決まった順序で行い、コード・資産の再利用には使用権の確認記録を求め、未解決の不一致が残る画面は完了ではなく残課題として報告します。[リリースノート](CHANGELOG.md#7201---2026-12-04)

## v7.20.0 — 毎セッション読み込まれる指示を減らす

インストーラーが `CLAUDE.md`・`AGENTS.md`・`GEMINI.md` に書き込む Mnemo のルールブロックには、いつ想起・記録・引き継ぎをするかだけを残しました。手順の本文はすべてのアダプターに同梱される Mnemo の参照文書 `references/memory-rules.md` に移し、各ブロックは約 4 分の 1 小さくなりました（Claude 21.4 → 16.1KB、Codex 19.7 → 14.4KB、Antigravity 22.8 → 17.4KB）。ファイルを編集した後にそのファイルが依拠する決定を知らせるフックは、最大 20 行ではなく、有効な決定・新しい決定の順に 5 件と残りの件数だけを示します。ルートの `AGENTS.md` にあったスキル作成の参考資料は `docs/skill-authoring.md` に移し、リリース用 zip は `skills/` に置かないことにしました。Zephermine は、指定された原文の要件を AI が範囲から外した場合、ユーザーが除外を決めるまで「未決」とし、実装はあっても確かめる受け入れ条件がない部分を「検証漏れ」と表示します。移したルールは、このリポジトリの記憶を読んでいない Codex が照合しました。[リリースノート](CHANGELOG.md#7200---2026-12-03)

## v7.19.0 — 要件の原文とデザイン資源を実装まで突き合わせる

Zephermine と Aphrodite が、ユーザーが実際に渡した資料と結果を照合するようにしました。PPT・PDF・既存の企画書を要件の基準に指定すると、Zephermine はそれを `research-decision.md` に記録し、要件を一つずつ `spec.md` の `## 원문 대조` 表に `SRC` 行（誰が・いつ・何をして・どんな結果を得るか）として写し、各行を「反映・一部反映・除外・未決」で判定します。別の結果を確かめる受け入れ条件は反映とみなしません。アプリを開くと表示される案内は、アプリを開かなかった社員にメッセージが届いた証拠にはなりません。行はセクションの要件・`checklist.md`・最終チェックまで引き継がれ、Poseidon・Daedalus・Clio は「M/N proved」の横に反映されていない原文の行を併せて報告します。同種製品の調査は社内アプリの新しい業務フローも対象にし、比較したフローがどの設計判断を変えたかを結びます。Aphrodite に手持ちのデザイン資源で画面を組み立てるよう頼むと、候補を画面のタスクと照合し、合うものがなければ探し直し、それでもなければ新規設計と記録します。採用した要素は適用箇所まで対応表に固定し、実装後に元のキャプチャと実装のキャプチャを一組にして判定します。ブラインド試行 2 件で仕込んだ欠陥をすべて検出し、原文を指定したのに表がない場合を見逃す穴を見つけて塞ぎました。[リリースノート](CHANGELOG.md#7190---2026-12-03)

## v7.18.0 — `/iris`：REST API と MCP サーバーを単独で設計・実装・点検する

Zephermine の設計全体を回さずに、REST API や MCP サーバーだけを扱う `/iris` を追加しました。`api-spec.md`・`mcp-spec.md` を新しく書くか既存のコードから逆に起こし、その仕様どおりにテスト付きで実装してから、仕様とコードを照合します。サーバーを起動できれば実際に呼び出して確かめます。規約は Zephermine の API・MCP ガイドをコピーせず直接読みます。MCP ガイドには Code Mode を選ぶ基準を加えました。Code Mode は、MCP サーバーが `search` と `execute` の二つのツールだけを公開し、モデルが API を呼ぶコードを書く方式です。ツールごとの公開スイッチ・危険表示・上限がなくなるため、既定はこれまでどおりツールごとの定義です。Code Mode を選んだ仕様には防ぐ手段を書く必要があり、Argos がそれを確認します。`/iris` のブラインド試行はまだ行っていません。[リリースノート](CHANGELOG.md#7180---2026-11-24)

## v7.17.0 — Aphrodite がデザインの指摘を DESIGN.md に学習する

Aphrodite が受けたデザインの指摘を覚え、同じことを二度言わずに済むようにしました。実行の最後、または `/aphrodite --learn-only` で単独に呼ぶと、これまでの指摘（繰り返したものを優先）、手で直した箇所、取り消した変更を集めます。機能のバグとその画面だけで意味のある文言修正は除き、ユーザーの言葉を理由に添えた規則候補を番号付きで提案します。選んだ番号だけがプロジェクトの `DESIGN.md` の `## Learned Rules` に保存され、実装前に読まれ、検証では規則ごとに画面とコードと照合されます。domain-dictionary のテンプレートに隠れて mermaid ブロックを壊していた不可視文字を削除しました。インストーラーは、v4.3.4 でリポジトリから削除された後もインストール先に残っていた `nano-banana` スキルをバックアップへ移します。変更前後のブラインド比較は 3 ケースを Claude で各 1 回実行しました。[リリースノート](CHANGELOG.md#7170---2026-11-23)

## v7.16.1 — Atlas の根拠確認と Mnemo の記録復旧を修正

このリポジトリで初めて Atlas を実行した際に見つかった問題を修正しました。`/atlas` はバッチの検証時にソースを読み直し、不具合候補ごとに根拠となる行を確認します。閲覧禁止のパスは対象から外れます。マップの生成は TermSnap が担い、Python ツールはファイルをグループに分けて引用箇所を照合します。Mnemo は同じ秒に実行された別々の呼び出しを記録し、中断した観察記録の移動を重複なく再開します。MCP インストーラーは登録の失敗を報告し、指定範囲外の設定を保持します。[リリースノート](CHANGELOG.md#7161---2026-11-23)

## v7.16.0 — `/atlas`: 既存プロジェクトのコンポーネントマップを一度に埋める

Claude Code、Codex、Antigravity、Grok で `/atlas` が使えるようになりました。既存プロジェクトの TermSnap コンポーネントマップ（`codemap/component-map.json`）を一度に埋めます。どのファイルが一つの機能を成すか、そのコンポーネントが何を担当するか、変更するときに何を一緒に直す必要があるかを書きます。サブエージェントがファイルをバッチごとにバックグラウンドで読み、それぞれ結果ファイルを一つ書きます。メインセッションは引用された `パス:行` を実際のファイルと照合してから、説明をマップに統合します。バッチは TermSnap の出力だけから作り、`codemap/atlas/` の台帳で中断したところから再開でき、ファイルが変わる前に読んだ結果は受け付けません。TermSnap のコードマップがないプロジェクトでは何もしません。その後の維持はこれまでどおり Mnemo の引き継ぎが担当します。v7.16.0 の公開時点では、実際のプロジェクトで最初から最後まで実行した記録はありませんでした。[検証範囲](CHANGELOG.md#7160---2026-11-22)を参照してください。リポジトリを更新し、`install.bat` または `bash install.sh` を再実行してください。

## v7.15.0 — MCP サーバーの登録は `--register-mcp` を付けたときだけ

統合インストーラーは、既定では MCP サーバーを登録しなくなりました。登録された stdio MCP サーバーは CLI がセッションを開始するたびに起動されるため、タブごとに CLI を開くツールでは、サーバー 1 つがタブの数だけ実行されます。`install.bat` と `install.sh` は、`--register-mcp` を付けたときだけ Playwright と Orchestrator MCP を登録します。`--all` は対象 CLI を選ぶオプションで、登録は有効になりません。Orchestrator のランタイムはこれまでどおりインストールしてビルドするので、後から登録できます。すでに登録されている項目はそのまま残します。再インストールしても既存の登録は削除されず、自分で削除または無効にした項目が元に戻ることもありません。以前のインストールで登録されたサーバーを止めるには、CLI で直接削除してください（`claude mcp remove <名前>`、`codex mcp remove <名前>`）。[MCP 設定ガイド](mcp-configs/README.md)と[検証範囲](CHANGELOG.md#7150---2026-11-22)を参照してください。リポジトリを更新し、`install.bat` または `bash install.sh` を再実行してください。

## v7.14.0 — コードを変更したセッションがコンポーネントマップを書く

Mnemo の引き継ぎが、TermSnap のコンポーネントマップ（`codemap/component-map.json`）の作成を、そのコードを変更したばかりのセッションに求めるようになりました。コードマップの他の部分は TermSnap がファイルとコードから生成しますが、どのファイルが一つの機能を成し、そのコンポーネントが何を担当するかは書く必要があります。マップがまだないプロジェクトでは、`Component map:` 行が今回のセッションで変更したファイルを示し、その部分だけでマップを書き始めるよう求めます。マップがある場合は、今回変更したコンポーネントを示し、説明が変更内容と合っているかを確認させます。`validate_handoff.py` は、行が求めた作業に印（`→ 시작함:` 開始、`→ 설명:` 説明を確認、`→ 배정함:` 割り当て済み、`→ 보류:` 保留）がない場合に警告しますが、引き継ぎは止めません。TermSnap のコードマップを使わないプロジェクトには行が付きません。[コンポーネントマップの書き方](skills/mnemo/references/component-map.md)（韓国語）と[検証範囲](CHANGELOG.md#7140---2026-11-22)も確認できます。更新後に `install.bat` または `bash install.sh` を再実行してください。

## v7.13.0 — 同じ機能を入口ごとに照合する

Claude Code、Codex、Antigravity、Grok で `/consistency-audit セッション再開` のように機能を指定できます。変更差分がなくても、同じ入力で結果が食い違う箇所、重複した業務ルール、仕様上の違いをコードの位置とともに報告します。[使い方](skills/consistency-audit/SKILL.md)

## v7.12.0 — LLMプロバイダーの接続設定を再利用する

[llm-provider-setup](skills/llm-provider-setup/SKILL.md)を追加しました。最新モデルの取得、モデルIDの直接入力、モデル別の推論設定、APIキー、接続テストを一つの手順にまとめています。既存のインストール方針に従いsource-onlyで提供するため、標準で有効になるスキル数は変わりません。更新後に `install.bat` または `bash install.sh` を再実行し、自然言語でスキルを指定してください。[検証範囲](CHANGELOG.md#7120---2026-11-18)も確認できます。

## v7.11.0 — 状態変更の信頼性とスキル間の整合性

状態を変更する機能では、必要な冪等性・原子性・一部成功後の復旧・メッセージの重複処理・データ整合性を既存の完了条件とQAに結び付けます。[信頼性の契約](skills/code-reviewer/references/reliability-contract.md)が、設計・実装・画面の状態・レビュー・検証の責任をつなぎます。単一DBで完結する機能は既存のトランザクションと制約を優先し、分散構成を一律に要求しません。

MinosとZeusは、UIのない処理で既存のAPI・workerテストを使います。必須のUI検査が未実行なら未完了として扱います。スキルの点検では、単独呼び出しに必要な繰り返しの指示を残しました。`command-creator` と `manage-skills` は、対象条件を満たすスキルに限り任意の `autoresearch` をsource-onlyモジュールとして直接読み、実際の動作を評価してから採用します。記憶には実際に書いたCLIを記録し、保存先はプロジェクトルートを基本とします。明示的に許可された共有先への昇格でも元の出典を保ちます。

Codexのインストール済みスキルで、隔離したworkerの3ケース（順次の重複・同時配信・入力の衝突）が通過し、記憶の整理・手動記録・共有先への昇格も実行しました。本番DB・キューの保証や性能向上の測定を示す結果ではありません。更新後に `install.bat` または `bash install.sh` を再実行してください。[検証範囲](CHANGELOG.md#7110---2026-11-17)も確認できます。

## v7.10.0 — CI監査と公開サイトの引き継ぎ

Minosに `/minos --ci-audit --limit 30` を追加しました。CIの実行履歴・所要時間・失敗を分析し、レポートを返します。QAの生成・修正とは別に動き、再実行のattempt、並列処理の経過時間、未計測の値を区別します。ワークフローの変更やCIの再実行は行いません。[CI監査の契約](skills/minos/references/ci-audit.md)を参照してください。

公開する事業・サービスサイトでは、提供内容・対象者・根拠のあるコピー・CTAの結果・公開条件を設計から実装・検証まで引き継ぎます。Aphroditeは画面コードと見た目の検証、PoseidonまたはDaedalusは機能の接続と統合を担当します。Minosの動作検証、SEO・Themisの専門監査、Clioの公開準備判定は別々の根拠として扱います。管理画面や内部ツールに宣伝用セクションや本番公開の検査を強制しません。[公開サイトガイド](skills/design-plan/references/public-site-guide.md)にまとめています。

状態遷移や既存実装の再利用方針も実装者に渡し、観測した根拠でバグの優先順位を決めます。既存の完了条件と再試行上限は維持します。検証範囲は合成CIデータ、ローカルブラウザーQA、Codexのインストール済みスキルです。本番CI・法的審査・実際の公開全体を認証するものではありません。更新後に `install.bat` または `bash install.sh` を再実行してください。[検証範囲](CHANGELOG.md#7100---2026-11-17)も確認できます。

## v7.9.2 — Windowsのnotify中継でJSONを保持

Codex-Mnemoのnotify中継でJSONの引用符が失われる問題を修正しました。PowerShell 5.1とPowerShell 7の`Legacy`モードでは、別プロセスへの引数転送でJSONが壊れる場合がありました。インストーラーは既知のMnemo・TermSnapラッパーをバックアップして修正し、既存の通知処理を維持します。`--check`は危険な転送コードを検出しますが、実際の保存成功を確認する検査ではありません。インストール済みのラッパーをPowerShell 5.1・7・7 `Legacy`で実行し、入力と回答の保存、TermSnap通知のセッションIDを確認しました。対象のPCで更新版の`install.bat`を再実行してください。TermSnapがラッパーを再生成した場合も再実行が必要です。[Codex-Mnemo](skills/codex-mnemo/SKILL.md)。

## v7.9.1 — 作業領域を先に確保するレイアウト

Aphrodite は主な作業領域の広さを決めてから、ヘッダーや操作部品を配置します。操作画面のヘッダーは1行を基本とし、フィルター・編集ツール・選択中の項目への操作は対象の近くに置きます。ワイヤーフレームと実際の表示で、上部全体の高さ、見える内容、文字拡大時の状態を確認します。幅390pxの発注一覧では、本文16pxを保ったまま最初の行の開始位置が470pxから228pxに上がり、全体が見える項目は2件から3件に増えました。拡大時に見つかった不具合は元の結果を保存し、指針と試作画面を修正して再確認しました。検証範囲は Phase 2 のワイヤーフレームです。[比較画面](docs/research/2026-11-15-aphrodite-main-first-eval/comparison.html)・[実測結果と制約](docs/research/2026-11-15-aphrodite-main-first-eval/result.md)。

## v7.9.0 — 設計が目標から逆算して削る:Zephermine の逆算点検と Aphrodite のテキスト予算

Zephermine は、インタビューで尋ねた締め切りを spec の `기한·제약` 行に残します。詳細設計の直前(Step 15)に、成功基準や課題への寄与を示せない計画項目を「省略・代替・後回し」に分けて外し、決定者の立場から「採用・条件付き採用・差し戻し」を1段落で判定します。質問・ステップ・成果物ファイルは増えません。Aphrodite は画面のテキストを減らします。ブロックカタログにテキスト予算(画面の頭はタイトル+補助1つ+主要アクション、ブロックの説明文は既定で0)を設け、eyebrow・サブテキスト・説明行を任意要素にしました。ワイヤーフレームのゲートは5つの基準を見る前にブロックと説明文を削り、明瞭さを「説明文を消しても理解できるか」で判定します。同じ題材のブラインド実行で、最初の画面の説明文は0になりました。最初のルールは「これから埋まる領域」まで削って画面の下半分を空にしたため、画面タイプの骨格は残すように直しました。作業者が繰り返し指摘した曖昧さも整理しました。合う Interface Mode がなければ `Mode: 없음` と記し、契約の検証が目的・範囲の未決だけで失敗する場合は合格ではなく `결정 대기`(決定待ち)で終えます。確認したのは初回起動ダッシュボードの題材1つをワイヤーフレーム段階まで実行した結果で、ランディングページでは検証していません。

## v7.8.1 — 契約テンプレートに役割の節を追加、業種別パレットCSVを削除

v7.8.0 の追補が2つあります。1つ目に、Experience Contract のテンプレートに `## System Roles` と `## Role Variants` を加えました。検証器は System Roles があれば Role Variants を求めていましたが、テンプレートに2つの節がなく、ブラインド実行で Phase 2 の下書きに入れるべきか判断できませんでした。検証器が求めうる節がすべてテンプレートにあるかを照合するテストも加えました。2つ目に、業種別パレットCSVを削除しました。以前の整理の後に残った9行は NFT・量子コンピューティング・ドローン管制のような特殊な業種(ネオン色3つ)で、`--type` なしで実行すると候補3つのうち1〜2つがここから選ばれていました。`select-diverse-palettes.js` は motion-first プレイブックの色レーン11本からのみ選び、計算だけして捨てていたストック色の判定をレーンにも適用します。

## v7.8.0 — Aphrodite が依頼の決定レイヤーを先に判定し、PRODUCT.md を読むように

Aphrodite は何かを読む前に、依頼がどの決定(strategy・scope・structure・skeleton・surface)に関わるかを判定してブリーフの1行目に書き、その層は詳しく、より基本的な層は要約だけを読みます。要約は新しいルートの `PRODUCT.md`(60行以内)で、対象者・最初の作業・作らないものを、決定ごとに `사용자`(人が決定)・`AI 권장`(AI推奨、未確認)・`미결`(未決)のラベル付きで記録します。上流の企画文書は人の確認が記録されている場合だけ人の決定とみなします。上流で除外済みの機能を依頼されると、ワイヤーフレームの前に範囲の決定1件を示して止まります。Experience Contract に任意の `## Open Decisions` 表が加わり、目的・範囲が未決なら実装に進みません。データのないユーザーのダッシュボードが KPI カード4枚から始まらないようにし、壊れていたデザインDBの2行を修正し、`/aphrodite <planning_dir>` で Zephermine の計画を受け取ります。すべての CLI が UI 作業の前に `DESIGN.md` と一緒に `PRODUCT.md` を読みます。同じ例題での改修前後のブラインド実行では、1回に読むハーネス文書が 2,277〜2,569行から 813〜1,730行に減りました([評価](docs/research/2026-11-04-aphrodite-eval/after.md))。

## v7.7.0 — Argos の最終再点検

Argos は初回検査と許可された修正の後、欠陥が見つからなかった場合も別途再点検します。対象範囲の主要な処理と、該当する正常・拒否・境界値のケースを再実行します。新たな欠陥は既存の修正ループに戻し、再点検は既定で最大2回です。報告書には発見事項、修正、実行した証拠と未実行の検査を分けて記録します。修正後の最終再点検が未完了なら PASS にしません。読み取り専用や対象フェーズの指定も維持します。手順とインストール関連の検査は通過しましたが、実際のプロジェクトでの実行は未検証です。

## v7.6.1 — 更新のお知らせを2つ修正(リリース直後の誤表示、セッション開始時に一度も出なかった問題)

1つ目に、更新チェックはリモートの`VERSION`がローカルと異なるだけで新しいバージョンがあると表示していました。GitHubの元ファイルはプッシュ後の数分間、前の`VERSION`を返すことがあるため、リリース直後にインストールすると、より低いバージョンについて「New version available」が出ていました。現在は数値で比較し、リモートの方が高いときだけ表示します(7.10.0は7.6.0より高い)。以前のチェックが残した「より低いバージョン」のキャッシュは無視します。2つ目に、セッション開始時の更新のお知らせが一度も表示されていませんでした。インストールされたフックはCLIの設定フォルダー(例: `~/.claude/hooks`)で動き、すぐ隣の`scripts/update-check`を探していましたが、そこにそのファイルはありません。さらにお知らせをstderrに出していましたが、Claude Codeは終了コード0のフックのstderrを表示するとは約束していません。現在はインストーラーがリポジトリの場所を`~/.skill-olympus/repo-root`に記録し、フックはその記録でチェックスクリプトを見つけ、更新のお知らせとMnemoのエラー件数のお知らせを、フックのドキュメントがユーザー向けのメッセージとして定めている`systemMessage`ひとつで返します。このため、セッション開始時に実際にGitHubでバージョンを確認するようになります(最大1時間に1回、5秒でタイムアウト)。プライバシーポリシー草案にすでに書かれていた動作で、止めるには`OLYMPUS_UPDATE_CHECK_DISABLE=1`を設定してください。インストーラー自身の表示は「New version available: vX, installed vY」になりました。場所が記録されるよう、インストーラーを一度実行してください。

## v7.6.0 — Aphroditeが韓国語の改行を実測し、複数画面のモバイルアプリの規則を追加、変更のない会話ファイルの再書き込みを停止

変更は3つです。1つ目に、Aphroditeが韓国語の改行を実際に測るようになりました。hanmariyang/giting-skills の hangul-wrap v0.2.2(MIT)から移した`skills/design-plan/scripts/wrapcheck.mjs`は、Chromium系ブラウザで1文字ずつ画面上の位置を読んで行を組み立て直し、語が2行に分かれた箇所とはみ出した文字を見つけます。`--text`・`--zoom`を200%にすると、ボタン文字の切れと、別の要素が押されてしまう箇所も見つけます。必要なのはNode 22以上とChrome・Edge・Chromiumだけで、インストールするパッケージはありません。元のスクリプトから4か所を変えました。WindowsのEdgeとユーザーフォルダーのChromeを探すこと、Webフォントの待機を`--font-timeout`(既定3000ms)で打ち切ること(読み込みが終わらないフォントでは元のスクリプトは止まっていました)、loadイベントの後に`--wait`だけ待つこと、この2つのオプションをヘルプに書いたことです。`references/korean-line-break.md`は場所ごとの処方(見出しは`keep-all`+`text-wrap: balance`、本文は`keep-all`+`text-wrap: pretty`、狭いセルには`keep-all`を付けない、コードとURLは`overflow-wrap: anywhere`、`break-all`は使わない)を定め、Phase 6-4では360・390・768・1280pxで測ります。2つ目に、ユーザーが何かを作ったり予約したりする複数画面のモバイルアプリでは、Aphroditeが決まった段階ごとに`references/korean-mobile-app.md`を読みます。vmc-inner-circle/k-style-ui-ux v0.18.1(MIT)の規則を移した文書です。対象ごとに作成・表示・編集・最後(結果画面)を埋めるフローループ、画面の情報の順序を決める人物カード、すべての画面が引用する事実表、最初の画面の主役で決めるホーム7・詳細6・一覧6の画面タイプ(韓国のアプリ37個とモバイルWeb 57か所の画面296枚から分類)、下部ボタン・ボタンの文言・バッジ・選択状態といった韓国のアプリの規則、2つ以上のアプリが行っていることだけに従う市場の慣例、P0・P1チェックリストを収めました。Experience Contractには任意の節`## Object Flows`・`## Scenario Facts`が加わり、検証スクリプトは結果画面なしで終わるフロー(最後の列がその対象の表示・作成画面か`n/a`)を失敗とします。プラグインのスクリプト、ブランドパレット、画像検索は取り込んでいません。画像検索はBingの結果ページを取得し、著作権のある写真を許可しているためです。3つ目に、セッション開始時の復旧が変更のないファイルを書き直さなくなりました。以前は開始や圧縮のたびにCodexの会話ファイル72個とインデックスを同じ内容で書き直し、更新日時だけを変えていました。現在は日付ファイルをバイトが異なるときだけ書き、2つの復旧スクリプトはどちらもインデックスのJSONの値が同じなら書きません。

## v7.5.6 — 古いセッションの入力復旧での重複保存を防止、Chrome DevTools・GitHub MCPを削除

Mnemoは、記録マーカーのない2026-10-12より前のセッションから抜けたユーザー入力を復旧するとき、同じ日の会話ファイルに同じ文があるかどうかで保存済みかを判断します。この比較は`User`見出しの後の空行がちょうど1行の場合しか見ていませんでした。古いフックは空行を多く入れることがあったため、保存済みの入力が抜けたものに見え、全期間の復旧(`--all`)でもう一度保存されるおそれがありました。現在はUser記録の本文全体を、空白や改行の違いを無視して比較します。ほかの記録の先頭部分とだけ一致するメッセージは、引き続き新しい入力として扱います。このリポジトリでの全期間のドライランは0件になりました。また、選択インストールだったChrome DevToolsとGitHub MCPの設定を削除しました。`install-mcp`スクリプトの一覧と名前指定のインストールから外れ、`--all`もChrome DevToolsをインストールしなくなりました。セットアップガイドとスマートセットアップの推奨からもGitHub MCPを外したので、選択MCPはContext7だけです。既存の登録には触れず、完全アンインストールでは以前の`chrome-devtools`登録を引き続き削除します。

## v7.5.5 — Claude Codeで回答中に送ったメッセージが会話記録に残らない問題を修正

Claude Codeが回答している途中に送ったメッセージが、会話記録に残っていませんでした。v7.0.5以降、プロンプトフックは直前と同じ`prompt_id`の入力を、内容を比べずに重複として捨てていました。回答中に送ったメッセージは、進行中のターンの`prompt_id`を付けて届くと考えられます(推論です。キューに入ったメッセージでフックがいつ実行されるかは公式ドキュメントに書かれていません)。それ以降のセッションではこうしたメッセージ9件のうち8件が抜け、同じClaude Codeバージョンのそれ以前のセッションでは15件すべてが保存されていました。これを補うはずだったセッション開始時の復旧は回答テキストしか復旧せず、`CLAUDE_CONFIG_DIR`(例: TermSnapのアカウントフォルダー)の元セッションも見つけられなかったため、欠落は何の表示もなく残りました。現在はStopフックが元セッションから前回の回答以降の人の入力を探し、抜けていたものを回答より前に、送信した時刻で保存します。セッション開始時の復旧は`CLAUDE_CONFIG_DIR`と`~/.claude`の両方を見て、抜けたユーザー入力も補います。回答はターンごとに最終回答だけを復旧し、ツール呼び出しの間の途中経過の文は入れず、直近10分以内に更新されたセッションの終わっていないターンは次の実行に回します。保存フックが入力を受け取れなかった場合は、何も残さずに終了せず`.claude/mnemo-errors.log`に記録します。自動復旧の範囲は直近7日なので、それより古い欠落は`skills/mnemo/scripts/reconcile_conversations.py --project-root <プロジェクト> --days <日数>`で補ってください。ほかのCLIの保存方法は変わっていません。

## v7.5.4 — Claude Codeプラグインマーケットプレイスとしての配布を廃止

このリポジトリをClaude Codeプラグインマーケットプレイスとして使う経路を廃止しました。`.claude-plugin/marketplace.json`・`plugin.json`と、この2つを読むだけだった`scripts/build_plugins.py`を削除しました。プラグインとしてインストールすると、公開スキル103個がすべて`/skill-olympus:名前`として有効になり(インストーラーはエントリーポイントのスキルだけを有効にし、残り78個はsource-onlyモジュールのままにします)、Mnemoフック・MCP・ルールは一切入りませんでした。インストール経路は`install.bat`・`install.sh`だけになりました。`/plugin marketplace add`でこのリポジトリを登録していた場合、手元のコピーはそのまま動きますが、今後は更新されません。`/plugin`から削除してインストーラーを実行してください。バージョンは`VERSION`だけで管理し(`scripts/bump_version.py`)、テストがCHANGELOGの最新リリースと一致するかを確認します。

## v7.5.3 — MnemoのWindows保存エラーとCLAUDE_CONFIG_DIRのルール更新漏れを修正

WindowsでMnemoが状態ファイル(例: `.grok-events.json`)を置き換える瞬間に、別のMnemoプロセスがそのファイルを検査していると、`EPERM`で保存が失敗していました。テストを4つ並列で実行すると、Grokの同時保存テストが120回中9回失敗しました。内容はすでに保留フォルダーにあり次の保存で書き込まれましたが、フックはエラーで終了していました。現在は少し待って再試行し、同じ条件で120回中0回の失敗でした。また、Claude Codeが`CLAUDE_CONFIG_DIR`(例: TermSnapのアカウントフォルダー)を使う場合、インストーラーはそのフォルダーの`CLAUDE.md`を`mnemo install.js --check`が失敗したときにだけ更新しますが、この検査はルールブロックの有無しか見ていませんでした。そのため、ルールテンプレートだけが変わったリリースはそのフォルダーに反映されませんでした。現在はブロックの内容をテンプレートと比較するため、次のインストールで更新され、ブロック外に自分で書いた内容はそのまま残ります。テストも、`CLAUDE_CONFIG_DIR`や`APPDATA`が設定された環境で実際のClaude・Devin設定に書き込まないようにしました。

## v7.5.2 — WindowsでMnemoの同時保存がまれに失敗する問題を修正

別のプロセスが保留ファイルやロックフォルダーを削除・名前変更している最中、Windowsは「見つからない」ではなく`EBADF`や`EPERM`を返すことがあり、保存先の境界検査がプロジェクトルートを拒否していました。13件を同時に保存するテストでは60回中5回(約8%)でこの失敗が起き、保留ファイルを書く前だったため、失敗したターンは再試行キューにも残りませんでした。現在は少し待って再確認し、最後まで読めない項目は引き続き拒否します。5つのCLIアダプターすべてに適用されます。

## v7.5.1 — humanizerに上流のライセンス表示を同梱

humanizerスキルの元になった2つのプロジェクト([blader/humanizer](https://github.com/blader/humanizer)、[im-not-ai](https://github.com/epoko77-ai/im-not-ai))のMITライセンス原文を、`LICENSE.upstream-humanizer`と`LICENSE.upstream-im-not-ai`として同梱しました。原文は変更しておらず、スキルと一緒にインストールされます。スキルの規則は変わっていません。

## v7.5.0 — humanizerの韓国語モジュールをim-not-aiの最新版に合わせる

humanizerの韓国語モジュールを[im-not-ai](https://github.com/epoko77-ai/im-not-ai) `b37e020`に合わせて更新しました。パターンは84個で、実測で最も強い信号である「A가 아니라 B」(AではなくB)構文を追加しています。推量や当為の表現は断定や提案に置き換えず、形を変えるか位置を移すだけにとどめます。医療・法律・政策・交渉の文書では婉曲表現を残します。AIより人がよく使う表現は、密集している場合にだけ直します。自己検査では婉曲・義務の表現と連結語尾の読点の数を比べ、内容アンカー(必ず残すべき事実・数値・名前)が残っていることを確認します。これらの規則と食い違っていた例文は書き直しました。上流のスクリプトとマルチエージェント構成は移植しておらず、上流コーパスに対する書き直しの品質は測定していません。

## v7.4.3 — 調査と推奨案を先に示し、失敗と再開状態を引き継ぐ

設計では根拠・推奨案・制約を先に示し、工程や再開をまたいで既存の回答を引き継ぎます。ArgosとMinosは既存の修正上限内で共通の原因調査手順を使い、Zeusは最終判定・探索的QAの失敗・使用済みの試行回数を保持し、旧パスの状態を復旧した根拠を確認して再開します。Chronosは`Complete`・`Blocked`・`Exhausted`を区別します。レビューとワーカーへの引き継ぎは元の対象範囲・基準点を保ち、autoresearchは根拠のない変更や独立性を失った評価結果を採用しません。検査結果と限界は[ワークフローの改善記録](docs/research/2026-10-28-superpowers-olympus-improvements.md)と[設計・再開の検証記録](docs/research/2026-10-28-olympus-proposal-first-improvements.md)にまとめています。聞き取り時間の短縮や、すべてのCLIでの製品開発フロー全体の実行は実証していません。

## v7.4.2 — Context7を任意インストールに変更

統合インストーラーがClaude、Codex、Antigravityに標準登録するMCPはPlaywrightのみになりました。GrokはClaudeのインストールを共有します。既存のContext7登録、名前を指定した追加、個別MCPスクリプトの`--all`は引き続き使えます。ZephermineのセクションテンプレートからContext7の必須指定を外し、プロジェクトの依存バージョン、既存コード、そのバージョンの公式ドキュメントを先に確認する手順にしました。セットアップガイドとリソースの推奨設定も更新しました。インストーラー、ポリシー、共通frontmatter、モジュール解決の検査53件が通過しています。[MCP設定ガイド](mcp-configs/README.md)を参照してください。

## v7.4.1 — メインは業務分担、ワーカーは実装と関連テストを担当

PoseidonとDaedalusでは、メインエージェントが業務分担・依存関係の調整・検証・最終統合を担当し、ワーカーが実装と関連テストを行います。人数やファイル数を基準に分割せず、一緒に判断する必要がある作業をまとめて割り当てます。関連する修正・再テストは同じ担当者が続け、順序に依存する作業は一人にまとめるか順番に割り当てます。メインによる直接実装は、委任できない場合や委任が失敗した場合の代替手段です。Zeusも同じ契約に従い、MCPを選ぶかどうかに関係なく共通PM手順を読みます。タスク状態の更新はメインが行い、Waveごとのレビューとトリップワイヤー判定を維持します。回帰テスト73件、スキル形式検査5件、独立した分担シナリオを確認しました。実製品の品質・速度・コストの改善は未測定です。[ワークフローガイド](docs/workflow-guide.md)を参照してください。

## v7.4.0 — 実行中の進め方を見直し、復旧と改善の効果を分けて記録する

Poseidon と Daedalus は、再試行の前に失敗の原因を確認します。明確な実装不具合は直接修正し、文脈の不足、タスク分割、ツールの実行順序に問題がある場合は、既存の再試行上限内で変更案を比較します。選択済みの実行エンジンは維持します。タスクが復旧しても入力条件が変わっていれば、進め方の改善効果は未検証として `recovered + unverified` を記録します。Mnemo は引き継ぎ時に根拠と適用条件を保存します。変更したのはスキルの実行手順で、新たな実行エンジンではありません。

Minos は現行の要件と仕様に照らして実装とテストの修正対象を決めます。Zephermine は需要の未検証状態を引き継ぎ、再現可能な AI 評価条件をセクションの受け入れ基準に含め、Argos が証拠を確認します。Daedalus は処理フローが変わらない小さな修正を既存の契約とテストで検証します。関連する回帰検査 56 件が通過し、実行中の調整を扱う 2 種類のケースを計 3 回実行しました。Codex のグローバルカタログ経由の動作も確認済みですが、一般的な品質・速度・コスト改善は実証していません。[検証記録](docs/research/2026-10-22-execution-adjustment-validation.md)・[Builder ワークフロー比較](docs/research/2026-10-22-builder-workflow-implementation-validation.md)。

## v7.3.0 — 計画にトリップワイヤーを置き、実装の区切りごとに判定する

Zephermine の計画にトリップワイヤーを入れました。決定するときにあらかじめ決めておく「見直す条件」です。`## 전략 선택` の下に、客観指標を計測場所と判定区間（実装中・リリース後）とともに定め、初期シグナル、継続条件、修正の閾値、中止を検討する条件を書きます。すべての数値には、出典のある「検証済み」か、確認方法と時期のある「仮定」かを明記します。実測の基準値から選んだ閾値も仮定です。最もリスクの高い仮定は依存関係のないセクションに切り出し、最初の Wave で判定します。判定は実装ハーネスがそれぞれの区切りで行います。Poseidon（`/agent-team`）は各 Wave のコードレビュー後、次の Wave の前に、Daedalus（`workpm`）はリスク仮定の作業直後と工程点検の前に判定します。Chronos は毎サイクル判定し、修正や中止検討の線に達すると残りの課題を製品判断として保留します。Zeus は止まらず決定台帳に記録し、中止検討はレポートの先頭に置きます。段階はリーダーが付け、決定は判定者が行い、すでに達した段階は後から線を動かしても消しません。安全・法令の指標は見直しを待たずに即座に止めます。Athena も GO・CONDITIONAL GO の判定に同じ形式を付けます。ガイドだけを渡した作業者にブラインド監査をさせたところ、サンプルの実行記録に仕込んだ欠陥をすべて見つけ、結果を見た後に基準値を下げた箇所も見つけました。Node テスト 272 件が通過しました。

## v7.2.1 — フォント読み込みの検証で `document.fonts.check()` を根拠にしない

フォント読み込みの検証手順は `document.fonts.check()` を信頼しなくなりました。この呼び出しは、どの `@font-face` も宣言していない名前に対しても、文字がシステムフォントで代替表示されている間でも `true` を返します。v7.2.0 で修正した Pretendard の誤りが検証を通ったのはこのためで、computed の `font-family` も宣言値をそのまま返すだけです。Aphrodite の `DESIGN.md` ガイドと `ui-ux-auditor` のタイポグラフィ点検は、ファミリー名を読み込んだ CSS からそのまま写し（jsDelivr の可変 CSS は `'Pretendard Variable'`、静的 CSS は `Pretendard`、GOV は `'Pretendard GOV'`）、`document.fonts.load()` の結果と描画幅の比較で判定するよう案内します。ガイドにはそのまま実行できる判定コードを載せました。改訂部分だけを渡した作業者にブラインドで監査させたところ、仕込んだ欠陥を見つけ、最初の判定コードの誤判定も見つけました。ラテンフォントが先頭にある見出しスタックでは、名前が誤っていても適用済みと出ていました。判定コードは現在、空白のない文を実際の太さで測り、確認するフォントだけを除いたスタックと比較します。ガイドのコードをそのまま実行すると、正しい名前で 5 face、誤った名前で 0 face を読み込みます。Node テスト 265 件が通過しました。

## v7.2.0 — 動画のブリーフ種別とアプリ紹介キャプチャ、信頼重視のデザインレシピ

`/video-maker` にブリーフ種別と Capture 段階を追加しました。既定は `narrated` で、`motion-short` は音声と字幕なしの約 10 秒のモーション短編を作り、`app-promo` は台本の前に実際の画面を撮影します。ローンチ映像はキャプチャしたページから、アプリデモは決定的な再生のあとに仮想カメラを加えて作ります。キャプチャに失敗した場合は偽の UI を作らずに停止します。韓国語ナレーションの既定値として、韓国語の音声がない Kokoro は使わず、Typecast は単語・文字単位のタイムスタンプを受け取り、Gemini TTS をプロバイダーに追加し、TTS 台本がある場合は自由な書き起こしより強制アラインメントを優先します。レンダー QA は静止したフレームとラウドネスを数値で測り、生成・キャプチャした素材ごとにハッシュを記録します。HeyGen HyperFrames バンドルの参照は v0.8.168 に合わせました。このバージョンでは storyboard・script 形式ファイルの場所が変わり、CLI の実行に `HYPERFRAMES_SKIP_SKILLS=1` が必要です。Aphrodite の `frontend-design` モジュールには `corporate-trust` スタイルレシピを追加しました。規制業界・B2B・公共調達向けで、実際の数値や認証がある場合にだけ使う条件付きの候補です。信頼を優先する画面では、`DESIGN.md` に理由を書けばシステムフォントや Pretendard 500〜600 の見出しを使えます。Trust & Authority スタイルは点滅する指標をやめ、ほぼ動かないモーションにしました。10 のレシピの 36 か所のフォント指定に `Pretendard Variable` を加えました。jsDelivr の可変 CSS が宣言する名前はこれだけで、これまで韓国語はシステムのゴシック体に置き換わっていました（同じ文が 389.3px ではなく 446.8px）。新しい契約テストがこの誤りを検出します。Node テスト 265 件が通過しました。

## v7.1.1 — Mnemo Doctor の誤検出と見落としを修正

Mnemo Doctor と recall は、メタ行とエントリ名を一つの共通ルールで読み取ります。467 エントリのプロジェクトで報告された誤検出と見落としを修正しました。`- **Date**:` のような太字の見出しがあるエントリは小見出しごとに分割されず、旧形式の `### NNN-slug` 見出しリンクも recall と同じく Doctor で解決されます。ステータス行の数行下に書いた置き換え理由も検出します。存在しないエントリを指す `depends-on` を数え、完全に置き換えたエントリに依存し続ける `CURRENT` を示します。両ツールが読み飛ばしていた UTF-8 BOM 付きのエントリファイルも読み取ります。サイズ検査はドット接頭辞の派生ファイルとバックアップフォルダを除外し、`--fix`/`--promote-structure` は元のバイトをバックアップして CRLF 改行を保持します。韓国語のフィールド名は recall や他の CLI が読めないため、受け入れずに報告します。共通の Mnemo スクリプトを通じて 5 つの CLI すべてに反映されます。Python 検査 260 件が通過し、報告元のプロジェクトでライフサイクル参照の未解決は 13→0、理由のない置き換えは 16→0 になりました。

## v7.1.0 — Codex のワーカー履歴を参照

PM の正確なセッション ID から直属・配下のサブエージェントを探し、メッセージ・ツール呼び出し・実行結果・報告を元の行番号とともに読み取れます。ユーザーが `/fork` で分岐した会話も保存し、復旧では親から引き継いだターンを除外します。この履歴参照機能は Codex 専用です。v7.0.5 の共通保存処理は Claude Code・Codex・Grok・Antigravity・Devin で継続して使えます。74 件の検査に加え、インストール済みフックの実行と実際のワーカー履歴の参照を確認しました。

## v7.0.5 — 会話の保存漏れを修正

Claude Code・Codex・Antigravity・Grok・Devin の Mnemo 保存処理を共通化しました。短い `OK`、回答前の追加入力、バックスラッシュを含む原文を保持し、書き込みに失敗した内容は `conversations/.mnemo-pending/` に残して次の保存イベントで再試行します。Claude の UUID は回答本文の保存を確認してから登録します。Devin の遅れて届く回答は、前のプロンプトに対応する DB 行の範囲で取得します。

すべての保存アダプターに Node.js が必要です。Devin の回答取得には Python 3 も必要です。Windows の 250 テスト、インストール済みアダプターの 24 テスト、および実際の Claude・Grok・agy・Devin による `OK` の保存を確認しました。再インストール用コードも更新しています。詳細は[共通の保存契約](skills/mnemo/references/record-storage.md)をご覧ください。

## v6.17.0 — 完了基準を ID 付きの約束に

設計と実装が名前の付いた約束を共有するようになりました。zephermine は各セクションの受け入れ基準に固定 ID（`AC-NN-k`）、観察可能な動作、根拠、検証方法を付けて `checklist.md` にまとめ、すべての課題に AC があること、すべての AC が検証可能であること、AC 同士が矛盾しないことを確認します。Poseidon・Daedalus・Chronos は同じ `checklist-status.md` 台帳に進捗を記録し（`proved` には実行した証拠が必要で、全行が `proved` のときだけ完了）、Argos はその証拠を再実行して確認し（Phase 4A）、Clio は未達の AC を NO-GO の理由に数えます。`api-spec.md` は各画面が表示・操作する内容から始まり、すべての一覧 API にページネーションを、エラーには共通のコード形式を適用し、一覧の絞り込み・並べ替え列をインデックス計画に反映します。Poseidon の所有権チェックは `HEAD~N` ではなく開始時点の基準と比較し、autoresearch は最適化に使わなかった holdout 入力で最終判定します。同名スキルと重複していたカスタムエージェント 6 個を削除しました（エージェントソース 42 → 36）。

[変更履歴](CHANGELOG.md)

## v6.14.1 — Python の判定を名前ではなく実行で行う

フックとインストール点検が、名前だけの Python を本物と取り違えなくなりました。Windows の `python`・`python3` は PATH にあっても実行できないストアのエイリアスの場合があり、macOS には `python3` しかありません。アンカー索引の再生成フックと API 検証フックは、`python`・`py`・`python3` のうち実際に実行できる最初のコマンドを使うため、再生成を飛ばしたり偽の構文エラーを出したりせず、空白を含むプロジェクトパスでも動作します。`install.js --check` は Python のインストール方法とエイリアスの無効化方法を案内し、エージェントは 3 つすべてが失敗したときだけ引き継ぎツールを使えないと報告します。

[変更履歴](CHANGELOG.md)

## v6.14.0 — Mnemo 引き継ぎのコンポーネントマップ点検

TermSnap のコンポーネントマップ（`codemap/component-map.json`）があるプロジェクトでは、`create_handoff.py` が `Component map:` 行を書きます。TermSnap が生成する `codemap/components/owners.json` を読み、今回のセッションのファイルのうち担当コンポーネントがないもの、マップの再生成が必要なもの、マップのエラーを知らせます。`validate_handoff.py` は、その結果に `→ 배정함:`（割り当て済み）も `→ 보류:`（保留）もない場合に警告します。マップのないプロジェクトには行が付きません。スキルは契約ファイルを読むだけで、マップの修正や TermSnap のソース判定規則の再実装は行いません。あわせて、ドットで始まるフォルダー（`.github/…`）のパスが先頭のドットを失い、Files Modified とアンカー照会から漏れていた問題も修正しました。

[変更履歴](CHANGELOG.md)

## v6.13.0 — Mnemo タグ予約フィールド

タグ行の予約フィールドに `arch:NNN` に加えて `learned:NNN`・`gotcha:NNN` を追加しました。`validate_handoff.py` は、**現在のセッション**が触れた記憶エントリーの番号がタグ行にない場合や、`arch-057` のようにハイフンで書かれた場合に警告します。セッションは引き継ぎの出所にある `session <uuid>` で特定するため、同じ日の別セッションの項目は混ざりません。更新は Windows で `install.bat`、macOS/Linux で `bash install.sh` を実行します。

[変更履歴](CHANGELOG.md)

## v6.12.0 — Mnemo 更新

Mnemo 専用のセッション学習・プロジェクト内スキル改善・比較評価の手順を、Claude Code、Codex、Antigravity、Grok の各アダプターに同梱しました。単独導入に共有スキル `skill-evolve`、`autoresearch`、`memory-distill` は不要です。引き継ぎは確認した依頼と根拠を `--origin` と `--origin-source` の組で渡し、未指定の出所を推測しません。更新は Windows で `install.bat`、macOS/Linux で `bash install.sh` を実行します。プロジェクト規則の自動初期化と doctor 連携は未実装で、LLM の改善判断品質は未測定です。

[専用手順](skills/mnemo/references/self-improvement.md) · [変更履歴](CHANGELOG.md)
