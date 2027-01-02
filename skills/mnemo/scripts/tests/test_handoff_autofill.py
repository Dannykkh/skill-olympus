"""스캐폴드가 사람의 기억에 기대지 않고 채우는 칸들.

핸드오프에서 가장 비어 있던 칸은 Origin의 '요구'(37건 중 4건)와 '무엇을 대체하나'였다.
둘 다 쓰는 사람이 기억해내야 하는데, 쓰는 시점은 컨텍스트가 찬 세션 끝이다.
요구는 현재 CLI가 세션 문맥에서 명시적으로 전달하고, 바뀐 파일은 관찰 로그에서,
대체 후보는 그 파일을 근거로 삼는 기존 기억 항목에. 스캐폴드가 그것을 가져온다.

판정은 여전히 에이전트가 한다. 후보는 대체를 주장하지 않고, 미확인 요구는 빈칸으로 둔다.
"""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1]
CREATE = SCRIPTS / "create_handoff.py"
TODAY = datetime.now().strftime("%Y-%m-%d")


class HandoffAutofillTests(unittest.TestCase):
    def scaffold(self, root: Path, *args):
        result = subprocess.run([sys.executable, str(CREATE), *args, "--project-root", str(root)],
                                capture_output=True, text=True, encoding="utf-8",
                                errors="replace", cwd=str(root), timeout=90)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        written = sorted((root / "docs" / "handoffs").glob("*.md"))
        self.assertTrue(written, "핸드오프가 생성되지 않았습니다")
        return written[-1].read_text(encoding="utf-8")

    def project(self, temp):
        root = Path(temp)
        (root / ".mnemo-root").touch()
        (root / "memory" / "architecture").mkdir(parents=True)
        (root / "conversations").mkdir()
        return root

    def test_unscoped_daily_requests_are_not_used_as_origin(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            for cli in ["claude", "codex"]:
                (root / "conversations" / f"{TODAY}-{cli}.md").write_text(
                    "## [09:12] User\n\nGenerate a concise, single-line task title\n"
                    "## [12:00] User\n\n다른 세션의 요청\n", encoding="utf-8")
            text = self.scaffold(root, "no-guess")
            self.assertIn("[TODO: 요청받은 것", text)
            self.assertNotIn("single-line task title", text)
            self.assertNotIn("다른 세션의 요청", text)

    def test_explicit_current_origin_wins_over_other_sessions(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            (root / "conversations" / f"{TODAY}-codex.md").write_text(
                "## [09:12] User\n\nGenerate a concise, single-line task title\n"
                "## [10:12] User\n\n이전 세션의 버그 수정\n", encoding="utf-8")
            text = self.scaffold(root, "current", "--origin", "현재 세션: Mnemo | 개선\n검증",
                                 "--origin-source", "session current-123, user request")
            self.assertIn("| 요구 | 현재 세션: Mnemo &#124; 개선 검증 |", text)
            self.assertIn("session current-123", text)
            self.assertNotIn("single-line task title", text)
            self.assertNotIn("이전 세션의 버그 수정", text)

    def test_latest_handoff_is_not_implicitly_the_origin(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            old = root / "docs/handoffs/2020-01-01-120000-unrelated.md"
            old.parent.mkdir(parents=True)
            old.write_text("# Handoff: unrelated\n", encoding="utf-8")
            text = self.scaffold(root, "new-task")
            self.assertNotIn("unrelated", text)
            self.assertIn("[TODO: 사용자 요청", text)

    def test_partial_or_blank_origin_fails_before_writes(self):
        for args in [("--origin", "request"), ("--origin-source", "session"),
                     ("--origin", " ", "--origin-source", "session")]:
            with self.subTest(args=args), tempfile.TemporaryDirectory() as temp:
                root = self.project(temp)
                result = subprocess.run([sys.executable, str(CREATE), "bad", "--project-root", str(root), *args],
                                        capture_output=True, text=True, encoding="utf-8", timeout=30)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse((root / "docs/handoffs").exists())

    def test_requirement_stays_a_todo_when_no_conversation_exists(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            text = self.scaffold(root, "no-conversation")
            self.assertIn("[TODO: 요청받은 것", text)

    def test_observed_edits_fill_files_modified_without_git(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            log = root / "memory" / "gotchas"
            log.mkdir(parents=True)
            records = [
                {"tool": "Edit", "timestamp": f"{TODAY}T09:20:00", "session": "s1",
                 "input": json.dumps({"file_path": "skills/mnemo/scripts/create_handoff.py"})},
                # 절대경로로 남은 옛 기록도 루트 기준으로 정규화되어야 한다.
                {"tool": "Write", "timestamp": f"{TODAY}T09:25:00", "session": "s1",
                 "input": {"file_path": str(root / "hooks" / "save-turn.sh")}},
                {"tool": "NotebookEdit", "timestamp": f"{TODAY}T09:27:00", "session": "s1",
                 "input": {"notebook_path": "notebooks/분석.ipynb"}},
                # 어제 것은 이번 세션이 아니다.
                {"tool": "Edit", "timestamp": "2020-01-01T09:00:00", "session": "old",
                 "input": json.dumps({"file_path": "skills/old/thing.py"})},
                # 읽기는 기록되지 않지만, 섞여 들어와도 변경으로 세지 않는다.
                {"tool": "Read", "timestamp": f"{TODAY}T09:30:00", "session": "s1",
                 "input": json.dumps({"file_path": "skills/mnemo/SKILL.md"})},
            ]
            (log / "observations.jsonl").write_text(
                "\n".join(json.dumps(r, ensure_ascii=False) for r in records), encoding="utf-8")
            text = self.scaffold(root, "observed")
            self.assertIn("skills/mnemo/scripts/create_handoff.py", text)
            self.assertIn("hooks/save-turn.sh", text)
            self.assertIn("| notebooks/분석.ipynb |", text)
            self.assertNotIn("skills/old/thing.py", text)
            self.assertNotIn("skills/mnemo/SKILL.md", text)

    def test_codex_turn_files_are_scoped_by_session_across_midnight_and_log_rotation(self):
        session = "aaaaaaaa-1234-4567-8123-000000000001"
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            log = root / "memory/learned/observations.jsonl"
            rotated = log.parent / "archive/observations-yesterday.jsonl"
            rotated.parent.mkdir(parents=True)
            record = {"cli": "codex", "timestamp": "2026-01-01T23:59:00",
                      "session": session, "turn_id": "first", "files": ["src/a.ts"]}
            rotated.write_text(json.dumps(record), encoding="utf-8")
            log.write_text("\n".join(json.dumps(row) for row in [
                dict(record, session="different", turn_id=session, files=["unrelated.ts"]),
                dict(record, timestamp="2026-01-02T00:02:00", turn_id="second",
                     files=["src/a.ts", "src/b.ts", "x/../../outside.ts", None]),
                dict(record, files="unexpected"),
            ]), encoding="utf-8")
            text = self.scaffold(root, "two-days", "--origin", "continue", "--origin-source", session)
            for name in ("src/a.ts", "src/b.ts"):
                self.assertEqual(text.count(f"| {name} |"), 1)
            self.assertNotIn("unrelated.ts", text)
            self.assertNotIn("outside.ts", text)

    def test_grok_and_antigravity_supply_files_without_git_candidates(self):
        session = "aaaaaaaa-1234-4567-8123-000000000001"
        for cli in ("grok", "antigravity"):
            with self.subTest(cli=cli), tempfile.TemporaryDirectory() as temp:
                root = self.project(temp)
                log = root / "memory/learned/observations.jsonl"
                log.parent.mkdir(parents=True, exist_ok=True)
                row = {"cli": cli, "session": session, "timestamp": "2026-01-01T23:59:00",
                       "files": ["src/a.ts", "../outside.ts", "src/a.ts"]}
                log.write_text(json.dumps(row) + "\n" + json.dumps(dict(row, session="other",
                    files=["src/b.ts"])), encoding="utf-8")
                text = self.scaffold(root, cli, "--origin", "continue", "--origin-source", session)
                self.assertEqual(1, text.count("| src/a.ts |"))
                self.assertNotIn("src/b.ts", text)
                self.assertNotIn("outside.ts", text)

    def test_observed_edits_use_local_calendar_day_across_source_time_zones(self):
        sys.path.insert(0, str(SCRIPTS))
        from create_handoff import observed_files
        start = datetime(2026, 11, 23).astimezone()
        end = datetime(2026, 11, 24).astimezone()
        west = timezone(-timedelta(hours=12))
        east = timezone(timedelta(hours=14))
        def utc_stamp(value):
            return value.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")

        cases = {
            "before": utc_stamp(start - timedelta(seconds=1)),
            "start-utc": utc_stamp(start),
            "start-west": start.astimezone(west).isoformat(),
            "end-east": (end - timedelta(seconds=1)).astimezone(east).isoformat(),
            "next-day": end.astimezone(west).isoformat(),
            "local-time": "2026-11-23T00:03:04.123",
            "date-only": "2026-11-23",
            "bad-time": "2026-11-23garbage",
            "bad-type": None,
        }
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            log = root / "memory/learned/observations.jsonl"
            log.parent.mkdir(parents=True)
            records = [json.dumps({"tool": "NotebookEdit", "timestamp": timestamp, "session": "same",
                                   "input": {"notebook_path": f"{name}.ipynb"}})
                       for name, timestamp in cases.items()]
            log.write_text("\n".join(["{invalid", "[]", *records]), encoding="utf-8")
            self.assertCountEqual(["start-utc.ipynb", "start-west.ipynb", "end-east.ipynb",
                                   "local-time.ipynb", "date-only.ipynb"],
                                  observed_files(root, "2026-11-23", "same"))

    def test_entries_anchored_on_touched_files_are_offered_as_supersede_candidates(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            (root / "memory" / "architecture" / "007-daedalus-native-only.md").write_text(
                "# daedalus-native-only\n\n`status: ✅ CURRENT`\n\n"
                "- 결정: 네이티브 전용. 근거 파일 skills/workpm/SKILL.md\n", encoding="utf-8")
            (root / "memory" / "architecture" / "013-unrelated.md").write_text(
                "# unrelated\n\n- 이 항목은 다른 파일만 가리킨다: hooks/other.sh\n", encoding="utf-8")
            log = root / "memory" / "learned"
            log.mkdir(parents=True)
            (log / "observations.jsonl").write_text(json.dumps(
                {"tool": "Edit", "timestamp": f"{TODAY}T10:00:00", "session": "s2",
                 "input": json.dumps({"file_path": "skills/workpm/SKILL.md"})}, ensure_ascii=False),
                encoding="utf-8")
            text = self.scaffold(root, "supersede-candidate")
            self.assertIn("007-daedalus-native-only", text)
            self.assertNotIn("013-unrelated", text)
            # 후보는 대체를 주장하지 않는다.
            self.assertIn("무관하면 그대로 둡니다", text)
            # 결정 표에 대체 대상 칸이 있어야 후보를 적을 자리가 생긴다.
            header = "| Decision | Options Considered | Rationale | 대체 대상 |"
            self.assertIn(header, text)
            template = (SCRIPTS.parent / "references/handoff-template.md").read_text(encoding="utf-8")
            self.assertIn(header, template)
            sys.path.insert(0, str(SCRIPTS))
            from validate_handoff import decision_rows
            self.assertEqual(["none"], [row["supersedes"] for row in decision_rows(template)])
            legacy = "### Decisions Made\n| Decision | Options Considered | Rationale |\n| Keep X | X, Y | Reason |"
            self.assertEqual([{"decision": "Keep X", "supersedes": ""}], decision_rows(legacy))

    def test_memory_and_handoff_files_are_not_supersede_candidates(self):
        """기억·핸드오프 자신을 고친 것은 결정의 근거가 아니다 — 계보 수확기와 같은 기준."""
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            (root / "memory" / "architecture" / "020-self.md").write_text(
                "# self\n\n- memory/architecture/index.md 를 가리킨다\n", encoding="utf-8")
            log = root / "memory" / "learned"
            log.mkdir(parents=True)
            (log / "observations.jsonl").write_text(json.dumps(
                {"tool": "Edit", "timestamp": f"{TODAY}T10:00:00", "session": "s3",
                 "input": json.dumps({"file_path": "memory/architecture/index.md"})}, ensure_ascii=False),
                encoding="utf-8")
            text = self.scaffold(root, "memory-only")
            self.assertNotIn("020-self", text)



class DecisionReachesMemoryTests(unittest.TestCase):
    """이 세션의 결정이 기억까지 갔는가 — 검증기의 이번 세션 범위 점검.

    닥터는 프로젝트 전체 백로그를 본다. 인계하려는 사람 앞에 그것을 펼치면 읽지 않게 된다.
    핸드오프 순간에 맞는 것은 이번 핸드오프가 적은 결정뿐이다.
    """

    VALIDATE = SCRIPTS / "validate_handoff.py"

    BODY = """## Current State Summary

디지털 쓰레드 조회를 붙였고 다음 세션은 훅 배선을 이어가면 됩니다. 테스트까지 통과한 상태입니다.

## Feature/Flow/Decision Snapshot

### Implemented Features

| Feature/Change | Visible Behavior | Entry Point | Implementation Anchors | Verification |
|---|---|---|---|---|
| none — 탐색만 한 세션 | - | - | - | 기록 없음 |

## Work Completed

### Decisions Made

| Decision | Options Considered | Rationale | 대체 대상 |
|----------|-------------------|-----------|-----------|
| {decision} | 전체 닥터 / 세션 범위 | 백로그는 읽히지 않는다 | {supersedes} |

## Important Context

조회는 아직 규율 의존이고 훅 배선은 남아 있습니다. 다음 세션이 먼저 볼 것은 그 배선입니다.

## Immediate Next Steps

1. 훅 또는 코드맵에 조회를 배선한다
2. 되짚기 스크립트를 만든다
"""

    def handoff(self, root, *, decision, supersedes, day="2026-09-19"):
        directory = root / "docs" / "handoffs"
        directory.mkdir(parents=True, exist_ok=True)
        path = directory / f"{day}-101010-scoped.md"
        path.write_text(f"# Handoff: scoped\n\n## Session Metadata\n- Created: {day} 10:10:10\n\n"
                        + self.BODY.format(decision=decision, supersedes=supersedes), encoding="utf-8")
        return path

    def validate(self, path):
        return subprocess.run([sys.executable, str(self.VALIDATE), str(path)],
                              capture_output=True, text=True, encoding="utf-8",
                              errors="replace", timeout=60)

    def project(self, temp):
        root = Path(temp)
        (root / ".mnemo-root").touch()
        (root / "memory" / "architecture").mkdir(parents=True)
        return root

    def test_missing_supersede_target_blocks_the_handoff(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            path = self.handoff(root, decision="세션 범위로 점검한다", supersedes="[[099-nonexistent]]")
            result = self.validate(path)
            self.assertIn("099-nonexistent", result.stdout)
            self.assertNotEqual(result.returncode, 0, "계보가 끊겼는데 통과시켰습니다")

    def test_existing_supersede_target_passes(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            (root / "memory" / "architecture" / "040-old.md").write_text(
                "# old\n\n`tags: a, b, c`\n`date: 2026-09-01`\n`source: claude`\n\n- 옛 결정\n", encoding="utf-8")
            path = self.handoff(root, decision="세션 범위로 점검한다", supersedes="[[040-old]]")
            result = self.validate(path)
            self.assertNotIn("찾지 못했습니다", result.stdout)

    def test_decision_recorded_but_no_entry_touched_that_day_is_a_warning(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            path = self.handoff(root, decision="세션 범위로 점검한다", supersedes="none",
                                day=datetime.now().strftime("%Y-%m-%d"))
            result = self.validate(path)
            self.assertIn("기억으로 가지 않았습니다", result.stdout)

    def warned(self, name, modified, text, seen=None):
        """2026-09-19 핸드오프 옆에 기억 파일 하나를 두고 경고가 나오는지 본다.

        seen은 이 세션이 활동한 시각이다. None이면 출처에 세션 ID가 없는 핸드오프다.
        """
        sys.path.insert(0, str(SCRIPTS))
        from validate_handoff import check_decisions_reached_memory
        session = "aaaaaaaa-0000-4000-8000-000000000001"
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            content = self.handoff(root, decision="세션 범위로 점검한다", supersedes="none").read_text(encoding="utf-8")
            if seen is not None:
                content += f"\n- Session ID: {session}\n"
                log = root / "memory" / "learned" / "observations.jsonl"
                log.parent.mkdir()
                log.write_text("".join(json.dumps({"tool": "Bash", "session": session, "timestamp": at}) + "\n"
                                       for at in seen), encoding="utf-8")
            entry = root / "memory" / name
            entry.write_text(text, encoding="utf-8")
            stamp = datetime.fromisoformat(modified).timestamp()
            os.utime(entry, (stamp, stamp))
            return bool(check_decisions_reached_memory(content, root)[1])

    def test_memory_written_around_the_session_is_quiet(self):
        """만든 날 하루와 수정일만 보면, 기억에 적은 결정을 안 적었다고 경고한다."""
        item, plain, dated = "architecture/112-x.md", "# 결정\n", "# 결정\n\n`date: 2026-09-19`\n"
        for case, args in {
            "자정 뒤에 기존 항목을 보완": (item, "2026-09-20T00:04:36", plain),
            "관찰이 없는 세션 ID": (item, "2026-09-20T00:04:36", plain, []),
            "자정 전에 적고 자정 뒤에 인계": (item, "2026-09-18T23:50:00", plain, ["2026-09-18T22:00:00"]),
            "세션 기록 없이 자정 전에 적고 자정 뒤에 인계": (item, "2026-09-18T23:50:00", plain),
            "인계 뒤에도 이어진 세션이 마지막 관찰 직후 보완": (
                item, "2026-09-22T00:01:00", plain, ["2026-09-19T09:00:00", "2026-09-21T23:58:00"]),
            "그날 적은 항목을 나중에 다시 고침": (item, "2026-10-05T09:00:00", dated),
            "한 파일로 둔 분류": ("architecture.md", "2026-10-05T09:00:00", dated),
        }.items():
            with self.subTest(case):
                self.assertFalse(self.warned(*args))

    def test_memory_outside_the_session_still_warns(self):
        seen = ["2026-09-19T09:00:00"]
        for case, args in {
            "전날 다른 세션이 적은 항목": (
                "architecture/111-x.md", "2026-09-18T23:50:00", "# 전날\n\n`date: 2026-09-18`\n", seen),
            "세션 기록이 없을 때 이틀 전 항목": ("architecture/110-x.md", "2026-09-17T23:50:00", "# 이틀 전\n"),
            "나중 항목이 그날을 언급만 함": (
                "architecture/113-x.md", "2026-09-25T09:00:00", "# 나중\n\n`date: 2026-09-25`\n\n2026-09-19 측정을 인용\n", seen),
            "훅이 만든 빈 틀": ("architecture.md", "2026-09-19T09:00:00", "# Architecture - 설계 결정\n\n---\n"),
            "핸드오프마다 바뀌는 색인": (
                "handoff-index.md", "2026-09-19T10:11:00", "- [인계](../docs/handoffs/x.md) — 2026-09-19\n"),
        }.items():
            with self.subTest(case):
                self.assertTrue(self.warned(*args))

    def test_placeholder_rows_are_not_decisions(self):
        # `none — 이유`는 템플릿이 정한 없음 표기다. None으로 시작하는 진짜 결정은 그대로 센다.
        for decision, counted in (("[TODO: Document key decisions]", False),
                                  ("none — 확정한 결정 없음(권장안만 제시)", False),
                                  ("None 대신 빈 값을 돌려준다", True)):
            with self.subTest(decision), tempfile.TemporaryDirectory() as temp:
                root = self.project(temp)
                path = self.handoff(root, decision=decision, supersedes="none",
                                    day=datetime.now().strftime("%Y-%m-%d"))
                self.assertEqual(counted, "기억으로 가지 않았습니다" in self.validate(path).stdout)


class PeriodicDoctorVisitTests(unittest.TestCase):
    """기억이 있는 프로젝트에서는 조건부 진단이 언제나 건너뛴다.

    그러면 닥터의 점검은 사람이 따로 기억해서 부를 때만 도는데, 그건 이 세션이 실패로
    측정한 규율 의존이다. 그래서 두 번째 방아쇠를 둔다 — 마지막 방문이 오래됐으면 본다.
    핸드오프는 사람이 프로젝트를 생각하고 있는 순간이고, 한 달에 한 번이면 의식이 되지 않는다.
    """

    def project(self, temp, *, with_memory=True):
        root = Path(temp)
        (root / ".mnemo-root").touch()
        (root / "memory" / "architecture").mkdir(parents=True)
        (root / "conversations").mkdir()
        if with_memory:
            (root / "memory" / "architecture" / "001-real.md").write_text(
                "# real\n\n`tags: a, b, c`\n`date: 2026-01-01`\n`source: claude`\n\n"
                "- 결정: 이 항목은 본문이 있는 진짜 아키텍처 기억이다\n", encoding="utf-8")
            (root / "MEMORY.md").write_text(
                "# MEMORY\n\n- [아키텍처](memory/architecture/001-real.md)\n", encoding="utf-8")
        return root

    def chart(self, root, day):
        (root / "memory" / ".mnemo-doctor-chart.md").write_text(
            f"# Mnemo 진료 기록\n\n## {day} 10:00 · 진단만\n- 수치: entries 1\n", encoding="utf-8")

    def scaffold(self, root, slug):
        result = subprocess.run([sys.executable, str(CREATE), slug, "--project-root", str(root)],
                                capture_output=True, text=True, encoding="utf-8",
                                errors="replace", cwd=str(root), timeout=180)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        written = sorted((root / "docs" / "handoffs").glob("*.md"))
        return written[-1].read_text(encoding="utf-8")

    def test_recent_visit_skips_the_doctor(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            self.chart(root, datetime.now().strftime("%Y-%m-%d"))
            text = self.scaffold(root, "recent")
            self.assertIn("SKIPPED", text)
            self.assertIn("주기", text)

    def test_old_visit_triggers_the_doctor_even_when_memory_exists(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            self.chart(root, (datetime.now() - timedelta(days=40)).strftime("%Y-%m-%d"))
            text = self.scaffold(root, "overdue")
            self.assertIn("RAN", text)
            self.assertIn("40일 전", text)

    def test_never_visited_project_gets_one_visit_then_rests(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp)
            first = self.scaffold(root, "first")
            self.assertIn("RAN", first)
            self.assertIn("방문 기록 없음", first)
            # 방문이 차트에 남았으므로 다음 핸드오프는 쉰다.
            self.assertTrue((root / "memory" / ".mnemo-doctor-chart.md").is_file())
            second = self.scaffold(root, "second")
            self.assertIn("SKIPPED", second)

    def test_missing_architecture_memory_still_triggers_regardless_of_the_timer(self):
        with tempfile.TemporaryDirectory() as temp:
            root = self.project(temp, with_memory=False)
            self.chart(root, datetime.now().strftime("%Y-%m-%d"))
            text = self.scaffold(root, "no-memory")
            self.assertIn("RAN", text)
            self.assertIn("아키텍처 기억 없음", text)


class RelativizeTests(unittest.TestCase):
    """관찰 로그의 경로를 프로젝트 루트 기준 상대경로로. Windows·macOS 표기 모두 같은 결과여야 한다."""

    def test_windows_and_mac_paths_keep_dot_folders(self):
        sys.path.insert(0, str(SCRIPTS))
        from create_handoff import _relativize
        cases = [
            (Path("D:/git/proj"), "D:\\git\\proj\\.github\\workflows\\ci.yml", ".github/workflows/ci.yml"),
            (Path("D:/git/proj"), "d:/git/proj/src/app.py", "src/app.py"),  # 드라이브 문자 대소문자
            (Path("/Users/me/proj"), "/Users/me/proj/.claude/settings.json", ".claude/settings.json"),
            (Path("/Users/me/proj"), "./src/app.py", "src/app.py"),
            (Path("/Users/me/proj"), "../other/app.py", None),  # 루트 밖을 루트의 파일로 만들지 않는다
        ]
        for root, raw, expected in cases:
            self.assertEqual(_relativize(raw, root), expected, raw)


if __name__ == "__main__":
    unittest.main()
