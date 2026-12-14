#!/usr/bin/env python3
"""
Smart scaffold generator for handoff documents.

Creates a new handoff document with auto-detected metadata:
- Current timestamp
- Project path
- Git branch (if available)
- Recent git log
- Modified/staged files
- Handoff chain linking

Usage:
    python create_handoff.py [task-slug] [--continues-from <previous-handoff>]
    python create_handoff.py "implementing-auth"
    python create_handoff.py "auth-part-2" --continues-from 2024-01-15-auth.md
    python create_handoff.py  # auto-generates slug from timestamp
"""

import argparse
import json
import os
import tempfile
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import unquote, urlsplit
from mnemo_project_root import detect_project_root

# 설치본에는 공용 모듈이 번들된다. 소스 checkout에서만 Atlas 정본을 직접 읽는다.
if not Path(__file__).with_name("component_review.py").is_file():
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "atlas" / "scripts"))
import component_review as reviews
from component_review import CLOCK_SLACK, COMPONENT_MAP, COMPONENT_OWNERS, OWNERS_FORMAT

# Windows에서 print()가 한글을 cp949로 출력하다 깨지는 것을 방지.
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def run_cmd(cmd: list[str], cwd: str = None) -> tuple[bool, str]:
    """Run a command and return (success, output).

    UTF-8 명시: Windows에서 git 출력에 한글이 포함되면 cp949 기본 디코딩이
    실패하므로 명시적으로 utf-8 + errors='replace'로 보호한다.
    """
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            cwd=cwd,
            timeout=10
        )
        return result.returncode == 0, result.stdout.strip()
    except (subprocess.TimeoutExpired, FileNotFoundError):
        return False, ""


def get_git_info(project_path: str) -> dict:
    """Gather git information from the project."""
    info = {
        "is_git_repo": False,
        "branch": None,
        "recent_commits": [],
        "modified_files": [],
        "staged_files": [],
        "untracked_files": [],
        "added_files": [],
        "deleted_files": [],
        "renamed_files": [],
    }

    # Check if git repo
    success, _ = run_cmd(["git", "rev-parse", "--git-dir"], cwd=project_path)
    if not success:
        return info

    info["is_git_repo"] = True

    # Get current branch
    success, branch = run_cmd(["git", "branch", "--show-current"], cwd=project_path)
    if success and branch:
        info["branch"] = branch

    # Get recent commits (last 5)
    success, log = run_cmd(
        ["git", "log", "--oneline", "-5", "--no-decorate"],
        cwd=project_path
    )
    if success and log:
        info["recent_commits"] = log.split("\n")

    # 미추적 파일은 부품 지도 점검용이며 Files Modified에는 넣지 않는다.
    # -z: 한글 경로가 8진 이스케이프로 따옴표에 싸이지 않고 원문 그대로 나온다.
    success, untracked = run_cmd(
        ["git", "ls-files", "-z", "--others", "--exclude-standard"],
        cwd=project_path
    )
    if success and untracked:
        info["untracked_files"] = [p for p in untracked.split("\0") if p]

    for key, extra in (("modified_files", []), ("staged_files", ["--cached"])):
        success, status = run_cmd(
            ["git", "diff", "--name-status", "-M", "-z", "--relative", *extra],
            cwd=project_path
        )
        if not success or not status:
            continue
        # 같은 diff에서 상태와 경로를 함께 얻는다. R·C는 옛 경로와 새 경로가 연달아 온다.
        tokens = iter(status.rstrip("\0").split("\0"))
        for change in tokens:
            old = next(tokens)
            name = next(tokens) if change[0] in "RC" else old
            info[key].append(name)
            if change[0] == "R":
                info["renamed_files"].append((old, name))
            elif change[0] in "AC":
                info["added_files"].append(name)
            elif change[0] == "D":
                info["deleted_files"].append(name)
    return info


def find_previous_handoffs(project_path: str) -> list[dict]:
    """Find existing handoffs in the project."""
    from list_handoffs import scan_handoffs
    return scan_handoffs(Path(project_path) / "docs" / "handoffs")


def get_previous_handoff_info(project_path: str, continues_from: str = None) -> dict:
    """Get information about the previous handoff for chaining."""
    handoffs = find_previous_handoffs(project_path)

    if continues_from:
        # Find specific handoff
        for h in handoffs:
            if continues_from == h["filename"]:
                return {
                    "exists": True,
                    "filename": h["filename"],
                    "title": h["title"],
                }
        return {"exists": False, "filename": continues_from, "title": "Not found"}

    elif handoffs:
        from list_handoffs import resume_candidate
        # Keep the latest filename available for inspection even if no candidate is usable.
        most_recent = resume_candidate(handoffs) or handoffs[0]
        return {
            "exists": True,
            "filename": most_recent["filename"],
            "title": most_recent["title"],
            "suggested": most_recent["status"] == "Complete",
        }

    return {"exists": False}


def architecture_memory_present(root: Path) -> bool:
    """Find substantive architecture memory, including linked split entries.

    This is a presence check, not an assessment of architectural completeness.
    Never follow links outside this project's memory directory.
    """
    memory = (root / "memory").resolve()
    pending = [memory / "architecture.md", memory / "architecture" / "index.md"]
    index = root / "MEMORY.md"
    links = re.compile(r'\[([^\]]*)\]\(([^)]+)\)')

    def local_target(base: Path, target: str):
        parsed = urlsplit(target.strip().strip("<>"))
        if parsed.scheme or parsed.netloc or not parsed.path:
            return None
        candidate = (base / unquote(parsed.path)).resolve()
        if candidate.is_relative_to(memory) and candidate.suffix == ".md":
            return candidate
        return None

    if index.is_file():
        for label, target in links.findall(index.read_text(encoding="utf-8-sig")):
            if re.search(r'architecture|아키텍처|설계|구조', label + " " + target, re.I):
                candidate = local_target(root, target)
                if candidate:
                    pending.append(candidate)
    visited = set()
    while pending:
        path = pending.pop()
        if path in visited or not path.is_file() or not path.resolve().is_relative_to(memory):
            continue
        visited.add(path)
        text = path.read_text(encoding="utf-8-sig")
        for _, target in links.findall(text):
            candidate = local_target(path.parent, target)
            if candidate:
                pending.append(candidate)
        # Index tables/headings and empty hook scaffolds are not remembered decisions.
        if path.name == "index.md":
            continue
        for line in text.splitlines():
            line = line.strip()
            if not line or line.startswith(("#", "<!--", "```", "~~~")):
                continue
            if "MEMORY.md 키워드 인덱스에서 이 파일로 연결됩니다." in line:
                continue
            if re.fullmatch(r'[-*_\s]+', line):
                continue
            if re.match(r'(?:[-*>]\s*)?[`*]*(tags|date|source|status)[`*]*\s*:', line, re.I):
                continue
            if re.search(r'\bTODO\b|\[placeholder\]', line, re.I):
                continue
            if links.sub("", line).strip(" -*>"):
                return True
    return False


def origin_cell(value: str) -> str:
    """Keep explicitly supplied origin text inside one Markdown table cell."""
    return " ".join(value.split()).replace("|", "&#124;").replace("<", "&lt;").replace(">", "&gt;")


def _relativize(raw, root: Path) -> str | None:
    """기록 안의 경로를 루트 기준 상대경로로. 루트 밖이면 계보 대상이 아니므로 버린다."""
    if not raw:
        return None
    text = str(raw).replace("\\", "/").strip()
    prefix = str(root).replace("\\", "/").rstrip("/") + "/"
    if text.lower().startswith(prefix.lower()):
        text = text[len(prefix):]
    elif text.startswith("/") or re.match(r'^[A-Za-z]:/', text):
        # 같은 루트를 다른 표기로 적은 옛 기록(Windows 8.3 단축 경로, 심볼릭 링크)도 붙여야 한다.
        try:
            text = Path(raw).resolve().relative_to(root.resolve()).as_posix()
        except (ValueError, OSError):
            return None  # 루트 밖 — 계보 대상이 아니다
    # 접두어 `./`·`/`만 뗀다. lstrip("./")는 글자 집합을 지워 `.github/`를 `github/`로,
    # `../x`를 루트의 `x`로 바꿨다.
    text = re.sub(r'^(?:\.?/)+', '', text)
    if text == ".." or text.startswith("../"):
        return None  # 루트 밖
    return text or None


# 핸드오프는 한 세션의 인계다. 같은 날 다른 세션이 섞이지 않게 세션 ID로 거른다 (gotcha 091).
# `session <uuid>`(Origin 출처)와 `Session ID: <uuid>`(메타데이터) 두 표기를 받는다.
SESSION_ID = re.compile(
    r'\bsession(?:[\s_-]*id)?[\s:]+([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})', re.I)


def source_session(source: str) -> str | None:
    """출처 셀에 적은 session UUID 또는 UUID 하나만 받는다."""
    match = SESSION_ID.search(source) or SESSION_ID.fullmatch("session " + source.strip())
    return match.group(1).lower() if match else None


def observation_paths(record: dict, root: Path) -> list[str]:
    if record.get("cli") in ("codex", "antigravity", "grok"):
        names = record.get("files")
        if not isinstance(names, list):
            return []
    elif record.get("tool") in ("Edit", "Write", "NotebookEdit", "MultiEdit"):
        payload = record.get("input")
        if isinstance(payload, str):
            try:
                payload = json.loads(payload)
            except ValueError:
                return []
        if not isinstance(payload, dict):
            return []
        names = [payload.get("file_path") or payload.get("notebook_path") or payload.get("path")]
    else:
        return []
    result = []
    for name in names:
        if not isinstance(name, str):
            continue
        path = _relativize(name, root)
        if path and ".." not in path.split("/") and "\n" not in path and "\r" not in path:
            result.append(path)
    return result


def observations(root: Path, session: str | None, day: str | None = None):
    """세션을 지정하면 자정과 로그 회전을 넘어 추적한다. 시각은 프로젝트를 연 PC의 현지 시각이다."""
    memory = root / "memory"
    logs = sorted(memory.glob("*/observations.jsonl"))
    if session:
        session = session.lower()
        logs.extend(sorted(memory.glob("*/archive/observations-*.jsonl")))
    elif not day:
        day = datetime.now().date().isoformat()
    for log in logs:
        with log.open(encoding="utf-8-sig", errors="replace") as stream:
            for line in stream:
                if session and session not in line.lower():
                    continue
                try:
                    record = json.loads(line)
                    if not isinstance(record, dict):
                        continue
                    if session and str(record.get("session", "")).lower() != session:
                        continue
                    timestamp = record.get("timestamp")
                    if not isinstance(timestamp, str):
                        continue
                    if timestamp.endswith("Z"):
                        timestamp = timestamp[:-1] + "+00:00"
                    stamp = datetime.fromisoformat(timestamp)
                    if stamp.tzinfo is not None:
                        stamp = stamp.astimezone().replace(tzinfo=None)
                except (ValueError, OSError, OverflowError):
                    continue
                if day and stamp.date().isoformat() != day:
                    continue
                yield stamp, record


def observed_files(root: Path, day: str | None = None, session: str | None = None) -> list[str]:
    """같은 세션이 여러 차례 수정한 파일은 한 번만 제시한다."""
    return list(dict.fromkeys(path for _, record in observations(root, session, day)
                              for path in observation_paths(record, root)))


def anchored_entries(root: Path, files: list[str]) -> list[tuple[str, str]]:
    """이번 세션이 고친 파일을 근거로 삼는 기존 기억 항목.

    결정을 뒤집는 순간은 옛 것과 새 것을 동시에 아는 유일한 순간인데, 그때 쓰는 사람은
    이미 절반을 잊었다. 그래서 "무엇을 대체하나"를 기억해내라고 요구하는 대신 후보로 내민다.
    판정은 사람이 한다 — 이 목록은 대체를 주장하지 않는다.
    """
    if not files:
        return []
    interesting = [f for f in files if not f.startswith(("memory/", "conversations/", "docs/handoffs/"))]
    if not interesting:
        return []
    hits: list[tuple[str, str]] = []
    for entry in sorted((root / "memory").glob("*/[0-9]*.md")):
        text = entry.read_text(encoding="utf-8", errors="replace")
        matched = [f for f in interesting if f in text]
        if not matched:
            continue
        title = next((line.lstrip("# ").strip() for line in text.splitlines()
                      if line.startswith("# ")), entry.stem)
        hits.append((f"{entry.parent.name}/{entry.stem}", f"{title} — {', '.join(matched[:3])}"))
    return hits


# 기억이 있는 프로젝트에서는 아래 조건부 진단이 언제나 건너뛴다. 그러면 닥터의 점검은
# 사람이 따로 기억해서 부를 때만 도는데, 그건 오늘 우리가 실패로 측정한 규율 의존이다.
# 그래서 두 번째 방아쇠를 둔다 — 마지막 방문이 이만큼 지났으면 이번 핸드오프에 한 번 본다.
# 핸드오프는 사람이 프로젝트를 생각하고 있는 순간이라 자리가 맞고, 한 달에 한 번이면
# 백로그가 의식이 되지 않는다. 지난 방문 시각은 닥터가 차트에 남긴 것을 그대로 읽는다.
DOCTOR_VISIT_DAYS = 30
DOCTOR_CHART = "memory/.mnemo-doctor-chart.md"


def days_since_doctor_visit(root: Path):
    """차트의 마지막 방문 이후 지난 날. 차트가 없으면 None (= 한 번도 안 봄)."""
    chart = root / DOCTOR_CHART
    if not chart.is_file():
        return None
    # 형식의 주인은 mnemo_doctor.append_chart 다: `## YYYY-MM-DD HH:MM · <모드>`
    visits = re.findall(r'^##\s+(\d{4}-\d{2}-\d{2})\s', chart.read_text(encoding="utf-8", errors="replace"), re.M)
    if not visits:
        return None
    try:
        last = datetime.strptime(max(visits), "%Y-%m-%d")
    except ValueError:
        return None
    return (datetime.now() - last).days


def refresh_anchor_index(root: Path) -> str:
    """앵커 역색인을 다시 만든다.

    색인을 갱신하는 주체가 Claude의 PostToolUse 훅 하나뿐이면, 도구 단위 훅이 없는 CLI
    (Codex의 notify, 턴 단위만 받는 어댑터)에서는 색인이 영원히 낡는다. 핸드오프는 네 CLI가
    모두 지나는 자리이고 이미 파이썬이 떠 있으므로, 여기서 한 번 다시 만들면 조회가 어디서나 산다.
    실패해도 핸드오프는 계속 쓴다 — 색인은 파생물이고 없으면 조회만 못 할 뿐이다.
    """
    try:
        import build_anchor_index as anchors
    except ImportError:
        return "SKIPPED — build_anchor_index 없음"
    try:
        result = anchors.refresh_index(root, Path("memory/.mnemo-anchor-index.md"), skip_absent=True)
        if result is None:
            return "SKIPPED — 앵커를 가진 항목 없음"
        return f"RAN — 파일 {result[1]}개"
    except (OSError, UnicodeError, ValueError) as error:
        return f"ERROR — {error}"


def memory_preflight(root: Path) -> str:
    """Run Doctor when architecture memory is absent, or when the last visit is old enough."""
    overdue = days_since_doctor_visit(root)
    periodic = overdue is None or overdue >= DOCTOR_VISIT_DAYS
    try:
        if architecture_memory_present(root) and not periodic:
            return (f"SKIPPED — 아키텍처 기억 본문 확인; 마지막 닥터 방문 {overdue}일 전 "
                    f"(주기 {DOCTOR_VISIT_DAYS}일 미도래)")
        reason = ("아키텍처 기억 없음/빈 상태" if not architecture_memory_present(root)
                  else (f"마지막 닥터 방문이 {overdue}일 전" if overdue is not None else "닥터 방문 기록 없음"))
    except (OSError, UnicodeError, ValueError) as error:
        print(f"[Mnemo] ERROR: 아키텍처 기억 검사 실패: {error}")
        return "ERROR — 아키텍처 기억을 읽지 못함; 수동 진단 및 기억 보완 필요"
    script = Path(__file__).with_name("mnemo_doctor.py")
    print(f"[Mnemo] {reason} — 닥터 진단 자동 실행 (수정 없음, 이번 방문을 차트에 기록)")
    try:
        result = subprocess.run(
            # --chart: 방문을 남겨야 다음 핸드오프가 차이만 보고하고 주기 타이머가 다시 시작된다.
            [sys.executable, "-B", str(script), "--project-root", str(root), "--chart"],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=120,
        )
    except (OSError, subprocess.TimeoutExpired) as error:
        print(f"[Mnemo] NOT RUN/ERROR: {error}")
        return "ERROR — 닥터 실행 불가/시간 초과; 수동 진단 및 기억 보완 필요"
    print(result.stdout)
    if result.stderr:
        print(result.stderr, file=sys.stderr)
    if result.returncode not in (0, 1):
        return f"ERROR — 닥터 종료 코드 {result.returncode}; 수동 확인 필요"
    return (f"RAN ({reason}) — 닥터 종료 코드 {result.returncode} (진단만, 방문을 차트에 기록). "
            "작업목록은 프로젝트 전체 백로그다; 위에서부터 골라 처리하고, 무관한 날은 차트에 "
            "`- 무관: <날짜>`로 닫을 것. 종료 코드 0은 기억 보완 완료를 뜻하지 않음")


# 부품 지도(TermSnap 선택 기능). 지도는 LLM이 쓰고 TermSnap이 검증해 owners.json을 낸다.
# 코드는 "미분류다"까지만 알고 고치지 못하므로, 변경 맥락을 쥔 에이전트가 인계하는 지금 상기시킨다.
# 판정 규칙(소스 확장자·제외 폴더·glob)은 복제하지 않는다 — 두 곳에 생기면 어긋난다.
# 닥터와 섞지 않는다: 닥터는 기억 구조를 30일 주기로, 이것은 코드 구조를 세션 변경으로 본다.
# mnemo 기록과 TermSnap 산출물 — 핸드오프 세션이 늘 고치는 자리라 소스 판정에서 뺀다.
NOT_SOURCE_PREFIXES = ("memory/", "conversations/", "docs/handoffs/", "codemap/")
# 루트의 기억 인덱스도 같은 기록이다. 폴더가 아니라 접두로는 걸리지 않는다.
NOT_SOURCE_FILES = ("memory.md", ".mnemo-root")
# MCP가 없는 세션도 다음 행동을 알도록 두 경로를 함께 적는다(실전 첫 핸드오프에서 MCP만 안내해 막혔다).
REGENERATE = "MCP codemap_component_map 호출(없으면 TermSnap에서 프로젝트를 다시 열기)"


def _shown(paths: list[str], limit: int = 5) -> str:
    return ", ".join(paths[:limit]) + (f" 외 {len(paths) - limit}건" if len(paths) > limit else "")


def _is_record(key: str) -> bool:
    """casefold한 경로가 mnemo 기록·TermSnap 산출물인가."""
    return key in NOT_SOURCE_FILES or key.startswith(NOT_SOURCE_PREFIXES)


def session_files(root: Path, observed: list[str], git_info: dict) -> tuple[list[str], list[str]]:
    """관찰된 파일과 Git에만 있는 후보를 구분한다. 기억·인계·코드맵 산출물과 삭제 파일은 뺀다.

    양쪽에 있으면 관찰을 우선하고, Git 후보의 세션 소속은 추정하지 않는다.
    """
    git = (git_info.get("modified_files", []) + git_info.get("staged_files", [])
           + git_info.get("untracked_files", []) + [new for _, new in git_info.get("renamed_files", [])])
    files, extra_git, seen = [], [], set()
    for paths, target in ((observed, files), (git, extra_git)):
        for item in paths:
            path = item.replace("\\", "/")
            key = path.casefold()
            if key in seen or _is_record(key) or not reviews.safe_path(root, path).is_file():
                continue
            seen.add(key)
            target.append(path)
    return files, extra_git


def review_candidates(root: Path, names: list[str], observed: list[str],
                      owners: dict[str, str]) -> tuple[set[str], list[str]]:
    """인계 작성은 후보와 지문만 남긴다. 확인 기록은 완성된 문서에서 명시적으로 확정한다."""
    ledger = reviews.read_ledger(root)
    files = reviews.handoff_files(root, ledger, names, owners)
    observed_set = {name.replace("\\", "/") for name in observed}
    reused, rows = set(), []
    for name, (component, digest) in files.items():
        if reviews.matches(ledger.get("reviews", {}).get(name), component, digest):
            reused.add(name)
            continue
        if any(c in name + component for c in "`\r\n"):
            continue
        source = "관찰" if name in observed_set else "Git 후보"
        signature = reviews.fingerprint(name, component, digest)
        rows.append(f"- [ ] `{name}` · `{component}` ({source}) <!-- atlas:{signature} -->")
    return reused, rows


def missing_map_notice(owners_file: Path, touched: list[str], extra_git: list[str] | None = None) -> str | None:
    """지도가 없을 때, TermSnap이 "지도 없음" 스텁을 낸 프로젝트에만 작성을 알린다.

    스텁(owners.json의 mapExists=false)은 TermSnap이 부품 지도를 지원하고 이 프로젝트에 지도가 없다는
    계약상 신호다. 코드맵은 계산으로 만들지만 "어떤 파일들이 한 기능인가"는 LLM이 써야 하고, 그것을 가장
    잘 아는 것은 그 부분을 방금 고친 세션이다 — 그래서 통째 작성을 기다리지 않고 이번 세션이 다룬
    부분만으로 지도를 시작하게 한다(TermSnap은 일부만 채운 지도를 받는다. 미분류는 오류가 아니라 지표다).
    스텁이 없거나(코드맵 없음·구버전) 읽지 못하면 종전대로 줄을 생략한다 — 알림은 오류가 아니다.
    """
    try:
        contract = json.loads(owners_file.read_text(encoding="utf-8-sig"))
        if (not str(contract.get("format", "")).startswith(OWNERS_FORMAT)
                or contract.get("mapExists") is not False):
            return None
        sources = int((contract.get("status") or {}).get("sourceFiles", 0))
    except (OSError, UnicodeError, ValueError, AttributeError, TypeError):
        return None
    count = f"소스 {sources}개" if sources > 0 else "소스 수 미상"
    head = f"NONE — 지도 없음({count}, TermSnap 코드맵은 있음)"
    if not touched and not extra_git:
        return f"{head} · 이번 세션 파일 변경 없음"
    if touched:
        head += f" · 이번 세션이 고친 파일 {len(touched)} ({_shown(touched)})"
    if extra_git:
        head += f" · Git 추가 후보 {len(extra_git)}개 ({_shown(extra_git)}) [다른 세션 변경일 수 있음]"
    return f"{head} — 이번 세션 소속을 확인한 부분만 부품으로 적어 지도를 시작(references/component-map.md)"


def component_map_check(root: Path, observed: list[str], git_info: dict,
                        *, checklist: list[str] | None = None) -> str | None:
    """이번 세션 파일을 owners.json으로 판정한다. 지도도 TermSnap 스텁도 없는 프로젝트는 None(줄 생략).

    owners.json의 약속: TermSnap이 소스로 본 파일은 전부 owners나 uncovered 한쪽에 있다.
    둘 다에 없는 파일의 소스 여부는 단정하지 않는다. Git의 추가·삭제는 시각과 별개로
    배정표의 기존 경로·확장자에 근거해 재생성 후보로 알린다.
    """
    if not (root / "codemap").is_dir():
        return None
    source_map = reviews.safe_path(root, COMPONENT_MAP)
    owners_file = reviews.safe_path(root, COMPONENT_OWNERS)
    if not source_map.is_file():
        return missing_map_notice(owners_file, *session_files(root, observed, git_info))
    rerun = f"{REGENERATE} 후 다시 확인"
    if not owners_file.is_file():
        return f"NOT RUN — owners.json 없음(TermSnap 구버전 또는 생성 전); {rerun}"
    try:
        contract = json.loads(owners_file.read_text(encoding="utf-8-sig"))
    except (OSError, UnicodeError, ValueError) as error:
        return f"ERROR — owners.json을 읽지 못함({error}); {rerun}"
    try:
        generated, assignments = reviews.parse_owners(contract)
        generated += CLOCK_SLACK
        owners = {name.casefold(): name for name in assignments}
        uncovered = {str(p).replace("\\", "/").casefold() for p in contract.get("uncovered", [])}
        errors = int((contract.get("status") or {}).get("errors", 0))
    except (AttributeError, KeyError, TypeError, ValueError):
        return f"NOT RUN — owners.json 형식이 다름({OWNERS_FORMAT}* 아님); {rerun}"

    def newer(path: Path) -> bool:
        return datetime.fromtimestamp(path.stat().st_mtime, timezone.utc) > generated

    if contract.get("mapExists") is False:
        # 지도 없이 만든 스텁이라 owners가 비어 있다 — 파일별 판정은 모두 미배정으로 틀리게 나온다.
        return f"RAN — 산출물이 지도보다 오래됨(지도 없이 만든 스텁) — {rerun}"
    stale = newer(source_map)

    observed_paths, extra_git = session_files(root, observed, git_info)
    candidates = observed_paths + extra_git
    renamed_from = {}
    for old, new in git_info.get("renamed_files", []):
        renamed_from[new.replace("\\", "/").casefold()] = old.replace("\\", "/").casefold()

    known = owners.keys() | uncovered
    known_tops = {p.split("/", 1)[0] if "/" in p else "" for p in known}
    known_suffixes = {Path(p).suffix for p in known}
    # 루트의 README.md 하나만으로 새 폴더의 모든 문서를 소스 후보로 보지 않는다.
    nested_suffixes = {Path(p).suffix for p in known if "/" in p}
    added = {p.replace("\\", "/").casefold()
             for p in git_info.get("added_files", []) + git_info.get("untracked_files", [])}
    unassigned, regenerate, assigned = [], [], []
    for path in candidates:
        key = path.casefold()
        top = key.split("/", 1)[0] if "/" in key else ""
        suffix = Path(key).suffix
        if key in owners:
            assigned.append(owners[key])
        elif key in uncovered:
            unassigned.append(path)
        elif renamed_from.get(key) in known:
            regenerate.append(path)  # git mv는 mtime을 보존하므로 옛 경로가 소스였는지로 판정한다
        elif key in added and suffix and suffix in known_suffixes and (top in known_tops or suffix in nested_suffixes):
            regenerate.append(f"Git 추가 후보 {path}")
        elif top in known_tops and suffix in known_suffixes and newer(root / path):
            regenerate.append(path)
    # 같은 경로를 삭제 후 다시 만든 경우에는 현재 파일의 배정만 확인한다.
    for path in dict.fromkeys(git_info.get("deleted_files", [])):
        key = path.replace("\\", "/").casefold()
        if key in known and not _is_record(key) and not reviews.safe_path(root, path).is_file():
            regenerate.append(f"Git 삭제 {path}")

    # 배정만으로는 지도가 얕아진다 — 설명은 그 부품을 방금 고친 세션이 가장 잘 쓴다.
    # 이번 세션이 고친 파일의 주인 부품을 내밀어, 인계할 때 설명을 확인·보강하게 한다.
    touched, reused, note = {}, set(), ""
    if assigned and not stale and not errors:
        try:
            reused, rows = review_candidates(root, assigned, observed, assignments)
            if checklist is not None:
                checklist.extend(rows)
        except (OSError, ValueError, reviews.AtlasError) as error:
            note = f" [부품 검증 기록 NOT RUN — {error}]"
    for path in assigned:
        if path not in reused:
            component = assignments[path]
            touched[component] = touched.get(component, 0) + 1
    ranked = [f"{name}({count})" for name, count in sorted(touched.items(), key=lambda kv: (-kv[1], kv[0]))]
    review = f" — 고친 부품: {_shown(ranked)} — 설명이 이번 변경과 맞는지 확인" if ranked else ""

    if reused:
        note += f" [이미 확인한 파일 {len(reused)}개]"
    if extra_git:
        note += f" [Git 추가 후보 {len(extra_git)}개 — 다른 세션 변경일 수 있음]"
    if not (unassigned or regenerate or stale or errors):
        changed = len(assigned)
        scope = f"이번 세션 소스 {changed}개 모두 배정" if changed else "이번 세션 소스 변경 없음"
        return f"RAN — OK({scope} · 지도 오류 0 · 전체 미분류 {len(uncovered)}){review}{note}"
    parts = [f"이번 세션 미배정 {len(unassigned)}" + (f" ({_shown(unassigned)})" if unassigned else ""),
             f"재생성 필요 {len(regenerate)}" + (f" ({_shown(regenerate)})" if regenerate else "")]
    if stale:
        parts.append("산출물이 지도보다 오래됨")
    parts += [f"전체 미분류 {len(uncovered)}", f"지도 오류 {errors}"]
    return f"RAN — {' · '.join(parts)} — 배정 후 MCP codemap_component_map으로 검증{review}{note}"


def publish_handoff(filepath: Path, content: str) -> Path:
    """Publish a complete scaffold without overwriting another CLI's file."""
    staged = tempfile.NamedTemporaryFile(
        mode="w", encoding="utf-8", dir=filepath.parent, prefix=".mnemo-handoff-", suffix=".tmp", delete=False
    )
    temporary = Path(staged.name)
    try:
        with staged:
            staged.write(content)
            staged.flush()
            os.fsync(staged.fileno())
        target = filepath
        number = 1
        while True:
            try:
                # Windows rename and POSIX link both fail if target already exists.
                if os.name == "nt":
                    os.rename(temporary, target)
                else:
                    os.link(temporary, target)
                return target
            except FileExistsError:
                number += 1
                target = filepath.with_name(f"{filepath.stem}-{number}.md")
    finally:
        temporary.unlink(missing_ok=True)


def generate_handoff(
    project_path: str,
    slug: str = None,
    continues_from: str = None,
    *, explicit: bool = False, origin: str | None = None, origin_source: str | None = None,
) -> str:
    """Generate a handoff document with pre-filled metadata."""

    if (origin is None) != (origin_source is None):
        raise ValueError("--origin and --origin-source must be provided together")
    if origin is not None and (not origin.strip() or not origin_source.strip()):
        raise ValueError("--origin and --origin-source must not be empty")
    project_root = detect_project_root(Path(project_path), explicit=explicit)
    if not project_root.is_dir():
        raise ValueError(f"project directory does not exist: {project_root}")
    project_path = str(project_root)

    # Generate timestamp and filename
    now = datetime.now()
    timestamp = now.strftime("%Y-%m-%d %H:%M:%S")
    file_timestamp = now.strftime("%Y-%m-%d-%H%M%S")

    if not slug:
        slug = "handoff"

    # Sanitize slug
    slug = slug.lower().replace(" ", "-").replace("_", "-")
    slug = "".join(c for c in slug if c.isalnum() or c == "-")

    filename = f"{file_timestamp}-{slug}.md"

    prev_handoff = get_previous_handoff_info(project_path, continues_from) if continues_from else {}
    if continues_from and not prev_handoff["exists"]:
        raise ValueError(f"Previous handoff not found. Use the exact filename: {continues_from}")

    # Create handoffs directory
    handoffs_dir = Path(project_path) / "docs" / "handoffs"
    handoffs_dir.mkdir(parents=True, exist_ok=True)
    (project_root / ".mnemo-root").touch(exist_ok=True)

    anchor_check = refresh_anchor_index(project_root)
    memory_check = memory_preflight(project_root)

    filepath = handoffs_dir / filename

    # Gather git info
    git_info = get_git_info(project_path)

    # Build pre-filled sections
    branch_line = git_info["branch"] if git_info["branch"] else "[not a git repo or detached HEAD]"

    # Recent commits section
    if git_info["recent_commits"]:
        commits_section = "\n".join(f"  - {c}" for c in git_info["recent_commits"])
    else:
        commits_section = "  - [no recent commits or not a git repo]"

    # Modified files section
    # git과 관찰 로그를 합친다. git이 없는 프로젝트에서는 관찰이 유일한 근거이고,
    # git이 있어도 커밋 전 편집은 관찰에만 남는다.
    # 출처에 세션 ID가 있으면 그 세션의 관찰만 모은다. 없으면 오늘 전체(다른 세션이 섞일 수 있다).
    session = source_session(origin_source or "")
    observed = observed_files(project_root, session=session)
    all_modified = sorted(set(git_info["modified_files"] + git_info["staged_files"]) | set(observed))

    # 부품 지도가 있거나 TermSnap이 "지도 없음" 스텁을 낸 프로젝트만 줄을 둔다 —
    # 코드맵을 쓰지 않는 프로젝트의 핸드오프는 늘리지 않는다.
    checklist = []
    try:
        component_check = component_map_check(project_root, observed, git_info, checklist=checklist)
    except (OSError, UnicodeError, ValueError, reviews.AtlasError) as error:
        component_check = f"ERROR — {error}; 수동 확인 필요"
    component_line = ""
    if component_check:
        print(f"[Mnemo] 부품 지도: {component_check}")
        component_line = f"\n- Component map: {component_check}"
        if checklist:
            component_line += ("\n- 이번 세션에서 파일 전체와 부품 설명을 확인한 항목만 [x]로 표시하고 "
                               "`validate_handoff.py <파일> --record-reviews`로 기록한다.\n" + "\n".join(checklist))
    if all_modified:
        modified_section = "\n".join(f"| {f} | [describe changes] | [why changed] |" for f in all_modified[:10])
        if len(all_modified) > 10:
            modified_section += f"\n| ... and {len(all_modified) - 10} more files | | |"
        if observed:
            scope = f"세션 {session[:8]}" if session else "오늘 전체 세션"
            modified_section += f"\n\n<!-- 관찰 로그에서 {len(observed)}개 자동 수집 ({scope} 편집·생성) -->"
    else:
        modified_section = "| [no modified files detected] | | |"

    # 대체 후보 — 이번에 고친 파일을 근거로 삼는 기존 항목. 판정은 사람이 한다.
    candidates = anchored_entries(project_root, all_modified)
    if candidates:
        listed = "\n".join(f"> - `[[{stem.split('/')[-1]}]]` ({stem.split('/')[0]}) — {why}"
                           for stem, why in candidates[:8])
        supersede_note = f"""
> **이번에 고친 파일을 근거로 삼는 기존 항목입니다.** 뒤집은 것이 있으면 위 표의 `대체 대상`에
> 적고, 그 기억 항목에 `SUPERSEDED`·`superseded-by`·바꾼 이유를 남기세요. 무관하면 그대로 둡니다.
>
{listed}
"""
    else:
        supersede_note = ""

    # Origin section — 이어받는 세션은 출처를 선행 핸드오프로 미리 채운다.
    # 최초 요구는 한 번만 적고, 이후 세션은 그 링크를 따라가면 되게 한다.
    if origin is not None:
        origin_requirement = origin_cell(origin)
        origin_source = origin_cell(origin_source)
    elif prev_handoff.get("exists"):
        origin_requirement = "[TODO: 요청받은 것 — 현재 세션에서 확인]"
        origin_source = (f"[{prev_handoff['filename']}](./{prev_handoff['filename']}) 에서 이어짐 "
                         f"— 최초 요구가 거기에 없으면 그 핸드오프의 Origin을 따라 올라갈 것")
    else:
        origin_requirement = "[TODO: 요청받은 것 — 현재 세션에서 확인]"
        origin_source = "[TODO: 사용자 요청 / 이슈 / spec·설계 문서 경로]"
    # 일별 대화에는 세션 경계가 없어 최초 요구를 추측하지 않는다.
    origin_section = f"""## Origin

기능을 구현·변경한 세션은 채운다. 탐색·문서·설정만 한 세션은 각 칸을 `N/A — <이유>`로 둔다.

| 항목 | 내용 |
|------|------|
| 요구 | {origin_requirement} |
| 출처 | {origin_source} |
| 해결할 문제 | [TODO: 이 요구가 없애려는 불편·위험. "왜 지금인가"] |"""

    # Handoff chain section
    if prev_handoff.get("exists"):
        chain_section = f"""## Handoff Chain

- **Continues from**: [{prev_handoff['filename']}](./{prev_handoff['filename']})
  - Previous title: {prev_handoff.get('title', 'Unknown')}
- **Supersedes**: [list any older handoffs this replaces, or "None"]

> Review the previous handoff for full context before filling this one."""
    else:
        chain_section = """## Handoff Chain

- **Continues from**: None (fresh start)
- **Supersedes**: None

> This is the first handoff for this task."""

    # Project:에는 절대경로가 아니라 폴더 이름만 적는다. 다른 컴퓨터·다른 드라이브에서 열어도
    # 같은 프로젝트임을 알 수 있고, 루트 판별은 항상 핸드오프 파일 위치(docs/handoffs/)로 한다.
    # Generate the document
    content = f"""# Handoff: [TASK_TITLE - replace this]

## Session Metadata
- Created: {timestamp}
- Project: {project_root.name}
- Branch: {branch_line}
- Session duration: [estimate how long you worked]

### Recent Commits (for context)
{commits_section}

{chain_section}

{origin_section}

## Current State Summary

[TODO: Write one paragraph describing what was being worked on, current status, and where things left off]

## Session Memory Review

- Architecture preflight: {memory_check}
- Anchor index: {anchor_check} — 파일에서 결정으로 되짚는 역색인 (build_anchor_index.py --file <경로>){component_line}
- Memory/index updates: [TODO: 실제 갱신한 기억·인덱스 링크 또는 변경 불필요 근거]
- Retrieval verification: [TODO: 기록한 검색어로 MEMORY.md → 해당 항목을 다시 찾은 결과]
- Observations: [TODO: 세션 ID·시작 시각으로 한정한 정제 결과; 기존 백로그 제외]

## Feature/Flow/Decision Snapshot

This is the session's implemented-feature map. Always fill **Implemented Features** and **Feature Boundary**. **Composition/Flow diagrams are required only for feature-bearing sessions** — a session that implemented or changed a feature. For non-feature handoffs (docs/config/refactor/exploration only), set Implemented Features to a single `none — <reason>` row and replace each diagram body with `N/A — <reason>` (or omit the diagram subsections); forcing a diagram on a typo fix is ceremony, not signal. If TermSnap CodeMap/Wiki/Report exists, link it as supporting evidence; do not treat this section as a replacement for CodeMap.

### Implemented Features

| Feature/Change | Visible Behavior | Entry Point | Implementation Anchors | Verification |
|----------------|------------------|-------------|------------------------|--------------|
| [TODO: Feature or change name] | [TODO: What user/agent can now do or observe] | [TODO: UI/API/command/hook/file] | [TODO: files/classes/methods] | [검증함: 근거 / NOT RUN: 이유 / 기록 없음] (구현·QA 인계 시 계획·장부·QA 원본과 결과 경로, 관련 AC·시나리오 ID) |

### Feature Boundary

| Feature/Area | Does | Does Not Do | Source of Truth |
|--------------|------|-------------|-----------------|
| [TODO: Feature or area name] | [TODO: Responsibility] | [TODO: Non-goal/boundary] | [TODO: code/doc/spec path] |

### Menu / Screen Map

UI/메뉴가 있는 프로젝트만 작성 (CLI/library/backend-only는 `N/A` 또는 생략). 행 단위는 화면(screen/view), 메뉴는 그룹 컬럼.

| Menu | Screen / View | Features on this screen | Route/Path | Status |
|------|---------------|-------------------------|------------|--------|
| [TODO: menu group — or N/A if no UI] | [TODO: screen/view name] | [TODO: feature A, B, C] | [TODO: /route] | [TODO: done / partial / planned] |

### Composition Diagram

```mermaid
flowchart TB
    Actor[TODO: User / Agent] --> Entry[TODO: Entry point]
    Entry --> Feature[TODO: Implemented feature]
    Feature --> Module[TODO: Module / service / component]
    Module --> State[TODO: State / storage / generated artifact]
    Feature --> Surface[TODO: UI / report / API / handoff surface]
```

### Flow Diagram

```mermaid
flowchart LR
    Input[TODO: Input / trigger] --> Process[TODO: Processing]
    Process --> Store[TODO: State / storage]
    Store --> Surface[TODO: UI / report / API surface]
```

### Decision Records

| Decision | Options Considered | Rationale | Record/Follow-up |
|----------|--------------------|-----------|------------------|
| [TODO: Decision] | [TODO: A / B / C] | [TODO: why] | [TODO: ADR/doc path or follow-up] |

## Codebase Understanding

### Architecture Overview

[TODO: Document key architectural insights discovered during this session]

### Critical Files

| File | Purpose | Relevance |
|------|---------|-----------|
| [TODO: Add critical files] | | |

### Key Patterns Discovered

[TODO: Document important patterns, conventions, or idioms found in this codebase]

## Work Completed

### Tasks Finished

- [ ] [TODO: List completed tasks]

### Files Modified

| File | Changes | Rationale |
|------|---------|-----------|
{modified_section}

### Decisions Made

`대체 대상`은 이 결정이 뒤집은 기존 기억 항목이다. 없으면 `none`. 있으면 그 항목에도
`SUPERSEDED`·`superseded-by`·바꾼 이유를 남긴다 — 옛 것과 새 것을 동시에 아는 순간은 지금뿐이다.

| Decision | Options Considered | Rationale | 대체 대상 |
|----------|-------------------|-----------|-----------|
| [TODO: Document key decisions] | [TODO: 탈락 대안과 그 논거 — 없으면 none] | | [none 또는 [[NNN-slug]]] |
{supersede_note}

## Pending Work

### Immediate Next Steps

1. [TODO: Most critical next action]
2. [TODO: Second priority]
3. [TODO: Third priority]

### Blockers/Open Questions

- [ ] [TODO: List any blockers or open questions]

### Deferred Items

- [TODO: Items deferred and why]

## Context for Resuming Agent

### Important Context

[TODO: This is the MOST IMPORTANT section - write critical information the next agent MUST know]

### Assumptions Made

- [TODO: List assumptions made during this session]

### Potential Gotchas

- [TODO: Document things that might trip up a new agent]

## Environment State

### Tools/Services Used

- [TODO: List relevant tools and their configuration]

### Active Processes

- [TODO: Note any running processes, servers, etc.]

### Environment Variables

- [TODO: List relevant env var NAMES only - NEVER include actual values/secrets]

## Related Resources

- [TODO: Add links to relevant docs and files]

---

**Security Reminder**: Before finalizing, run `validate_handoff.py` to check for accidental secret exposure.
"""

    return str(publish_handoff(filepath, content))


def main():
    parser = argparse.ArgumentParser(
        description="Create a new handoff document with smart scaffolding"
    )
    parser.add_argument(
        "slug",
        nargs="?",
        default=None,
        help="Short identifier for the handoff (e.g., 'implementing-auth')"
    )
    parser.add_argument(
        "--continues-from",
        dest="continues_from",
        help="Filename of previous handoff this continues from"
    )

    parser.add_argument("--project-root", type=Path, help="Explicit project workspace (required to initialize a non-Git project)")
    parser.add_argument("--origin", help="User request confirmed in the current session (paired with --origin-source)")
    parser.add_argument("--origin-source", help="Evidence for the request: session ID, issue, or specification")
    args = parser.parse_args()

    try:
        project_path = str(detect_project_root(args.project_root or Path.cwd(), explicit=args.project_root is not None))
    except ValueError as error:
        parser.error(str(error))

    # Check for existing handoffs to suggest chaining
    if not args.continues_from:
        prev_handoffs = find_previous_handoffs(project_path)
        if prev_handoffs:
            print(f"Found {len(prev_handoffs)} existing handoff(s).")
            from list_handoffs import print_resume_candidate
            print_resume_candidate(prev_handoffs)
            print(f"Use --continues-from <filename> to link handoffs.\n")

    # Generate handoff
    try:
        filepath = generate_handoff(project_path, args.slug, args.continues_from, explicit=args.project_root is not None,
                                    origin=args.origin, origin_source=args.origin_source)
    except ValueError as error:
        parser.error(str(error))

    print(f"Created handoff document: {filepath}")
    print(f"\nNext steps:")
    print(f"1. Open {filepath}")
    print(f"2. Replace [TODO: ...] placeholders with actual content")
    print(f"3. Focus especially on 'Origin', 'Feature/Flow/Decision Snapshot', 'Important Context', and 'Immediate Next Steps'")
    print(f'4. Run: python validate_handoff.py "{filepath}"')
    if "<!-- atlas:" in Path(filepath).read_text(encoding="utf-8"):
        print("   부품 설명 확인 항목을 [x]로 표시한 경우 --record-reviews 추가")
    print(f"   (Checks for completeness and accidental secrets)")

    return filepath


if __name__ == "__main__":
    main()
