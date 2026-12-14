"""핸드오프의 부품 지도 점검 — owners.json 계약만 읽고 판정한다.

TermSnap 부품 지도는 LLM이 쓰고 코드가 검증한다. 코드는 "미분류다"까지만 알고 고치지 못하므로,
변경 맥락을 쥔 에이전트가 인계하는 순간에 상기시킨다. 스킬은 판정만 하고 지도를 고치지 않으며,
소스 판정 규칙(확장자·제외 폴더)을 복제하지 않는다.
"""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch

SCRIPTS = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(SCRIPTS))
import create_handoff as creator
import list_handoffs as listing
import validate_handoff as validator

NO_GIT = {"untracked_files": [], "renamed_files": []}


class ComponentMapCheckTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.generated = datetime.now().astimezone().replace(microsecond=0) - timedelta(hours=1)

    def touch(self, path, when=None, text="x"):
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")
        stamp = (when or datetime.now().astimezone()).timestamp()
        os.utime(target, (stamp, stamp))
        return target

    def contract(self, owners=None, uncovered=None, errors=0, **extra):
        # 지도 원본은 산출물보다 먼저 저장됐다 — 기본 상태는 "최신".
        self.touch(creator.COMPONENT_MAP, self.generated - timedelta(minutes=5), "{}")
        data = {"format": "termsnap-component-owners/1", "generatedAt": self.generated.isoformat(),
                "mapPath": creator.COMPONENT_MAP, "mapExists": True,
                "status": {"errors": errors, "warnings": 0},
                "owners": {p: "app.core" for p in (owners or [])}, "uncovered": list(uncovered or [])}
        data.update(extra)
        target = self.root / creator.COMPONENT_OWNERS
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(data), encoding="utf-8")

    def check(self, observed, git=NO_GIT):
        return creator.component_map_check(self.root, observed, git)

    def test_no_source_map_omits_line(self):
        self.touch("src/a.cs")
        self.assertIsNone(self.check(["src/a.cs"]))

    def stub(self, **fields):
        """TermSnap이 지도 없이 낸 owners.json — 지도 원본은 만들지 않는다."""
        data = {"format": "termsnap-component-owners/1", "generatedAt": self.generated.isoformat(),
                "mapPath": creator.COMPONENT_MAP, "mapExists": False,
                "status": {"errors": 0, "warnings": 0, "elements": 0, "sourceFiles": 258},
                "owners": {}, "uncovered": []}
        data.update(fields)
        self.touch(creator.COMPONENT_OWNERS, text=json.dumps(data))

    def test_termsnap_stub_without_map_asks_for_authoring(self):
        """최초 작성에는 방아쇠가 없었다 — TermSnap이 "지도 없음"이라고 낸 프로젝트에서만 알린다."""
        self.stub()
        self.touch("src/a.cs")
        self.touch("MEMORY.md")
        self.touch("memory/x.md")
        # 기억 인덱스(루트 MEMORY.md)와 기억 폴더는 핸드오프가 늘 고치는 기록이지 이번 세션의 소스가 아니다.
        line = self.check(["src/a.cs", "memory/x.md", "MEMORY.md", "src/gone.cs"])
        self.assertTrue(line.startswith("NONE — 지도 없음(소스 258개"), line)
        # 통째 작성을 기다리지 않는다 — 이번 세션이 다룬 부분으로 시작하게 그 파일을 내민다.
        self.assertIn("이번 세션이 고친 파일 1 (src/a.cs)", line)
        self.assertIn("references/component-map.md", line)
        # 파일별 판정은 하지 않는다 — 지도가 없으면 전부 미배정으로 틀리게 나온다.
        self.assertNotIn("미배정", line)
        self.stub(status={})
        line = self.check([])
        self.assertIn("소스 수 미상", line)
        self.assertIn("이번 세션 파일 변경 없음", line)

    def test_stub_separates_observations_from_other_git_candidates(self):
        self.git("init", "-q")
        self.stub()
        self.touch("src/a.cs")
        self.git("add", "src/a.cs")
        self.touch("src/other.cs")
        self.touch("memory/x.md")
        git = creator.get_git_info(str(self.root))
        line = self.check(["src\\a.cs", "memory/x.md"], git)
        self.assertIn("이번 세션이 고친 파일 1 (src/a.cs)", line)
        self.assertIn("Git 추가 후보 1개 (src/other.cs)", line)
        self.assertIn("다른 세션 변경일 수 있음", line)
        notes = validator.check_component_map_line(f"- Component map: {line}")
        self.assertEqual(len(notes), 1)
        self.assertIn("고친 파일 1", notes[0])

        # Git만으로는 소속을 알 수 없으므로 이번 세션의 지도 작성 의무로 세지 않는다.
        for observed in ([], ["memory/x.md"]):
            line = self.check(observed, git)
            self.assertIn("Git 추가 후보 2개 (src/a.cs, src/other.cs)", line)
            self.assertNotIn("이번 세션이 고친 파일", line)
            self.assertNotIn("이번 세션 파일 변경 없음", line)
            self.assertEqual(validator.check_component_map_line(f"- Component map: {line}"), [])
        self.assertFalse((self.root / creator.COMPONENT_MAP).exists())
        self.assertFalse((self.root / "codemap/atlas").exists())

    def test_notice_needs_the_termsnap_contract_signal(self):
        """스텁이 다른 형식이거나, 지도가 있다고 말하거나, 깨져 있으면 추측하지 않고 줄을 생략한다."""
        self.stub(format="something-else/2")
        self.assertIsNone(self.check([]))
        self.stub(mapExists=True)
        self.assertIsNone(self.check([]))
        self.stub(mapExists=None)
        self.assertIsNone(self.check([]))
        self.touch(creator.COMPONENT_OWNERS, text="{not json")
        self.assertIsNone(self.check([]))

    def test_map_without_owners_or_with_other_format_is_not_run(self):
        self.touch(creator.COMPONENT_MAP)
        self.assertTrue(self.check([]).startswith("NOT RUN — owners.json 없음"))
        self.contract(format="something-else/2")
        self.assertTrue(self.check([]).startswith("NOT RUN — owners.json 형식이 다름"))

    def test_map_newer_than_contract_needs_regeneration(self):
        self.contract(owners=["src/a.cs"])
        self.touch(creator.COMPONENT_MAP, self.generated + timedelta(minutes=1), "{}")
        line = self.check([])
        self.assertIn("산출물이 지도보다 오래됨", line)
        # 초 단위 generatedAt과 소수 초 mtime — 지도 저장 직후 재생성은 오래됨이 아니다.
        self.touch(creator.COMPONENT_MAP, self.generated + timedelta(milliseconds=600), "{}")
        self.assertTrue(self.check([]).startswith("RAN — OK"))

    def test_stub_generated_without_map_is_stale_not_all_unassigned(self):
        self.contract(uncovered=["src/a.cs"], mapExists=False)
        self.touch("src/a.cs")
        line = self.check(["src/a.cs"])
        self.assertIn("지도 없이 만든 스텁", line)
        self.assertNotIn("미배정", line)
        # MCP가 없는 세션도 재생성 방법을 알아야 한다.
        self.assertIn("TermSnap에서 프로젝트를 다시 열기", line)

    def test_session_file_in_uncovered_is_unassigned_with_path(self):
        self.contract(owners=["src/a.cs"], uncovered=["src/new.cs"])
        self.touch("src/a.cs")
        self.touch("src/new.cs")
        line = self.check(["src/a.cs", "src/new.cs"])
        self.assertIn("이번 세션 미배정 1 (src/new.cs)", line)
        self.assertIn("전체 미분류 1", line)

    def test_assigned_session_files_are_ok(self):
        self.contract(owners=["src/a.cs", "src/b.cs"], uncovered=["src/old.cs"])
        self.touch("src/a.cs")
        self.touch("src/b.cs")
        self.assertEqual(self.check(["src/a.cs", "src/b.cs"]),
                         "RAN — OK(이번 세션 소스 2개 모두 배정 · 지도 오류 0 · 전체 미분류 1)"
                         " — 고친 부품: app.core(2) — 설명이 이번 변경과 맞는지 확인")
        quiet = self.check([])
        self.assertIn("이번 세션 소스 변경 없음", quiet)
        self.assertNotIn("고친 부품", quiet)

    def test_touched_components_are_offered_for_description_review(self):
        """배정만 하면 지도가 얕아진다 — 그 부품을 방금 고친 세션이 설명을 보게 주인 부품을 내민다."""
        self.contract(uncovered=["src/new.cs"])
        owners = {"src/a.cs": "app.core", "src/b.cs": "app.core", "ui/view.cs": "app.ui"}
        target = self.root / creator.COMPONENT_OWNERS
        data = json.loads(target.read_text(encoding="utf-8"))
        data["owners"] = owners
        target.write_text(json.dumps(data), encoding="utf-8")
        for path in (*owners, "src/new.cs"):
            self.touch(path, self.generated - timedelta(minutes=30))
        line = self.check(["src/a.cs", "SRC\\b.cs" if os.name == "nt" else "src/b.cs", "ui/view.cs"])
        self.assertIn("고친 부품: app.core(2), app.ui(1)", line)
        # 미배정이 있어도 고친 부품은 함께 나온다.
        line = self.check(["src/new.cs", "ui/view.cs"])
        self.assertIn("이번 세션 미배정 1 (src/new.cs)", line)
        self.assertIn("고친 부품: app.ui(1)", line)

    def test_without_observations_modified_files_still_name_their_components(self):
        """관찰이 없는 CLI도 고친 부품은 본다 — git 수정분으로."""
        self.git("init", "-q")
        self.touch("src/a.cs", self.generated - timedelta(minutes=30))
        self.git("add", "src/a.cs")
        self.git("commit", "-q", "-m", "init")
        self.contract(owners=["src/a.cs"])
        self.touch("src/a.cs", self.generated - timedelta(minutes=10), "changed")
        line = self.check([], creator.get_git_info(str(self.root)))
        self.assertIn("이번 세션 소스 1개 모두 배정", line)
        self.assertIn("고친 부품: app.core(1)", line)

    def test_map_errors_are_reported_even_without_session_files(self):
        self.contract(owners=["src/a.cs"], errors=2)
        self.assertIn("지도 오류 2", self.check([]))

    def test_file_after_generation_needs_regeneration_but_older_is_ignored(self):
        self.contract(owners=["src/a.cs"])
        self.touch("src/fresh.cs")
        self.touch("src/before.cs", self.generated - timedelta(minutes=30))
        line = self.check(["src/fresh.cs", "src/before.cs"])
        self.assertIn("재생성 필요 1 (src/fresh.cs)", line)
        self.assertNotIn("before.cs", line)

    def test_handoff_records_and_unknown_folders_are_not_sources(self):
        """핸드오프 세션이 늘 고치는 기억·인계·지도 원본 때문에 매번 재생성 필요가 뜨면 경고가 소음이 된다."""
        self.contract(owners=["src/a.cs", "README.md"])
        for path in ("memory/architecture/060-x.md", "docs/handoffs/2026-09-27-000000-x.md",
                     "docs/guide.md", "src/notes.log", "src/new.cs"):
            self.touch(path)
        self.touch(creator.COMPONENT_MAP, self.generated - timedelta(minutes=5), "{}")
        line = self.check(["memory/architecture/060-x.md", "docs/handoffs/2026-09-27-000000-x.md",
                           creator.COMPONENT_MAP, "docs/guide.md", "src/notes.log", "src/new.cs"])
        self.assertIn("재생성 필요 1 (src/new.cs)", line)
        # 루트 MEMORY.md가 TermSnap 소스 목록에 있어도 미배정으로 조르지 않는다.
        self.contract(owners=["src/a.cs"], uncovered=["MEMORY.md"])
        self.touch("MEMORY.md")
        self.assertNotIn("MEMORY.md", self.check(["MEMORY.md"]).split("전체 미분류")[0])

    def test_paths_ignore_case_and_backslashes(self):
        self.contract(owners=["src/app.cs"], uncovered=["src/new.cs"])
        self.touch("src/App.cs")
        self.touch("src/New.cs")
        line = self.check(["src\\App.cs", "SRC/New.cs" if os.name == "nt" else "src/New.cs"])
        self.assertIn("이번 세션 미배정 1", line)
        self.assertNotIn("재생성 필요 1", line)

    def test_deleted_session_files_are_skipped(self):
        self.contract(owners=["src/a.cs"], uncovered=["src/gone.cs"])
        self.assertIn("이번 세션 소스 변경 없음", self.check(["src/gone.cs"]))

    def git(self, *args):
        subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@t", *args], cwd=self.root,
                       check=True, capture_output=True, timeout=30)

    def test_partial_observations_keep_additional_git_candidates_visible(self):
        self.git("init", "-q")
        self.touch(".mnemo-root", text="")  # 인계 생성기가 만든 저장 위치 표식
        self.contract(owners=["src/a.cs"], uncovered=["src/new.cs", "src/other.cs"])
        self.touch("src/new.cs")
        self.touch("src/other.cs")
        self.touch("src/a.cs")
        git_info = creator.get_git_info(str(self.root))
        line = self.check([], git_info)
        self.assertIn("이번 세션 미배정 2", line)
        self.assertIn("다른 세션 변경일 수 있음", line)
        # 관찰이 있어도 Git에만 남은 미배정을 누락하지 않는다.
        line = self.check(["src/a.cs"], git_info)
        self.assertIn("이번 세션 미배정 2", line)
        self.assertIn("Git 추가 후보 2개", line)

    def test_git_rename_of_a_source_needs_regeneration_despite_old_mtime(self):
        """git mv는 mtime을 보존한다 — 옛 경로가 소스였는지로 판정한다."""
        self.git("init", "-q")
        self.touch("src/old.cs", self.generated - timedelta(minutes=30))
        self.git("add", "src/old.cs")
        self.git("commit", "-q", "-m", "init")
        self.git("mv", "src/old.cs", "src/renamed.cs")
        self.contract(owners=["src/old.cs"])
        git_info = creator.get_git_info(str(self.root))
        self.assertIn(("src/old.cs", "src/renamed.cs"), git_info["renamed_files"])
        line = self.check(["memory/x.md"], git_info)
        self.assertIn("재생성 필요 1 (src/renamed.cs)", line)

    def test_git_additions_outside_assignment_are_visible_even_with_preserved_mtime(self):
        self.git("init", "-q")
        self.touch("src/a.cs")
        self.git("add", "src/a.cs")
        self.git("commit", "-q", "-m", "base")
        self.contract(owners=["src/a.cs", "README.md"])
        self.touch("src/새 파일.cs", self.generated + timedelta(seconds=1))
        self.touch("new/unit.cs", self.generated - timedelta(minutes=20))
        self.git("add", "new/unit.cs")
        self.touch("docs/guide.md")
        self.touch("src/debug.log")
        rows = []
        line = creator.component_map_check(self.root, [], creator.get_git_info(str(self.root)), checklist=rows)
        self.assertIn("재생성 필요 2", line)
        for name in ("new/unit.cs", "src/새 파일.cs"):
            self.assertIn(name, line)
        self.assertNotIn("guide.md", line)
        self.assertNotIn("debug.log", line)
        self.assertNotIn("모두 배정", line)
        self.assertTrue(validator.check_component_map_line("- Component map: " + line))
        self.assertFalse(rows)

    def test_only_missing_git_deletions_known_to_termsnap_need_regeneration(self):
        self.git("init", "-q")
        for name in ("src/a.cs", "src/b.cs", "src/replaced.cs", "note.log"):
            self.touch(name)
        self.git("add", ".")
        self.git("commit", "-q", "-m", "base")
        self.contract(owners=["src/a.cs", "src/b.cs", "src/replaced.cs"])
        for name in ("src/a.cs", "src/b.cs", "src/replaced.cs", "note.log"):
            (self.root / name).unlink()
        self.git("add", "-u", "src/b.cs", "src/replaced.cs")
        self.touch("src/replaced.cs", text="recreated")
        rows = []
        line = creator.component_map_check(self.root, [], creator.get_git_info(str(self.root)), checklist=rows)
        self.assertIn("재생성 필요 2", line)
        self.assertIn("삭제", line)
        self.assertIn("src/a.cs", line)
        self.assertIn("src/b.cs", line)
        self.assertNotIn("note.log", line)
        self.assertEqual(len(rows), 1)
        self.assertIn("src/replaced.cs", rows[0])


    def review_document(self):
        self.touch(".mnemo-root")
        self.contract(owners=["src/a.cs", "src/b.cs", "src/공백 이름.cs"])
        for name in ("src/a.cs", "src/b.cs", "src/공백 이름.cs"):
            self.touch(name)
        observed = ["src/a.cs"]
        git = {"modified_files": ["src/a.cs", "src/b.cs"], "staged_files": ["src/공백 이름.cs"]}
        rows = []
        summary = creator.component_map_check(self.root, observed, git, checklist=rows)
        self.assertIn("app.core(3)", summary)
        checklist = "\n" + "\n".join(rows)
        self.assertEqual(checklist.count("<!-- atlas:"), 3)
        self.assertEqual(checklist.count("(Git 후보)"), 2)
        text = "## Session Memory Review\n- Component map: " + summary + " → 설명: 변경 없음" + checklist
        return self.touch("docs/handoffs/2026-12-12-090000-app.md", text=text), text

    def test_explicit_checks_only_and_idempotent_across_multiple_handoffs(self):
        doc, content = self.review_document()
        self.assertEqual(validator.record_reviews(doc, content), 0)
        self.assertFalse((self.root / "codemap/atlas").exists())
        first = content.replace("- [ ] `src/a.cs`", "- [x] `src/a.cs`")
        self.assertEqual(validator.record_reviews(doc, first), 1)
        record = creator.reviews.read_ledger(self.root)
        self.assertEqual(set(record["reviews"]), {"src/a.cs"})
        self.assertEqual(record["reviews"]["src/a.cs"]["source"], "handoff")
        self.assertIn("이미 확인한 파일 1개", self.check(["src/a.cs"]))
        self.assertEqual(validator.record_reviews(doc, first), 1)
        self.assertEqual(creator.reviews.read_ledger(self.root), record)
        self.assertEqual(validator.record_reviews(doc, content.replace("[ ] `src/공백", "[x] `src/공백")), 1)
        self.assertEqual(set(creator.reviews.read_ledger(self.root)["reviews"]), {"src/a.cs", "src/공백 이름.cs"})

    def test_stale_snapshot_or_reassignment_rejects_the_whole_write(self):
        doc, content = self.review_document()
        selected = content.replace("- [ ]", "- [x]")
        self.touch("src/b.cs", text="updated")
        with self.assertRaisesRegex(ValueError, "src/b.cs"):
            validator.record_reviews(doc, selected)
        self.assertFalse((self.root / creator.reviews.LEDGER).exists())
        self.touch("src/b.cs")
        owners = self.root / creator.COMPONENT_OWNERS
        data = json.loads(owners.read_text(encoding="utf-8"))
        data["owners"]["src/a.cs"] = "app.other"
        owners.write_text(json.dumps(data), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "src/a.cs"):
            validator.record_reviews(doc, selected)
        self.assertFalse((self.root / creator.reviews.LEDGER).exists())

    def test_fail_closed_on_missing_descriptions_invalid_map_and_escaping_paths(self):
        doc, content = self.review_document()
        selected = content.replace("- [ ]", "- [x]")
        for marker in ("", "→ 보류: 설명 미확인", "→ 설명: 보강 검증 NOT RUN"):
            with self.assertRaises(ValueError):
                validator.record_reviews(doc, selected.replace("→ 설명: 변경 없음", marker))
        self.assertEqual(validator.record_reviews(doc, "```md\n" + selected + "\n```"), 0)
        self.assertEqual(validator.record_reviews(doc, "<private>" + selected + "</private>"), 0)
        with self.assertRaises(ValueError):
            validator.record_reviews(self.touch("elsewhere.md"), selected)
        self.contract(owners=["src/a.cs"], errors=1)
        with self.assertRaisesRegex(creator.reviews.AtlasError, "지도 오류"):
            validator.record_reviews(doc, selected)
        self.touch(creator.COMPONENT_MAP, self.generated + timedelta(minutes=10))
        with self.assertRaisesRegex(creator.reviews.AtlasError, "오래됨"):
            validator.record_reviews(doc, selected)
        self.assertFalse((self.root / "codemap/atlas").exists())

    def test_invalid_ledger_and_new_exclusions_are_never_overwritten(self):
        doc, content = self.review_document()
        selected = content.replace("- [ ]", "- [x]")
        ledger = self.touch(creator.reviews.LEDGER, text="{broken")
        self.assertIn("검증 기록 NOT RUN", self.check(["src/a.cs"]))
        with self.assertRaises(creator.reviews.AtlasError):
            validator.record_reviews(doc, selected)
        self.assertEqual(ledger.read_text(), "{broken")
        saved = {"format": "atlas-ledger/1", "batches": [], "selection": {"noOpen": ["src/a.cs"]}}
        ledger.write_text(json.dumps(saved), encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "열람"):
            validator.record_reviews(doc, selected)
        self.assertEqual(json.loads(ledger.read_text()), saved)
        rows = []
        creator.component_map_check(self.root, ["src/a.cs", "src/b.cs"], NO_GIT, checklist=rows)
        self.assertEqual(len(rows), 1)
        self.assertIn("src/b.cs", rows[0])

    def test_interleaved_handoff_and_atlas_writes_retain_both_records(self):
        doc, content = self.review_document()
        selected = content.replace("- [ ] `src/a.cs`", "- [x] `src/a.cs`")
        doc.write_text(selected, encoding="utf-8")
        # 한 프로세스가 장부를 잡고 있는 동안 다른 프로세스의 확정을 시작한다.
        script = ("import sys; from pathlib import Path; import validate_handoff as v; "
                  "doc=Path(sys.argv[1]); print('ready',flush=True); "
                  "v.record_reviews(doc, doc.read_text(encoding='utf-8'))")
        with creator.reviews.edit_ledger(self.root) as ledger:
            child = subprocess.Popen([sys.executable, "-B", "-c", script, str(doc)], cwd=SCRIPTS,
                                     stdout=subprocess.PIPE, stderr=subprocess.PIPE, encoding="utf-8")
            self.addCleanup(child.kill)
            self.assertEqual(child.stdout.readline().strip(), "ready")
            creator.reviews.remember(ledger, "src/b.cs", "app.core", "previous", "atlas", "app.core#1")
        stdout, stderr = child.communicate(timeout=20)
        self.assertEqual(child.returncode, 0, stdout + stderr)
        updated = creator.reviews.read_ledger(self.root)
        self.assertEqual(set(updated["reviews"]), {"src/a.cs", "src/b.cs"})

    def test_handoff_cli_to_atlas_and_back(self):
        doc, content = self.review_document()
        # 실제 CLI를 거쳐 일반 검증과 기록 요청, 전체 점검의 경계를 함께 검사한다.
        selected = content.replace("- [ ] `src/a.cs`", "- [x] `src/a.cs`")
        body = "\n".join("## " + title + "\n\n" + "부품 설명의 책임과 관련 변경 사항을 확인한 결과를 기록했습니다. " * 3
                         for title in validator.REQUIRED_SECTIONS)
        def validate(*args):
            run = subprocess.run([sys.executable, "-B", str(SCRIPTS / "validate_handoff.py"), str(doc), *args],
                                 capture_output=True, text=True, encoding="utf-8", cwd=self.root, timeout=30)
            return run.returncode, run.stdout + run.stderr
        doc.write_text(selected + "\n[TODO: 확인]\n" + body, encoding="utf-8")
        self.assertEqual(validate("--record-reviews")[0], 1)
        doc.write_text(selected + "\n" + body, encoding="utf-8")
        code, output = validate()
        self.assertEqual(code, 0, output)
        self.assertFalse((self.root / "codemap/atlas").exists())
        code, output = validate("--record-reviews")
        self.assertEqual(code, 0, output)
        self.assertIn("부품 검증 기록 1개", output)
        self.assertIn("READY for handoff", output)
        self.touch("src/a.cs", text="changed after review")
        code, output = validate("--record-reviews")
        self.assertEqual(code, 2, output)
        self.assertIn("NOT RUN", output)
        self.assertNotIn("ready for handoff", output.lower())
        self.touch("src/a.cs")
        atlas = SCRIPTS.parents[1] / "atlas/scripts/atlas_work.py"
        def command(*args):
            run = subprocess.run([sys.executable, "-B", str(atlas), *args], capture_output=True,
                                 text=True, encoding="utf-8", cwd=self.root, timeout=30)
            self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
            return creator.reviews.read_ledger(self.root)
        ledger = command("plan")
        batch = ledger["batches"][0]
        self.assertEqual(batch["files"], ["src/b.cs", "src/공백 이름.cs"])
        self.touch(batch["result"], text=json.dumps({"digest": batch["digest"], "responsibility": "확인",
                                                    "co_changes": [], "files_read_fully": batch["files"]}))
        command("check")
        command("mark", batch["id"], "merged")
        self.assertEqual(command("plan")["coverage"]["app.core"]["remaining"], 0)
        self.assertNotIn("고친 부품:", self.check(batch["files"]))
        self.touch("src/b.cs", text="revised")
        self.assertEqual(command("plan")["batches"][0]["files"], ["src/b.cs"])


class ScaffoldComponentLineTests(unittest.TestCase):
    def scaffold(self, root):
        result = subprocess.run([sys.executable, str(SCRIPTS / "create_handoff.py"), "map",
                                 "--project-root", str(root)],
                                capture_output=True, text=True, encoding="utf-8",
                                errors="replace", cwd=str(root), timeout=90)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        filename = result.stdout.split("Created handoff document: ", 1)[1].splitlines()[0]
        return result.stdout, Path(filename).read_text(encoding="utf-8")

    def test_same_second_handoffs_preserve_each_session(self):
        class FixedClock(datetime):
            @classmethod
            def now(cls, tz=None):
                return cls(2026, 12, 12, 9, 0, 0, tzinfo=tz)

        with tempfile.TemporaryDirectory() as temp, patch.object(creator, "datetime", FixedClock), \
                patch.object(creator, "refresh_anchor_index", return_value="ok"), \
                patch.object(creator, "memory_preflight", return_value="ok"):
            root = Path(temp)
            (root / ".mnemo-root").touch()
            origins = ["Claude", "Codex", "Claude again"]
            paths = [Path(creator.generate_handoff(temp, "resume", origin=origin, origin_source="test"))
                     for origin in origins]
            self.assertEqual(len(set(paths)), len(origins))
            for origin, path in zip(origins, paths):
                self.assertIn("| 요구 | " + origin + " |", path.read_text(encoding="utf-8"))

    def test_list_and_resume_use_numeric_collision_order_not_last_edit(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / ".mnemo-root").touch()
            folder = root / "docs" / "handoffs"
            folder.mkdir(parents=True)
            stem = "2026-12-12-090000-resume"
            names = [f"{stem}-10.md", f"{stem}-9.md", f"{stem}-2.md", f"{stem}.md"]
            for name in reversed(names):
                (folder / name).write_text(f"# Handoff: {name}", encoding="utf-8")
            os.utime(folder / names[0], (1_700_000_000, 1_700_000_000))
            (folder / names[-1]).write_text("# Handoff: edited later", encoding="utf-8")
            for find in (creator.find_previous_handoffs, listing.list_handoffs):
                self.assertEqual([h["filename"] for h in find(temp)], names)
            self.assertEqual(creator.get_previous_handoff_info(temp)["filename"], names[0])
            previous = names[2]
            result = subprocess.run([sys.executable, "-B", str(SCRIPTS / "create_handoff.py"),
                                     "continued", "--continues-from", previous],
                                    cwd=root, capture_output=True, text=True, encoding="utf-8", timeout=90)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            doc = Path(result.stdout.split("Created handoff document: ", 1)[1].splitlines()[0])
            link = f"[{previous}](./{previous})"
            self.assertIn(f"**Continues from**: {link}", doc.read_text(encoding="utf-8"))
            self.assertTrue((doc.parent / previous).is_file())

    def test_line_appears_only_for_projects_with_a_map(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / ".mnemo-root").touch()
            (root / "memory" / "architecture").mkdir(parents=True)
            _, text = self.scaffold(root)
            self.assertNotIn("Component map", text)
            self.assertFalse((root / "codemap").exists())

            # TermSnap 코드맵은 있는데 지도가 없는 프로젝트 — 작성 알림 한 줄.
            (root / "codemap" / "components").mkdir(parents=True)
            (root / creator.COMPONENT_OWNERS).write_text(json.dumps({
                "format": "termsnap-component-owners/1", "mapExists": False,
                "status": {"sourceFiles": 12}, "owners": {}, "uncovered": []}), encoding="utf-8")
            stdout, text = self.scaffold(root)
            self.assertIn("- Component map: NONE — 지도 없음(소스 12개", text)
            self.assertFalse((root / "codemap/atlas").exists())
            self.assertIn("[Mnemo] 부품 지도: NONE", stdout)
            (root / creator.COMPONENT_OWNERS).unlink()

            (root / creator.COMPONENT_MAP).write_text("{}", encoding="utf-8")
            stdout, text = self.scaffold(root)
            self.assertIn("- Component map: NOT RUN — owners.json 없음", text)
            self.assertIn("[Mnemo] 부품 지도: NOT RUN", stdout)
            self.assertFalse((root / "codemap/atlas").exists())
            # 줄은 Session Memory Review 안, 앵커 색인 다음에 온다.
            review = text.split("## Session Memory Review", 1)[1].split("\n## ", 1)[0]
            self.assertLess(review.index("Anchor index"), review.index("Component map"))


class ComponentLineValidatorTests(unittest.TestCase):
    OPEN = "- Component map: RAN — 이번 세션 미배정 1 (src/new.cs) · 재생성 필요 0 · 전체 미분류 3 · 지도 오류 0 — 배정 후 MCP codemap_component_map으로 검증"

    def test_unresolved_findings_warn(self):
        notes = validator.check_component_map_line(f"## Session Memory Review\n\n{self.OPEN}\n")
        self.assertEqual(len(notes), 1)
        self.assertIn("미배정 1", notes[0])
        self.assertNotIn("지도 오류", notes[0])
        stale = "- Component map: RAN — 이번 세션 미배정 0 · 재생성 필요 2 (a, b) · 산출물이 지도보다 오래됨 · 전체 미분류 0 · 지도 오류 1 — 검증"
        notes = validator.check_component_map_line(stale)
        for item in ("재생성 필요 2", "지도 오류 1", "오래됨"):
            self.assertIn(item, notes[0])

    def test_assigned_deferred_or_not_run_pass(self):
        for tail in (" → 배정함: app.core", " → 보류: 소유 부품이 아직 없음"):
            self.assertEqual(validator.check_component_map_line(self.OPEN + tail), [])
        self.assertEqual(validator.check_component_map_line(self.OPEN + "\n  → 배정함: app.core\n"), [])
        self.assertEqual(validator.check_component_map_line(
            self.OPEN + " → 배정함: app.core; 검증 NOT RUN — MCP 없음"), [])
        self.assertEqual(validator.check_component_map_line(
            "- Component map: NOT RUN — owners.json 없음(TermSnap 구버전 또는 생성 전)"), [])

    def test_ok_or_absent_line_is_quiet(self):
        self.assertEqual(validator.check_component_map_line(
            "- Component map: RAN — OK(이번 세션 소스 2개 모두 배정 · 지도 오류 0 · 전체 미분류 5)"), [])
        self.assertEqual(validator.check_component_map_line("## Session Memory Review\n- Anchor index: RAN\n"), [])

    def test_missing_map_asks_to_start_only_when_the_session_changed_files(self):
        with tempfile.TemporaryDirectory() as temp:
            owners = Path(temp) / "owners.json"
            owners.write_text(json.dumps({"format": "termsnap-component-owners/1", "mapExists": False,
                                          "status": {"sourceFiles": 3}}), encoding="utf-8")
            idle = creator.missing_map_notice(owners, [])
            worked = creator.missing_map_notice(owners, ["src/a.cs", "src/b.cs"])
        # 고친 파일이 없는 세션에는 내밀 일이 없다.
        self.assertEqual(validator.check_component_map_line(f"- Component map: {idle}\n"), [])
        notes = validator.check_component_map_line(f"- Component map: {worked}\n")
        self.assertEqual(len(notes), 1)
        self.assertIn("고친 파일 2", notes[0])
        for tail in (" → 시작함: app.core", " → 보류: 폴더 구조가 곧 기능 구조"):
            self.assertEqual(validator.check_component_map_line(f"- Component map: {worked}{tail}\n"), [])

    def test_touched_components_need_a_description_marker(self):
        ok = ("- Component map: RAN — OK(이번 세션 소스 2개 모두 배정 · 지도 오류 0 · 전체 미분류 5)"
              " — 고친 부품: app.core(2) — 설명이 이번 변경과 맞는지 확인")
        notes = validator.check_component_map_line(ok)
        self.assertEqual(len(notes), 1)
        self.assertIn("설명", notes[0])
        for tail in (" → 설명: app.core 보강", " → 설명: 변경 없음", " → 보류: 지도 재작성 중"):
            self.assertEqual(validator.check_component_map_line(ok + tail), [])
        # 배정과 설명은 따로 닫는다 — 배정만 적으면 설명 확인이 남는다.
        both = self.OPEN + " — 고친 부품: app.ui(1) — 설명이 이번 변경과 맞는지 확인"
        self.assertEqual(len(validator.check_component_map_line(both)), 2)
        self.assertEqual(len(validator.check_component_map_line(both + " → 배정함: app.core")), 1)
        self.assertEqual(validator.check_component_map_line(both + " → 배정함: app.core → 설명: app.ui 보강"), [])

    def test_next_bullet_is_not_a_continuation(self):
        text = self.OPEN + "\n- Memory/index updates: 배정함 없음\n"
        self.assertEqual(len(validator.check_component_map_line(text)), 1)


if __name__ == "__main__":
    unittest.main()
