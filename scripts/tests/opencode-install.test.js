const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const state = require("../install-state");
const { verify, smoke } = require("../verify-install");
const { localConfig } = require("../opencode-ollama");
const { isolatedHomeEnv } = require("./isolated-home-env");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "olympus-open-code-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const dir = path.join(root, "custom config");
  const rules = path.join(dir, "AGENTS.md");
  const plugin = path.join(dir, "plugins/opencode-mnemo.js");
  const aliases = path.join(dir, "plugins/olympus-commands.js");
  fs.mkdirSync(dir);
  const original = Buffer.from("\uFEFF개인 지침\r\nline 2");
  fs.writeFileSync(rules, original);
  fs.writeFileSync(path.join(dir, "package.json"), '{"type":"module"}');
  const env = isolatedHomeEnv(root, { OPENCODE_CONFIG_DIR: dir });
  function run(arg = "", success = true) {
    const result = spawnSync(process.execPath, [path.resolve(__dirname, "../install-opencode.js"), ...(arg ? [arg] : [])],
      { encoding: "utf8", env });
    assert.equal(result.status, success ? 0 : 1, result.stdout + result.stderr);
    return result.stderr;
  }
  return { root, dir, plugin, rules, aliases, original, run };
}

test("OpenCode install is repeatable, preserves personal aliases and restores rule bytes", async t => {
  const f = fixture(t);
  f.run();
  f.run();
  f.run("--check");
  assert.equal(fs.readFileSync(f.rules, "utf8").split("OPENCODE-MNEMO:START").length, 2);
  const config = { command: { minos: { template: "personal" } } };
  const commands = await (await import(pathToFileURL(f.aliases))).default();
  await commands.config(config);
  assert.equal(config.command.minos.template, "personal");
  assert.match(config.command.poseidon.template, /agent-team.*\$ARGUMENTS/s);
  assert.match(config.command.mnemo.template, /mnemo/);
  assert.match(config.command.aegis.template, /aegis.*\$ARGUMENTS/s);
  assert.equal(config.command["code-reviewer"], undefined);
  assert.equal(config.command["grok-mnemo"], undefined);
  // source-only로 내린 다이달로스는 명령으로도 별칭으로도 등록하지 않는다.
  assert.equal(config.command.workpm, undefined);
  assert.equal(config.command.daedalus, undefined);
  assert.equal(typeof (await import(pathToFileURL(f.plugin))).default, "function");
  f.run("--uninstall");
  f.run("--uninstall");
  assert.deepEqual(fs.readFileSync(f.rules), f.original);
  assert.ok(!fs.existsSync(f.plugin));
});

test("OpenCode preflights unmanaged and changed files, bad marker pairs and linked directories", t => {
  const f = fixture(t);
  const plugins = path.dirname(f.plugin);
  const external = path.join(f.root, "external");
  fs.mkdirSync(external);
  fs.symlinkSync(external, plugins, "junction");
  assert.match(f.run("", false), /Unsafe/);
  assert.deepEqual(fs.readdirSync(external), []);
  fs.unlinkSync(plugins);
  fs.mkdirSync(plugins);
  fs.writeFileSync(f.plugin, "personal");
  assert.match(f.run("", false), /Preserved/);
  assert.deepEqual(fs.readFileSync(f.rules), f.original);
  fs.unlinkSync(f.plugin);
  fs.appendFileSync(f.rules, "<!-- OPENCODE-MNEMO:START -->");
  assert.match(f.run("", false), /Malformed/);
  assert.equal(fs.existsSync(f.plugin), false);
  fs.writeFileSync(f.rules, f.original);
  f.run();
  fs.appendFileSync(f.plugin, "// custom");
  for (const mode of ["--check", "", "--uninstall"]) assert.match(f.run(mode, false), /Preserved/);
  assert.match(fs.readFileSync(f.plugin, "utf8"), /custom$/);
});

test("OpenCode snapshots restore managed files and verify installed capture outside OS temp", t => {
  const f = fixture(t);
  const roots = { ...state.homes(), opencode: f.dir };
  const snapshot = state.begin(["opencode"], { backupRoot: f.root, roots });
  f.run();
  state.finish(snapshot);
  assert.equal(verify(snapshot).status, "PASS");
  const parent = os.homedir();
  if (!process.env.MNEMO_DISABLE && !parent.startsWith(os.tmpdir())) {
    assert.equal(smoke("opencode", roots, parent).status, "PASS");
  }
  state.restore(snapshot, true);
  assert.deepEqual(fs.readFileSync(f.rules), f.original);
  assert.ok(!fs.existsSync(f.plugin));
});

test("Ollama profile respects serving limits, model capabilities and explicit light mode", () => {
  const model = "local:latest";
  const metadata = { capabilities: ["completion", "tools"], serving_context_length: 8192 };
  const normal = localConfig(model, metadata);
  assert.equal(normal.model, "ollama/local:latest");
  assert.equal(normal.provider.ollama.models[model].limit.context, 8192);
  assert.equal(normal.permission, undefined);
  const light = localConfig(model, { ...metadata, serving_context_length: 32768 }, true);
  assert.equal(light.permission.task, "deny");
  assert.equal(light.compaction.auto, false);
  assert.deepEqual(light.provider.ollama.models[model].limit, { context: 32768, output: 2048 });
  const text = localConfig(model, { ...metadata, capabilities: ["completion"] });
  assert.equal(text.provider.ollama.models[model].tool_call, false);
  assert.equal(text.permission.skill, "deny");
  assert.throws(() => localConfig(model, { ...metadata, remote_host: "remote" }), /local/);
  assert.throws(() => localConfig(model, { capabilities: ["embedding"] }), /completion/);
});
