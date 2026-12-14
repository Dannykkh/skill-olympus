"""An interrupted write must not displace an older, usable handoff."""

import os
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest import mock

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))
import check_staleness as staleness
import create_handoff as creator
import list_handoffs as listing
import validate_handoff as validator


def document(*, feature=False):
    created = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    row = "Worker" if feature else "none — documentation only"
    return f"""# Handoff: earlier task
- Created: {created}

## Current State Summary
The test run stopped after the worker finished. The discovery step still needs checking.

## Feature/Flow/Decision Snapshot
### Implemented Features
| Feature | Evidence |
|---|---|
| {row} | The local worker passed its original assertions in the recorded environment. |

## Important Context
Use the selected plan's test suite and compare current files with the recorded run.

## Immediate Next Steps
Collect the outstanding scenario IDs and inspect the current evidence before retrying.
"""


class HandoffDiscoveryTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.docs = self.root / "docs" / "handoffs"
        self.docs.mkdir(parents=True)
        subprocess.run(["git", "init", "-q"], cwd=self.root, check=True, timeout=15)

    def invoke(self, script, *args):
        return subprocess.run([sys.executable, "-B", SCRIPTS / script, *args], cwd=self.root,
                              capture_output=True, text=True, encoding="utf-8", timeout=30)

    def test_partial_or_feature_without_origin_cannot_be_recommended(self):
        path = self.docs / "2026-10-14-123000-draft.md"
        for body in ("", "# Handoff: torn\n", document(feature=True),
                     document() + "\n[TODO: remaining", document() + "\n[TODO: remaining]"):
            with self.subTest(prefix=body[-20:]):
                path.write_text(body, encoding="utf-8")
                self.assertNotEqual(listing.check_completion_status(path), "Complete")
                result = validator.validate_handoff(str(path))
                self.assertFalse(result["todos_clear"] and result["required_complete"])
                state = staleness.check_staleness(str(path))
                self.assertEqual(state["staleness_level"], "UNKNOWN")
                self.assertNotIn("Safe to resume", state["recommendation"])
        self.assertIn("No structurally complete candidate", self.invoke("list_handoffs.py").stdout)

    def test_incomplete_newest_is_visible_but_older_is_only_a_candidate(self):
        before = self.docs / "2026-10-14-123000-plan.md"
        latest = self.docs / "2026-10-14-123000-plan-2.md"
        before.write_text(document(), encoding="utf-8")
        latest.write_text("# Handoff: partial", encoding="utf-8")
        result = self.invoke("list_handoffs.py")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Latest file needs review: " + latest.name, result.stdout)
        self.assertIn("Latest structurally complete candidate: " + str(before.resolve()), result.stdout)
        self.assertIn("Confirm the task", result.stdout)
        self.assertEqual(self.invoke("check_staleness.py", before).returncode, 0)
        self.assertEqual(self.invoke("validate_handoff.py", before).returncode, 0)
        self.assertEqual(self.invoke("check_staleness.py", latest).returncode, 2)

    def test_crlf_counts_as_one_character_for_all_readers(self):
        path = self.docs / "2026-10-14-123000-short.md"
        lines = document().splitlines()
        lines[lines.index("## Current State Summary") + 1] = "x" * 24 + "\n" + "y" * 24
        path.write_bytes("\n".join(lines).replace("\n", "\r\n").encode("utf-8-sig"))
        self.assertIsNone(listing.resume_candidate(listing.scan_handoffs(self.docs)))
        self.assertFalse(validator.validate_handoff(str(path))["required_complete"])
        self.assertEqual(staleness.check_staleness(str(path))["staleness_level"], "UNKNOWN")

    def test_examples_and_body_dates_cannot_replace_missing_metadata(self):
        body = document().splitlines()
        stamp = body.pop(1)
        for text in ("\n".join(body) + "\n" + stamp, "\n".join([body[0], "```", stamp, "```", *body[1:]])):
            self.assertIsNone(listing.created_at(text))
            self.assertNotEqual(listing.completion_status(text), "Complete")
        body[1:1] = ["## Session Metadata", stamp]
        self.assertEqual(listing.completion_status("\n".join(body)), "Complete")

    def test_explicit_chain_cannot_select_a_newer_filename_by_suffix(self):
        for name in ("plan.md", "2026-10-14-123000-other-plan.md"):
            (self.docs / name).write_text(document(), encoding="utf-8")
        self.assertEqual(creator.get_previous_handoff_info(str(self.root), "plan.md")["filename"], "plan.md")
        result = self.invoke("create_handoff.py", "next", "--continues-from", "other-plan.md")
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(len(list(self.docs.glob("*.md"))), 2)

    def test_unknown_date_does_not_default_to_today(self):
        path = self.docs / "2026-10-14-123000-old.md"
        for stamp in ("", "- Created: 2025-02-30 19:00:00"):
            body = document().splitlines()
            body[1] = stamp
            path.write_text("\n".join(body), encoding="utf-8")
            self.assertIn("Created", listing.check_completion_status(path))
            state = staleness.check_staleness(str(path))
            self.assertEqual("UNKNOWN", state["staleness_level"])
            self.assertIsNone(state["days_old"])
        body[1] = f"- Created: {datetime.now() - timedelta(days=45):%Y-%m-%d %H:%M:%S}"
        path.write_text("\n".join(body), encoding="utf-8")
        self.assertEqual("STALE", staleness.check_staleness(str(path))["staleness_level"])

    def test_interrupted_publication_never_exposes_a_truncated_handoff(self):
        destination = self.docs / "2026-10-15-123000-review.md"
        original = document()
        destination.write_text(original, encoding="utf-8")
        operation = "rename" if os.name == "nt" else "link"

        def interrupt(staging, target):
            self.assertEqual(Path(staging).read_text(encoding="utf-8"), "new content")
            self.assertEqual(list(self.docs.glob("*.md")), [destination])
            raise InterruptedError("interrupted before publication")

        with mock.patch.object(creator.os, operation, side_effect=interrupt):
            with self.assertRaises(InterruptedError):
                creator.publish_handoff(destination, "new content")
        self.assertEqual(list(self.docs.iterdir()), [destination])
        saved = creator.publish_handoff(destination, "retry")
        self.assertEqual(saved.name, "2026-10-15-123000-review-2.md")
        self.assertEqual(saved.read_text(encoding="utf-8"), "retry")
        self.assertEqual(destination.read_text(encoding="utf-8"), original)

    def test_generator_never_recommends_a_newer_partial_write(self):
        good = self.docs / "2026-10-14-100000-saved.md"
        cut = self.docs / "2026-10-14-110000-empty.md"
        good.write_text(document(), encoding="utf-8")
        cut.touch()
        result = self.invoke("create_handoff.py", "next-stage")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("Latest file needs review: " + cut.name, result.stdout)
        self.assertIn("Latest structurally complete candidate: " + str(good.resolve()), result.stdout)
        self.assertEqual(creator.get_previous_handoff_info(str(self.root))["filename"], good.name)
        self.assertEqual(cut.read_bytes(), b"")

    def test_cut_utf8_reports_error_and_does_not_abort_other_files(self):
        bad = self.docs / "2026-10-15-123000-interrupted.md"
        good = self.docs / "2026-10-14-123000-intact.md"
        bad.write_bytes(b"# Handoff: \xea\xb0")
        good.write_text(document(), encoding="utf-8")
        result = self.invoke("check_staleness.py", "--all")
        self.assertEqual(2, result.returncode, result.stderr)
        self.assertIn("Unreadable", result.stdout)
        self.assertIn(good.name, result.stdout)
        self.assertIn("Unreadable", self.invoke("list_handoffs.py").stdout)
        invalid = self.invoke("validate_handoff.py", bad)
        self.assertNotEqual(invalid.returncode, 0)
        self.assertIn("Unreadable", invalid.stdout)
        self.assertNotIn("Traceback", invalid.stderr)


if __name__ == "__main__":
    unittest.main()
