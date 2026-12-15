#!/usr/bin/env node
"use strict";

// Emit one process-scoped OpenCode 1.x overlay. Never edit the user's providers,
// change the running Ollama server, or pull a model on their behalf.
function localConfig(model, metadata, light = false) {
  const caps = metadata.capabilities || [];
  if (metadata.remote_host || metadata.remote_model || !caps.includes("completion")) {
    throw new Error("Select an installed local completion model.");
  }
  const advertised = Object.entries(metadata.model_info || {}).find(([key]) => key.endsWith(".context_length"))?.[1];
  const capacity = metadata.serving_context_length || advertised;
  if (!Number.isSafeInteger(capacity) || capacity <= 0) throw new Error("Ollama did not report a context length.");
  // An artificially small window can trigger another compaction immediately
  // after the previous summary, even for one-line prompts on OpenCode 1.x.
  const context = Math.min(capacity, advertised || capacity, 32768);
  const tools = caps.includes("tools");
  const selected = "ollama/" + model;
  return {
    enabled_providers: ["ollama"], model: selected, small_model: selected, share: "disabled",
    provider: { ollama: {
      name: "Ollama", npm: "@ai-sdk/openai-compatible", options: { baseURL: "http://127.0.0.1:11434/v1" },
      models: { [model]: { name: model, tool_call: tools,
        limit: { context, output: Math.min(light ? 2048 : 4096, Math.floor(context / 4)) } } },
    } },
    ...(light ? { compaction: { auto: false } } : {}),
    ...(light || !tools ? { permission: { task: "deny", ...(tools ? {} : { skill: "deny" }) } } : {}),
  };
}

async function main([model, ...args]) {
  if (!model || !/^[A-Za-z0-9][-A-Za-z0-9_./:]*$/.test(model) ||
      args.some(arg => !["--light", "--olympus-only"].includes(arg))) {
    throw new Error("Usage: node scripts/opencode-ollama.js <installed-model> [--light] [--olympus-only]");
  }
  const response = await fetch("http://127.0.0.1:11434/api/show", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model }), signal: AbortSignal.timeout(5000), redirect: "error",
  });
  if (!response.ok) throw new Error("Local Ollama model lookup failed (HTTP " + response.status + ").");
  const config = localConfig(model, await response.json(), args.includes("--light"));
  if (args.includes("--olympus-only")) {
    const { opencodeConfigDir } = require("./install-state");
    const { pathToFileURL } = require("node:url");
    const path = require("node:path");
    const home = opencodeConfigDir();
    config.plugin = ["opencode-mnemo.js", "olympus-commands.js"].map(name =>
      pathToFileURL(path.join(home, "plugins", name)).href);
    config.instructions = [path.join(home, "AGENTS.md")];
  }
  if (!config.provider.ollama.models[model].tool_call) {
    console.error("This model does not advertise tool support. Use text prompts. Skill and task calls are disabled.");
  }
  console.log(JSON.stringify(config));
}

if (require.main === module) main(process.argv.slice(2)).catch(error => {
  console.error("[opencode-ollama] " + error.message);
  process.exitCode = 1;
});
module.exports = { localConfig };
