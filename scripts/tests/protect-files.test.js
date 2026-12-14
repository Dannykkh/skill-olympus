const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const windows = process.platform === "win32";
const bash = process.env.BASH_PATH || (windows ? "C:/Program Files/Git/bin/bash.exe" : "/bin/bash");
const ps = windows ? "powershell.exe" : "pwsh";
const options = { encoding: "utf8", windowsHide: true, timeout: 15000 };

for (const [shell, file, args, probe] of [
  [ps, "protect-files.ps1", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"], ["-NoProfile", "-Command", "exit 0"]],
  [bash, "protect-files.sh", [], ["-c", "command -v jq >/dev/null"]],
]) {
  const available = spawnSync(shell, probe, options).status === 0;
  const script = path.resolve(__dirname, "../../hooks", file);
  const skip = available ? false : (shell === bash ? "requires Bash and jq" : "requires PowerShell");

  function invoke(payload) {
    const result = spawnSync(shell, [...args, script], { ...options, input: JSON.stringify(payload) });
    assert.ifError(result.error);
    return result;
  }

  test(file + " blocks protected edits with exit 2 and a reason on stderr", { skip }, () => {
    for (const payload of [
      { tool_name: "Write", tool_input: { file_path: "example directory/.env" } },
      { tool_name: "Edit", tool_input: { file_path: "src/.git/config" } },
      { toolName: "search_replace", toolInput: { file_path: "credentials.json" } },
      { toolName: "StrReplace", toolInput: { path: "src\\node_modules\\dep.js" } },
    ]) {
      const result = invoke(payload);
      assert.equal(result.status, 2, JSON.stringify(payload));
      assert.match(result.stderr, /BLOCKED/);
      assert.equal(result.stdout, "");
    }
  });

  test(file + " checks only the target and keeps warnings non-blocking", { skip }, () => {
    const normal = invoke({ tool_input: { file_path: ".github/test.js", content: ".env" } });
    assert.equal(normal.status, 0);
    assert.equal(normal.stderr + normal.stdout, "");
    const warning = invoke({ tool_input: { file_path: "password-validator.js" } });
    assert.equal(warning.status, 0);
    assert.match(warning.stderr + warning.stdout, /WARNING/);
  });
}
