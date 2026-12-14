const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { copyMnemoSupportFiles } = require('../skill-catalog');
const { isolatedHomeEnv } = require('./isolated-home-env');

const repo = path.resolve(__dirname, '../..');
const installer = path.join(repo, 'skills/mnemo/install.js');
const extension = process.platform === 'win32' ? 'ps1' : 'sh';

function fixture(t, initialSettings) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'mnemo-storage-install-'));
  t.after(() => {
    assert.equal(path.dirname(home), path.resolve(os.tmpdir()));
    assert.ok(path.basename(home).startsWith('mnemo-storage-install-'));
    fs.rmSync(home, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  });
  const claude = path.join(home, '.claude');
  fs.mkdirSync(claude);
  const settingsPath = path.join(claude, 'settings.json');
  fs.writeFileSync(settingsPath, JSON.stringify(initialSettings));
  const nativeMemory = path.join(claude, 'projects', 'legacy-project', 'memory', 'MEMORY.md');
  fs.mkdirSync(path.dirname(nativeMemory), { recursive: true });
  fs.writeFileSync(nativeMemory, 'Preserve existing native memory.\n');
  const originalMemory = fs.readFileSync(nativeMemory);
  const statePath = path.join(claude, '.mnemo-native-memory.json');
  const env = isolatedHomeEnv(home, {
    CLAUDE_CONFIG_DIR: claude, CODEX_HOME: path.join(home, '.codex'),
    ANTIGRAVITY_HOME: path.join(home, '.gemini'), GROK_HOME: path.join(home, '.grok'),
  });
  // Verify the spawned Node runtime sees our isolated home before an installer
  // can touch settings; never depend on the real profile's current environment.
  const probe = spawnSync(process.execPath, ['-e', 'process.stdout.write(require("node:os").homedir())'], { env, encoding: 'utf8', windowsHide: true });
  assert.equal(probe.status, 0, probe.stderr);
  assert.equal(path.resolve(probe.stdout), path.resolve(home));
  const execute = (...args) => spawnSync(process.execPath, args, { cwd: home, env, encoding: 'utf8', timeout: 30000, windowsHide: true });
  const run = (...args) => execute(installer, ...args);
  const configure = (mode = '--bash') => execute(path.join(repo, 'install-hooks-config.js'), path.join(claude, 'hooks'), settingsPath, mode);
  const invoke = (...args) => {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr + result.stdout);
    assert.deepEqual(fs.readFileSync(nativeMemory), originalMemory, 'installation must preserve existing native memory');
  };
  const bashHook = name => ({ type: 'command', command: `bash "${claude.replaceAll('\\', '/')}/hooks/${name}.sh"` });
  const readSettings = () => JSON.parse(fs.readFileSync(settingsPath, 'utf8').replace(/^\uFEFF/, ''));
  return { claude, settingsPath, statePath, invoke, run, configure, bashHook, readSettings, check: () => run('--check') };
}

test('Claude skips only the tool events already ignored by both Mnemo shells', t => {
  const { settingsPath, invoke, configure, bashHook, check, readSettings } = fixture(t, {});
  const personal = { type: 'command', command: 'node my-save-tool-use.js' };
  const legacy = bashHook('save-tool-use');
  const mixed = { matcher: '.*', hooks: [personal, legacy] };
  const skipped = ['Glob', 'Grep', 'Read', 'LS', 'TaskCreate', 'TaskUpdate', 'TaskGet',
    'TaskList', 'TaskOutput', 'TeamCreate', 'TeamDelete', 'SendMessage'];
  const kept = ['Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'NotebookRead', 'Bash',
    'Agent', 'Skill', 'Task', 'WebFetch', 'ReadMcpResource', 'mcp__repo__Read', 'ReadMore',
    'CustomGrep', 'read_file', 'str_replace_editor', 'FutureTool'];
  function verify() {
    const groups = readSettings().hooks.PostToolUse;
    assert.deepEqual(groups.filter(g => g.hooks.some(h => h.command === personal.command)),
      [{ matcher: '.*', hooks: [personal] }]);
    const managed = groups.filter(g => g.hooks.some(h => h.command.includes('/save-tool-use.')));
    assert.equal(managed.length, 1);
    assert.equal(managed[0].hooks.length, 1);
    const matcher = new RegExp(managed[0].matcher);
    for (const name of skipped) assert.equal(matcher.test(name), false, name);
    for (const name of kept) assert.equal(matcher.test(name), true, name);
    return managed[0];
  }

  for (const mode of ['--windows', '--bash']) {
    fs.writeFileSync(settingsPath, JSON.stringify({ hooks: { PostToolUse: [mixed, legacy] } }));
    const run = configure(mode);
    assert.equal(run.status, 0, run.stderr);
    const hook = verify();
    assert.ok(hook.hooks[0].command.endsWith(mode === '--windows' ? '.ps1"' : '.sh"'));
  }

  invoke();
  const current = verify();
  assert.equal(check().status, 0);
  for (const stale of [[{ ...current, matcher: '.*' }], [current, mixed]]) {
    const settings = readSettings();
    settings.hooks.PostToolUse = stale.length === 1 ? [...stale, { matcher: '.*', hooks: [personal] }] : stale;
    fs.writeFileSync(settingsPath, JSON.stringify(settings));
    const result = check();
    assert.equal(result.status, 1);
    assert.match(result.stdout, /DRIFT PostToolUse/);
    invoke();
    assert.deepEqual(verify(), current);
    assert.equal(check().status, 0);
  }
  invoke('--uninstall');
  assert.deepEqual(readSettings().hooks.PostToolUse, [{ matcher: '.*', hooks: [personal] }]);
});

for (const scope of ['Mnemo', 'Claude']) {
  test(`${scope} preserves personal commands in mixed groups through BOM settings, reinstall and uninstall`, t => {
    const { claude, settingsPath, run, configure, bashHook, readSettings } = fixture(t, {});
    const install = scope === 'Claude' ? configure : run;
    const command = value => ({ type: 'command', command: value });
    const personal = {
      PostToolUse: [{ matcher: 'Edit|Bash', hooks: [
        command('echo save-tool-use.sh'), command('bash "/private/projects/save-tool-use.sh"'),
        command('echo keep'),
      ] }],
      Stop: [{ matcher: '', hooks: [command('node my-save-response.js'), command('echo finished')] }],
    };
    const mixed = structuredClone(personal);
    if (scope === 'Claude') mixed.PostToolUse[0].hooks.unshift(bashHook('validate-api'));
    mixed.PostToolUse[0].hooks.unshift(bashHook('save-tool-use'));
    mixed.Stop[0].hooks.push(bashHook('save-response'));
    fs.writeFileSync(settingsPath, '\uFEFF' + JSON.stringify({ theme: 'dark', hooks: mixed }));
    assert.equal(install().status, 0);
    const installed = readSettings();
    assert.equal(installed.theme, 'dark');
    for (const [event, name] of [['PostToolUse', 'save-tool-use'], ['Stop', 'save-response']]) {
      const groups = installed.hooks[event];
      const script = `${claude.replaceAll('\\', '/')}/hooks/${name}.`;
      assert.equal(groups.flatMap(group => group.hooks).filter(h => h.command.includes(script)).length, 1);
      assert.deepEqual(groups.filter(group => group.hooks.length > 1), personal[event]);
    }
    assert.equal(install().status, 0);
    assert.deepEqual(readSettings(), installed);
    // 제거 직전 사용자가 같은 그룹에 명령을 추가한 경우에도 개인 항목을 남긴다.
    installed.hooks.Stop.find(group => group.hooks.length > 1).hooks.push(bashHook('save-response'));
    fs.writeFileSync(settingsPath, JSON.stringify(installed));
    assert.equal(install('--uninstall').status, 0);
    assert.deepEqual(readSettings().hooks, personal);
    assert.equal(readSettings().theme, 'dark');
  });

  test(`${scope} refuses to overwrite malformed settings on install and uninstall`, t => {
    const { settingsPath, run, configure } = fixture(t, {});
    const install = scope === 'Claude' ? configure : run;
    const invalid = '{"theme":"dark","hooks":';
    fs.writeFileSync(settingsPath, invalid);
    for (const args of [[], ['--uninstall']]) {
      assert.ok(install(...args).status > 0);
      assert.equal(fs.readFileSync(settingsPath, 'utf8'), invalid);
    }
  });
}

test('Mnemo --check rejects an echo of the expected command and repair keeps it as a personal hook', t => {
  const { settingsPath, invoke, check, readSettings } = fixture(t, {});
  invoke();
  const settings = readSettings();
  const group = settings.hooks.PostToolUse[0];
  group.hooks[0].command = 'echo ' + group.hooks[0].command;
  fs.writeFileSync(settingsPath, JSON.stringify(settings));
  assert.ok(check().status > 0);
  invoke();
  assert.equal(check().status, 0);
  invoke('--uninstall');
  assert.deepEqual(readSettings().hooks.PostToolUse, [group]);
});

test('Claude uninstall restores the Mnemo memory backup and respects later user changes', t => {
  for (const initiallyEnabled of [true, false]) {
    const { settingsPath, statePath, invoke, configure, readSettings } = fixture(t, { autoMemoryEnabled: initiallyEnabled });
    invoke();
    assert.equal(readSettings().autoMemoryEnabled, false);
    if (!initiallyEnabled) {
      fs.writeFileSync(settingsPath, JSON.stringify({ ...readSettings(), autoMemoryEnabled: true }));
    }
    assert.equal(configure('--uninstall').status, 0);
    assert.deepEqual(readSettings(), { autoMemoryEnabled: true });
    assert.equal(fs.existsSync(statePath), false);
  }
});

test('Mnemo --check detects a missing SessionStart recovery hook and reinstall restores it', t => {
  const personal = { matcher: '', hooks: [{ type: 'command', command: 'echo startup' }] };
  const { claude, invoke, check, readSettings } = fixture(t, { hooks: { SessionStart: [personal] } });
  invoke();
  assert.equal(check().status, 0);
  const settings = readSettings();
  settings.hooks.SessionStart = [personal];
  fs.writeFileSync(path.join(claude, 'settings.json'), JSON.stringify(settings));
  const missing = check();
  assert.equal(missing.status, 1, missing.stdout);
  assert.match(missing.stdout, /SessionStart.*reconcile-conversations/);
  invoke();
  assert.equal(check().status, 0);
  assert.deepEqual(readSettings().hooks.SessionStart[0], personal);
});

test('Mnemo --check fails on a stale or duplicated CLAUDE.md rules block so install.bat repairs it', t => {
  // install.bat·install.sh는 CLAUDE_CONFIG_DIR 쪽 CLAUDE.md를 이 검사가 실패할 때만 다시 쓴다.
  // 블록이 있는지만 보면 템플릿만 바뀐 릴리즈가 그 폴더에 닿지 않는다(gotcha 120).
  const { claude, invoke, check } = fixture(t, {});
  invoke();
  assert.equal(check().status, 0);
  const rules = path.join(claude, 'CLAUDE.md');
  const current = fs.readFileSync(rules, 'utf8');
  const block = current.slice(current.indexOf('<!-- MNEMO:START -->'));
  fs.writeFileSync(rules, `personal rule\n${current.replace(/(<!-- MNEMO:START -->\n)[\s\S]*?(\n<!-- MNEMO:END -->)/, '$1obsolete policy$2')}`);
  const stale = check();
  assert.notEqual(stale.status, 0);
  assert.match(stale.stdout, /DRIFT CLAUDE\.md/);
  invoke(); // install.bat의 복구 설치와 같은 호출
  assert.equal(check().status, 0);
  assert.match(fs.readFileSync(rules, 'utf8'), /^personal rule\n/);
  fs.appendFileSync(rules, `\n${block}`);
  assert.notEqual(check().status, 0, 'a second copy of the block must count as drift');
});

for (const initialPreference of [true, undefined]) {
  test(`Mnemo install restores ${initialPreference === undefined ? 'absent' : 'enabled'} native-memory preference after repeat install and uninstall`, t => {
    const unrelatedHook = { matcher: '', hooks: [{ type: 'command', command: 'echo unrelated-startup', timeout: 15 }] };
    const initial = { theme: 'dark', permissions: { allow: ['Read'] }, hooks: { SessionStart: [unrelatedHook] } };
    if (initialPreference !== undefined) initial.autoMemoryEnabled = initialPreference;
    const { claude, statePath, invoke, readSettings } = fixture(t, initial);
    invoke();
    const installed = readSettings();
    assert.equal(installed.autoMemoryEnabled, false);
    assert.equal(installed.theme, initial.theme);
    assert.deepEqual(installed.permissions, initial.permissions);
    assert.deepEqual(installed.hooks.SessionStart[0], unrelatedHook);
    const startup = installed.hooks.SessionStart.filter(entry => entry.hooks?.some(hook => hook.command.includes('reconcile-conversations')));
    assert.equal(startup.length, 1);
    assert.ok(startup[0].hooks[0].command.includes(`reconcile-conversations.${extension}`));
    assert.ok(startup[0].hooks[0].command.includes(claude.replaceAll('\\', '/')));
    for (const [source, destination] of [
      ['hooks/mnemo-project-root.js', 'hooks/mnemo-project-root.js'],
      [`hooks/reconcile-conversations.${extension}`, `hooks/reconcile-conversations.${extension}`],
      ['skills/mnemo/scripts/reconcile_conversations.py', 'scripts/reconcile_conversations.py'],
      ['skills/mnemo/scripts/mnemo_project_root.py', 'scripts/mnemo_project_root.py'],
      ['skills/mnemo/scripts/mnemo_index.py', 'scripts/mnemo_index.py'],
      ['skills/mnemo/scripts/mnemo_markdown.py', 'scripts/mnemo_markdown.py'],
    ]) {
      assert.deepEqual(fs.readFileSync(path.join(claude, destination)), fs.readFileSync(path.join(repo, source)), `installed ${destination} must match canonical source`);
    }
    const originalBackup = fs.readFileSync(statePath);
    const backup = JSON.parse(originalBackup.toString('utf8'));
    assert.equal(backup.present, initialPreference !== undefined);
    if (initialPreference !== undefined) assert.equal(backup.value, initialPreference);
    invoke();
    assert.deepEqual(fs.readFileSync(statePath), originalBackup, 'repeat install must not replace original preference with managed false');
    assert.deepEqual(readSettings(), installed, 'repeat install must not duplicate hooks or change unrelated settings');
    invoke('--uninstall');
    assert.deepEqual(readSettings(), initial, 'uninstall must restore preference and preserve unrelated settings and hooks');
    assert.ok(!fs.existsSync(statePath));
    assert.ok(!fs.existsSync(path.join(claude, 'hooks/mnemo-project-root.js')));
    assert.ok(!fs.existsSync(path.join(claude, 'scripts/mnemo_markdown.py')));
    assert.ok(!fs.existsSync(path.join(claude, 'scripts/mnemo_index.py')));
    assert.ok(!fs.existsSync(path.join(claude, `hooks/reconcile-conversations.${extension}`)));
  });
}

const installedMode = process.env.MNEMO_TEST_INSTALLED === '1';
test('Claude skill refresh retains bundled root helpers and handoff tools after pruning', t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'mnemo-bundle-sync-'));
  t.after(() => {
    assert.equal(path.dirname(home), path.resolve(os.tmpdir()));
    assert.ok(path.basename(home).startsWith('mnemo-bundle-sync-'));
    fs.rmSync(home, { recursive: true, force: true });
  });
  const sync = path.join(repo, 'scripts/sync-claude-skills.js');
  for (let attempt = 0; attempt < 2; attempt++) {
    const result = spawnSync(process.execPath, [sync, home], { encoding: 'utf8', timeout: 30000, windowsHide: true });
    assert.equal(result.status, 0, result.stderr);
    for (const name of ['mnemo', 'grok-mnemo']) {
      for (const relative of ['hooks/mnemo-project-root.js', 'scripts/mnemo_project_root.py', 'scripts/create_handoff.py',
        'scripts/component_review.py', 'references/project-storage.md']) {
        assert.ok(fs.existsSync(path.join(home, 'skills', name, relative)), `missing ${name}/${relative} after refresh`);
      }
    }
  }
});

test(`all ${installedMode ? 'installed' : 'packaged'} Mnemo adapters can create handoffs without the source checkout`, t => {
  const base = fs.mkdtempSync(path.join(path.dirname(repo), '.mnemo-package-test-'));
  t.after(() => {
    assert.equal(path.dirname(base), path.dirname(repo));
    assert.ok(path.basename(base).startsWith('.mnemo-package-test-'));
    fs.rmSync(base, { recursive: true, force: true });
  });
  const project = path.join(base, 'project');
  const child = path.join(project, 'src'); fs.mkdirSync(child, { recursive: true });
  assert.equal(spawnSync('git', ['init', '--quiet', project], { windowsHide: true }).status, 0);
  const installedRoots = {
    mnemo: path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'skills/mnemo'),
    'codex-mnemo': path.join(process.env.CODEX_HOME || path.join(os.homedir(), '.codex'), 'skills/codex-mnemo'),
    'antigravity-mnemo': path.join(process.env.ANTIGRAVITY_HOME || path.join(os.homedir(), '.gemini'), 'antigravity-cli/skills/antigravity-mnemo'),
    'grok-mnemo': path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'skills/grok-mnemo'),
  };
  for (const name of ['mnemo', 'codex-mnemo', 'antigravity-mnemo', 'grok-mnemo']) {
    const source = path.join(repo, 'skills', name);
    const installed = installedMode ? installedRoots[name] : path.join(base, 'packages', name);
    if (!installedMode) {
      fs.cpSync(source, installed, { recursive: true, filter: p => !p.includes('node_modules') && !p.includes('__pycache__') });
      copyMnemoSupportFiles(source, installed);
    }
    assert.deepEqual(fs.readFileSync(path.join(installed, 'hooks/mnemo-project-root.js')), fs.readFileSync(path.join(repo, 'hooks/mnemo-project-root.js')));
    assert.deepEqual(fs.readFileSync(path.join(installed, 'scripts/component_review.py')),
      fs.readFileSync(path.join(repo, 'skills/atlas/scripts/component_review.py')),
      `${name}: component_review.py must match the shared Atlas source`);
    for (const tool of ['mnemo_doctor.py', 'check_memory_anchors.py', 'harvest_lineage.py', 'build_anchor_index.py', 'reclassify_observations.py', 'split_memory_file.py']) {
      const script = path.join(installed, 'scripts', tool);
      assert.ok(fs.readFileSync(script).equals(fs.readFileSync(path.join(repo, 'skills/mnemo/scripts', tool))), `${name}: ${tool} must match the shared source`);
      const help = spawnSync('python', [script, '--help'], { cwd: child, encoding: 'utf8', timeout: 30000, windowsHide: true });
      assert.equal(help.status, 0, `${name}/${tool}: ${help.stderr}`);
    }
    const doctor = spawnSync('python', [path.join(installed, 'scripts/mnemo_doctor.py'), '--project-root', project], { cwd: child, encoding: 'utf8', timeout: 30000, windowsHide: true });
    assert.ok([0, 1].includes(doctor.status), `${name}/mnemo_doctor.py: ${doctor.stderr}`);
    assert.doesNotMatch(doctor.stderr, /Traceback|can't open file|ModuleNotFoundError/);
    fs.mkdirSync(path.join(project, 'memory'), { recursive: true });
    fs.writeFileSync(path.join(project, 'memory/architecture.md'), '# Architecture - 설계 결정\n\n> MEMORY.md 키워드 인덱스에서 이 파일로 연결됩니다.\n\n---\n');
    const result = spawnSync('python', [path.join(installed, 'scripts/create_handoff.py'), name], { cwd: child, encoding: 'utf8', timeout: 30000, windowsHide: true });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Mnemo Doctor/, `${name}: missing architecture must invoke real Doctor`);
    assert.ok(fs.existsSync(path.join(installed, 'references/handoff-memory.md')));
    // handoff-memory.md와 생성기의 "지도 없음" 줄이 가리키는 문서 — 빠지면 어댑터에서 죽은 참조가 된다.
    assert.ok(fs.existsSync(path.join(installed, 'references/component-map.md')), `${name}: references/component-map.md`);
    assert.ok(fs.readdirSync(path.join(project, 'docs/handoffs')).some(file => file.endsWith(`-${name}.md`)));
    fs.mkdirSync(path.join(project, 'memory/architecture'), { recursive: true });
    fs.writeFileSync(path.join(project, 'memory/architecture/index.md'), '# Architecture\n[Decision](001-storage.md)\n');
    fs.writeFileSync(path.join(project, 'memory/architecture/001-storage.md'), '# Storage\nPersist events before publication.\n`files:` src/events.py\n');
    const second = spawnSync('python', [path.join(installed, 'scripts/create_handoff.py'), `${name}-existing`], { cwd: child, encoding: 'utf8', timeout: 30000, windowsHide: true });
    assert.equal(second.status, 0, second.stderr);
    assert.doesNotMatch(second.stdout, /Mnemo Doctor/, `${name}: existing architecture must skip Doctor`);
    // 앵커 색인 갱신은 네 CLI 공용이다 — 어댑터에 build_anchor_index.py가 빠지면 SKIPPED로 조용히 넘어간다.
    const existing = fs.readdirSync(path.join(project, 'docs/handoffs')).find(file => file.endsWith(`-${name}-existing.md`));
    assert.match(fs.readFileSync(path.join(project, 'docs/handoffs', existing), 'utf8'), /Anchor index: RAN/, `${name}: handoff must rebuild the anchor index`);
    // Leave an empty scaffold for the next adapter's absence scenario.
    fs.writeFileSync(path.join(project, 'memory/architecture/001-storage.md'), '# Storage\n');
    assert.ok(!fs.existsSync(path.join(child, 'docs')));
  }
});
