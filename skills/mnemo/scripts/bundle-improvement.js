"use strict";

// Mnemo owns these procedures; no shared skill library is required.
const fs = require("node:fs");
const path = require("node:path");

function improvementFiles(sourceDir) {
  const recordingOnly = path.basename(sourceDir) === "devin-mnemo";
  const marker = recordingOnly ? "references/record-storage.md" : "references/self-improvement.md";
  const common = fs.existsSync(path.join(sourceDir, marker))
    ? sourceDir : path.join(sourceDir, "../mnemo");
  const recordingFiles = [
    [path.join(common, "references/record-storage.md"), "references/record-storage.md"],
    ...["hooks/mnemo-project-root.js", "hooks/mnemo-record-store.js"].map(relative => {
      const local = path.join(common, relative);
      return [fs.existsSync(local) ? local : path.join(common, "../..", relative), relative];
    }),
  ];
  // Devin records turns locally and uses Claude Mnemo for recall and maintenance.
  if (recordingOnly) return checkedFiles(recordingFiles);
  // The checkout owns this module in Atlas. A standalone Mnemo reinstall uses its bundled copy.
  const componentReview = "scripts/component_review.py";
  const localReview = path.join(common, componentReview);
  const files = [
    [path.join(common, "references/self-improvement.md"), "references/self-improvement.md"],
    [path.join(common, "references/project-storage.md"), "references/project-storage.md"],
    ...recordingFiles,
    [path.join(common, "references/handoff-memory.md"), "references/handoff-memory.md"],
    [path.join(common, "references/project-skill-improvement.md"), "references/project-skill-improvement.md"],
    [path.join(common, "references/session-learning.md"), "references/session-learning.md"],
    [path.join(common, "references/project-skill-evaluation.md"), "references/project-skill-evaluation.md"],
    [path.join(common, "references/recall.md"), "references/recall.md"],
    // 전역 규칙 템플릿이 회상·기억·핸드오프 절차 본문을 이 문서로 넘긴다 — 세 CLI 모두에 있어야 한다.
    [path.join(common, "references/memory-rules.md"), "references/memory-rules.md"],
    [path.join(common, "scripts/recall.py"), "scripts/recall.py"],
    [path.join(common, "scripts/mnemo_index.py"), "scripts/mnemo_index.py"],
    [path.join(common, "scripts/mnemo_markdown.py"), "scripts/mnemo_markdown.py"],
    [path.join(common, "scripts/mnemo_project_root.py"), "scripts/mnemo_project_root.py"],
    [fs.existsSync(localReview) ? localReview : path.join(common, "../atlas", componentReview), componentReview],
    ...["create_handoff.py", "list_handoffs.py", "check_staleness.py", "validate_handoff.py",
      "mnemo_doctor.py", "check_memory_anchors.py", "harvest_lineage.py", "build_anchor_index.py",
      "reclassify_observations.py", "split_memory_file.py"]
      .map(name => [path.join(common, "scripts", name), `scripts/${name}`]),
    [path.join(common, "references/handoff-template.md"), "references/handoff-template.md"],
    // 핸드오프의 "지도 없음" 알림 줄과 handoff-memory.md가 이 문서를 가리킨다 — 어댑터에도 같이 가야 한다.
    [path.join(common, "references/component-map.md"), "references/component-map.md"],
    [path.join(common, "docs/memory-hygiene.md"), "docs/memory-hygiene.md"],
    [__filename, "scripts/bundle-improvement.js"],
    [path.join(sourceDir, "SKILL.md"), "SKILL.md"],
  ];
  // The module's own reinstall command must use the current adapter too.
  // Updating only shared references leaves an old install.js able to restore
  // obsolete hooks after a successful installation.
  const add = (source, relative) => {
    if (!files.some(([, target]) => target === relative)) files.push([source, relative]);
  };
  const installer = path.join(sourceDir, 'install.js');
  if (fs.existsSync(installer)) add(installer, 'install.js');
  function ownFiles(relative) {
    const dir = path.join(sourceDir, relative);
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (['tests','__pycache__'].includes(entry.name)) continue;
      const child = `${relative}/${entry.name}`;
      if (entry.isDirectory()) ownFiles(child);
      else if (entry.isFile() && !/\.(?:pyc|zip)$/.test(entry.name)) add(path.join(sourceDir, child), child);
    }
  }
  for (const relative of ['hooks','scripts','templates']) ownFiles(relative);
  if (['grok-mnemo','antigravity-mnemo'].includes(path.basename(sourceDir))) {
    const local = path.join(sourceDir, 'hooks/mnemo-recover.js');
    add(fs.existsSync(local) ? local : path.join(sourceDir, '../../hooks/mnemo-recover.js'), 'hooks/mnemo-recover.js');
  }
  if (path.basename(sourceDir) === 'mnemo') {
    for (const name of ['save-conversation.ps1','save-conversation.sh','save-response.ps1','save-response.sh',
      'save-tool-use.ps1','save-tool-use.sh','reconcile-conversations.ps1','reconcile-conversations.sh','claude-event-store.js']) {
      const local = path.join(sourceDir,'hooks',name);
      add(fs.existsSync(local) ? local : path.join(sourceDir,'../../hooks',name), `hooks/${name}`);
    }
  }
  return checkedFiles(files);
}

function checkedFiles(files) {
  // Fail before creating a partial package when a required module is missing.
  for (const [file] of files) {
    if (!fs.statSync(file).isFile()) throw new Error(`Missing Mnemo dependency: ${file}`);
  }
  return files;
}

function bundleImprovement(sourceDir, destDir) {
  const files = improvementFiles(sourceDir);
  for (const [source, relative] of files) {
    const dest = path.join(destDir, relative);
    if (path.resolve(source) === path.resolve(dest)) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(source, dest);
  }
}

// 소스에서 실행한 점검은 설치된 인계 도구까지 비교한다. 설치본 자체는 누락을 검사한다.
function staleModules(sourceDir, destDir) {
  const stale = [];
  for (const [source, relative] of improvementFiles(sourceDir)) {
    const dest = path.join(destDir, relative);
    if (!fs.existsSync(dest) || !fs.statSync(dest).isFile() ||
        (path.resolve(source) !== path.resolve(dest) && !fs.readFileSync(dest).equals(fs.readFileSync(source)))) {
      stale.push(relative);
    }
  }
  return stale;
}

module.exports = { bundleImprovement, improvementFiles, staleModules };
