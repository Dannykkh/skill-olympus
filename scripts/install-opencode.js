#!/usr/bin/env node
"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { read, digest, atomicWrite, opencodeConfigDir: configDir, opencodeFiles } = require("./install-state");
const { DEFAULT_COMMON_RUNTIME_SKILLS, RUNTIME_SKILL_ADDITIONS } = require("./skill-install-policy");

const template = path.resolve(__dirname, "../skills/mnemo/templates/opencode-rules.md");
const start = "<!-- OPENCODE-MNEMO:START -->";
const end = "<!-- OPENCODE-MNEMO:END -->";

// Explicit aliases support early 1.x clients that discover skills but don't
// expose them as commands. A user's own command always wins.
function commands() {
  const names = [...DEFAULT_COMMON_RUNTIME_SKILLS, ...RUNTIME_SKILL_ADDITIONS.opencode];
  const routes = {
    ...Object.fromEntries(names.map(name => [name, name])),
    chronos: "auto-continue-loop", aphrodite: "design-plan", poseidon: "agent-team",
    qpassenger: "minos", closer: "clio", daedalus: "workpm", hermes: "biz-strategy", athena: "ceo",
  };
  return [
    "export default async function OlympusCommands() {",
    "  return { async config(config) {",
    "    config.command ??= {};",
    "    const routes = " + JSON.stringify(routes) + ";",
    "    for (const [name, skill] of Object.entries(routes)) {",
    "      if (Object.hasOwn(config.command, name)) continue;",
    "      config.command[name] = {",
    '        description: "Olympus /" + skill,',
    '        template: "Load the " + skill + " skill using the skill tool. Follow it for the request below. If unavailable, report the limitation.\\n$ARGUMENTS",',
    "      };",
    "    }",
    "  } };",
    "}", "",
  ].join("\n");
}

function source(file) {
  if (file === "olympus/package.json") return Buffer.from('{"type":"commonjs"}\n');
  if (file === "plugins/olympus-commands.js") return Buffer.from(commands());
  return fs.readFileSync(path.join(__dirname, "../hooks", path.basename(file)));
}

function rules(before, remove) {
  const text = before?.toString("utf8") || "";
  const newline = text.includes("\r\n") ? "\r\n" : "\n";
  const block = [start, fs.readFileSync(template, "utf8").trim().replace(/\r?\n/g, newline), end].join(newline);
  const left = text.indexOf(start);
  const right = text.indexOf(end);
  if (left === -1 && right === -1) {
    if (remove) return before;
    return Buffer.from(text + (text ? newline : "") + block + newline);
  }
  if (left < 0 || right < left || left !== text.lastIndexOf(start) || right !== text.lastIndexOf(end)) {
    throw new Error("Malformed or duplicate OPENCODE-MNEMO markers in AGENTS.md");
  }
  const head = text.slice(0, left);
  const tail = text.slice(right + end.length);
  if (!remove) return Buffer.from(head + block + tail);
  const suffix = tail.replace(/^\r?\n/, "");
  const rest = (suffix ? head : head.replace(/\r?\n$/, "")) + suffix;
  return rest ? Buffer.from(rest) : null;
}

function install(mode = "") {
  if (!["", "--check", "--uninstall"].includes(mode)) throw new Error("Expected --check or --uninstall");
  const dir = configDir();
  const remove = mode === "--uninstall";
  for (const subdir of ["plugins", "olympus"]) {
    const file = path.join(dir, subdir);
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (stat && !stat.isDirectory()) throw new Error("Unsafe OpenCode directory: " + file);
  }
  const index = path.join(dir, "olympus/manifest.json");
  const current = read(index);
  const manifest = current ? JSON.parse(current) : { owner: "olympus-opencode", files: {} };
  if (manifest.owner !== "olympus-opencode" || !manifest.files || typeof manifest.files !== "object" ||
      Object.keys(manifest.files).some(key => !opencodeFiles.includes(key))) throw new Error("Unknown manifest: " + index);

  // Preflight the whole set. Never adopt an existing same-name plugin.
  const next = { owner: "olympus-opencode", files: {} };
  const changes = [];
  for (const file of opencodeFiles) {
    const target = path.join(dir, file);
    const before = read(target);
    if (before && digest(before) !== manifest.files[file]) throw new Error("Preserved unmanaged or edited file: " + target);
    const data = remove ? null : source(file);
    if (data) next.files[file] = digest(data);
    if (digest(before) !== digest(data)) changes.push([target, data]);
  }
  const agents = path.join(dir, "AGENTS.md");
  const previous = read(agents);
  const updated = rules(previous, remove);
  if (digest(previous) !== digest(updated)) changes.push([agents, updated]);
  const after = remove ? null : Buffer.from(JSON.stringify(next, null, 2) + "\n");
  if (digest(current) !== digest(after)) changes.push([index, after]);
  if (mode === "--check" && changes.length) throw new Error("Missing or stale: " + changes[0][0]);
  for (const [target, data] of changes) {
    if (data === null) fs.unlinkSync(target);
    else atomicWrite(target, data);
  }
  console.log("OpenCode " + (remove ? "removed managed plugins and rules" : mode ? "files verified" : "installed Mnemo and commands") + " in " + dir);
}

if (require.main === module) {
  try {
    if (process.argv.length > 3) throw new Error("Unexpected OpenCode installer arguments");
    install(process.argv[2]);
  } catch (error) {
    console.error("[opencode] " + error.message);
    process.exitCode = 1;
  }
}
module.exports = { configDir, install };
