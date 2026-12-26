"use strict";

const { resolveRoot } = require("./mnemo-project-root.js");
const { record, observeTurn, storeRecords } = require("./mnemo-record-store.js");

function isComplete(info) {
  return info?.role === "assistant" && !info.error && !info.summary &&
    info.finish === "stop" && Number.isFinite(info.time?.completed) &&
    [info.sessionID, info.id, info.parentID].every(id => typeof id === "string" && /^[\w-]+$/.test(id));
}

function textOf(message, sessionID, messageID, role) {
  const info = message?.info;
  if (info?.role !== role || info.id !== messageID || info.sessionID !== sessionID || !Array.isArray(message.parts)) return "";
  return message.parts.filter(part => part.type === "text" && !part.synthetic && !part.ignored &&
    part.sessionID === sessionID && part.messageID === messageID && typeof part.text === "string")
    .map(part => part.text).join("\n").trim();
}

const disabled = () => /^(1|true|yes)$/i.test(process.env.MNEMO_DISABLE || "");

// 실시간 저장과 지난 대화 복구가 함께 쓴다. 판별이나 표식을 따로 두면 같은 턴이 두 번 저장된다.
async function readTurn(session, directory, completed, options = {}) {
  if (disabled() || !isComplete(completed)) return;
  const { sessionID: id, parentID, id: messageID } = completed;
  const query = { directory };
  const { data: metadata } = await session.get({ path: { id }, query });
  if (metadata?.id !== id || metadata.parentID) return;
  const root = options.root || resolveRoot(directory);
  if (!root || (metadata.directory !== directory && resolveRoot(metadata.directory) !== root)) return;

  // Match the two IDs from the completion event. Another prompt can arrive
  // before this lookup finishes, so the last message in the session is unsafe.
  const [{ data: user }, { data: assistant }] = await Promise.all([parentID, messageID].map(
    messageID => session.message({ path: { id, messageID }, query }),
  ));
  if (!isComplete(assistant?.info) || assistant.info.parentID !== parentID) return;
  const prompt = textOf(user, id, parentID, "user");
  const answer = textOf(assistant, id, messageID, "assistant");
  if (!prompt || !answer) return;
  const entry = record(root, "opencode", `${id}:${parentID}:${messageID}`, [
    { role: "User", text: prompt },
    { role: "Assistant", text: answer },
  ], options);
  return { root, entry, assistant };
}

async function saveTurn(session, directory, completed) {
  const turn = await readTurn(session, directory, completed);
  if (!turn) return;
  const { root, entry, assistant } = turn;
  const { sessionID: id, id: messageID } = completed;
  const files = assistant.parts.flatMap(part => part.type === "patch" && part.sessionID === id &&
    part.messageID === messageID && Array.isArray(part.files) ? part.files : []);
  observeTurn(root, entry, { session: id, turnId: messageID, files });
  const result = await storeRecords(root, [entry]);
  if (result.error) console.error("[opencode-mnemo] Journal write incomplete, check the project pending queue");
}

module.exports = { disabled, isComplete, readTurn, saveTurn };
