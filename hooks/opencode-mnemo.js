// OpenCode v1 scans each JS export as a plugin. Keep the journal and SDK
// helpers outside plugins/ so they aren't loaded as additional plugins.
import { createRequire } from "node:module";
import { basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const installed = basename(dirname(fileURLToPath(import.meta.url))) === "plugins";
const { isComplete, saveTurn } = require(installed ? "../olympus/opencode-turn.cjs" : "./opencode-turn.cjs");

export default async function OpenCodeMnemo({ client, directory }) {
  const pending = new Map();
  return {
    async event({ event }) {
      if (event?.type !== "message.updated") return;
      const info = event.properties?.info;
      if (!isComplete(info)) return;
      const key = `${info.sessionID}:${info.id}`;
      if (!pending.has(key)) {
        const task = saveTurn(client.session, directory, info)
          .catch(() => console.error("[opencode-mnemo] Failed to read or save a completed turn"))
          .finally(() => pending.delete(key));
        pending.set(key, task);
      }
      await pending.get(key);
    },
    // Recent OpenCode versions dispatch events without awaiting the listener.
    async dispose() {
      await Promise.all(pending.values());
    },
  };
}
