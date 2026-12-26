"""Claude 응답의 UUID와 구형 대화 기록을 격리된 설정 폴더에서 대조한다."""

from datetime import datetime, timezone
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import reconcile_conversations as reconciler
from mnemo_index import IndexErrorDuringRecovery


class ClaudeRecoveryTests(unittest.TestCase):
    def test_late_stop_after_recovery_matches_full_answer_across_midnight(self) -> None:
        self.answer("restored", "same answer", 59)
        self.assertEqual(1, self.recover().newly_written)
        original = self.chat.read_bytes()
        original_index = self.index.read_bytes()
        next_day = self.history / "2026-07-07-claude.md"
        script = """
const { record, storeRecords } = require('./hooks/mnemo-record-store.js');
const [root, text, uuid] = process.argv.slice(1);
const entry = record(root, 'claude', 'live-' + uuid, [{ role: 'Assistant', text }],
                     { date: '2026-07-07', uuid });
storeRecords(root, [entry]).then(result => console.log(result.statuses[0]));
"""
        def deliver(text: str, uuid: str = "restored") -> str:
            return subprocess.check_output(
                ["node", "-e", script, str(self.project), text, uuid],
                cwd=Path(__file__).resolve().parents[4], encoding="utf-8", timeout=30,
            ).strip()

        self.assertEqual("duplicate", deliver("same answer"))
        self.assertFalse(next_day.exists())
        self.assertEqual(original_index, self.index.read_bytes())
        self.assertEqual("saved", deliver("different answer"))
        self.assertEqual("saved", deliver("same answer", "distinct"))
        self.assertEqual(original, self.chat.read_bytes())
        self.assertIn("different answer", next_day.read_text(encoding="utf-8"))
        self.assertIn("same answer", next_day.read_text(encoding="utf-8"))

    def test_stop_between_fingerprinting_and_commit_does_not_duplicate_the_answer(self) -> None:
        self.answer("live", "same answer", 2)
        body = b"## [23:59:02] Assistant\n\nsame answer\n"
        fingerprint = reconciler.assistant_fingerprints

        def live_stop(content):
            previous = fingerprint(content)
            self.chat.write_bytes(body)
            self.index.write_text(json.dumps({"claude": {"2026-07-06": ["live"]}}), encoding="utf-8")
            return previous

        with patch.object(reconciler, "assistant_fingerprints", side_effect=live_stop):
            with self.assertRaisesRegex(IndexErrorDuringRecovery, "changed during recovery"):
                self.recover()
        self.assertEqual(body, self.chat.read_bytes())
        self.assertEqual(1, self.recover().already_indexed)
        self.assertEqual(body, self.chat.read_bytes())

    def setUp(self) -> None:
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name).resolve()
        self.project = root / "project"
        (self.project / ".git").mkdir(parents=True)
        self.history = self.project / "conversations"
        self.history.mkdir()
        self.chat = self.history / "2026-07-06-claude.md"
        self.index = self.history / reconciler.INDEX_FILENAME
        config = root / "config"
        self.transcripts = config / "projects" / reconciler.encode_project_path(self.project)
        self.transcripts.mkdir(parents=True)
        configs = patch.object(reconciler, "claude_config_dirs", return_value=[config])
        configs.start()
        self.addCleanup(configs.stop)

    def answer(self, uuid: str, text: str, second: int) -> None:
        stamp = datetime(2026, 7, 6, 23, 59, second).astimezone(timezone.utc).isoformat()
        answer = {"type": "assistant", "uuid": uuid, "timestamp": stamp, "sessionId": "session-" + uuid,
                  "message": {"id": "message-" + uuid, "content": [{"type": "text", "text": text}]}}
        stop = {"type": "system", "subtype": "stop_hook_summary"}
        (self.transcripts / f"{uuid}.jsonl").write_text(json.dumps(answer) + "\n" + json.dumps(stop), encoding="utf-8")

    def recover(self, *, preview: bool = False) -> reconciler.ReconcileStats:
        stats = reconciler.reconcile(self.project, date_filter=None, dry_run=preview)
        self.assertFalse(stats.user_error)
        return stats

    def test_transcript_folder_name_matches_what_claude_code_writes(self) -> None:
        # 기대값은 함수로 만들지 않고 글자 그대로 적는다. 같은 함수로 폴더를 만들면 규칙이 틀려도 통과한다.
        for path, expected in (
            ("D:\\git\\foo", "D--git-foo"),
            ("/home/me/foo", "-home-me-foo"),
            ("D:\\git\\my_app", "D--git-my-app"),
            ("D:\\git\\My App", "D--git-My-App"),
            ("D:\\git\\site.com", "D--git-site-com"),
            ("D:\\git\\가계부2", "D--git----2"),
            ("D:\\git\\_old", "D--git--old"),
            ("D:\\_git\\.x", "D---git--x"),
        ):
            with self.subTest(path=path):
                self.assertEqual(expected, reconciler.encode_project_path(path))

    def test_project_with_underscore_space_and_dot_is_recovered(self) -> None:
        self.project = self.project.parent / "my_app v1.2"
        (self.project / ".git").mkdir(parents=True)
        parent = self.transcripts.name[: -len("project")]
        self.transcripts = self.transcripts.parent / (parent + "my-app-v1-2")
        self.transcripts.mkdir()
        self.answer("a", "restored answer", 1)
        self.assertEqual(1, self.recover().newly_written)
        chat = self.project / "conversations" / "2026-07-06-claude.md"
        self.assertIn("restored answer", chat.read_text(encoding="utf-8"))

    def test_two_sessions_with_the_same_answer_are_both_restored_once(self) -> None:
        self.answer("a", "done", 1)
        self.answer("b", "done", 2)
        self.assertEqual(2, self.recover(preview=True).newly_written)
        self.assertFalse(self.chat.exists())
        self.assertEqual(2, self.recover().newly_written)
        self.assertEqual(2, self.chat.read_text(encoding="utf-8").count("\ndone\n"))
        before = self.chat.read_bytes()
        self.assertEqual(2, self.recover().already_indexed)
        self.assertEqual(before, self.chat.read_bytes())

    def test_one_legacy_answer_covers_only_one_uuid_and_user_echo_is_not_an_answer(self) -> None:
        self.chat.write_text("## [23:50] User\n\necho\n\n## [23:51] Assistant\n\nold reply\n", encoding="utf-8")
        self.answer("a", "old reply", 1)
        self.answer("b", "old reply", 2)
        self.answer("c", "echo", 3)
        result = self.recover()
        self.assertEqual((1, 2), (result.legacy_matched, result.newly_written))
        text = self.chat.read_text(encoding="utf-8")
        self.assertEqual(2, text.count("\nold reply\n"))
        self.assertIn("## [23:59:03] Assistant\n\necho", text)

    def test_indexed_answer_is_unavailable_for_fingerprint_matching(self) -> None:
        self.answer("a", "done", 1)
        self.assertEqual(1, self.recover().newly_written)
        with self.chat.open("a", encoding="utf-8") as file:
            file.write("\n## [23:59:02] Assistant\n\nlegacy\n")
        self.answer("b", "done", 3)
        self.assertEqual(1, self.recover().newly_written)
        self.assertEqual(2, self.chat.read_text(encoding="utf-8").count("\ndone\n"))

    def test_stop_hook_uuid_indexed_after_midnight_is_not_recovered_again(self) -> None:
        self.answer("late", "done", 59)
        late = self.history / "2026-07-07-claude.md"
        late.write_text("## [00:00:01] Assistant\n\ndone\n", encoding="utf-8")
        self.index.write_text(json.dumps({"claude": {"2026-07-07": ["late"]}, "codex": {"2026-07-06": ["t1"]},
                                          "version": 1}), encoding="utf-8")
        before = {p.name: p.read_bytes() for p in self.history.iterdir() if p.is_file()}
        self.assertEqual(1, self.recover().already_indexed)
        self.assertEqual(before, {p.name: p.read_bytes() for p in self.history.iterdir() if p.is_file()})


if __name__ == "__main__":
    unittest.main()
