"use strict";

const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

// 동기화 스크립트의 hashPath와 같은 방식(파일·폴더 경로와 내용)으로 해시를 만든다.
function olympusHash(target) {
  const hash = crypto.createHash("sha256");
  const visit = (current, relative) => {
    const normalized = relative.replace(/\\/g, "/");
    if (fs.statSync(current).isDirectory()) {
      hash.update(`dir\0${normalized}\0`);
      for (const entry of fs.readdirSync(current).sort()) {
        visit(path.join(current, entry), path.join(relative, entry));
      }
      return;
    }
    hash.update(`file\0${normalized}\0`);
    hash.update(fs.readFileSync(current));
    hash.update("\0");
  };
  visit(target, path.basename(target));
  return hash.digest("hex");
}

module.exports = { olympusHash };
