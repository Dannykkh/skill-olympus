#!/usr/bin/env python3
"""
Check staleness of a handoff document compared to current project state.

Analyzes:
- Time since handoff was created
- Git commits since handoff
- Files that changed since handoff
- Branch divergence
- Modified files status

Usage:
    python check_staleness.py <handoff-file>
    python check_staleness.py docs/handoffs/2024-01-15-143022-auth.md
"""

import os
import re
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from list_handoffs import completion_status, created_at, ordered_handoff_files
from mnemo_markdown import without_fences
from mnemo_project_root import detect_project_root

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


def parse_handoff_metadata(filepath: str) -> dict:
    """Extract metadata from a handoff file."""
    # UTF-8 명시: Windows cp949 fallback 방지
    content = Path(filepath).read_text(encoding="utf-8")
    metadata = {
        "created": created_at(content),
        "status": completion_status(content),
        "branch": None,
        "project_path": None,
        "modified_files": [],
    }

    # Parse Branch
    match = re.search(r'Branch:\s*(\S+)', content)
    if match:
        branch = match.group(1)
        if branch and not branch.startswith('['):
            metadata["branch"] = branch

    # Parse Project path
    match = re.search(r'Project:\s*(.+?)(?:\n|$)', content)
    if match:
        metadata["project_path"] = match.group(1).strip()

    metadata["modified_files"] = referenced_table_files(content)

    return metadata


def referenced_table_files(content: str) -> list[str]:
    """Read file columns, retaining nested paths from older unnamed tables."""
    files: dict[str, None] = {}
    file_column = None
    for line in without_fences(content).splitlines():
        if not line.lstrip().startswith('|'):
            file_column = None
            continue
        cells = [cell.strip() for cell in line.strip().strip('|').split('|')]
        header = next((i for i, c in enumerate(cells) if c.casefold() in {'file', 'path', '파일', '경로'}), None)
        if header is not None:
            file_column = header
            continue
        for i, cell in enumerate(cells):
            if file_column is not None and i != file_column:
                continue
            # Older tables group several files or annotate a quoted file with prose.
            paths = re.findall(r'`([^`]+)`', cell) or re.split(r',\s+|\s+/\s+', cell)
            for raw in paths:
                path = raw.strip().replace('\\', '/')
                if i != file_column and '/' not in path:
                    continue
                if '..' in path.split('/') or not re.fullmatch(r'(?:[\w.@+() -]+/)*[\w.@+() -]*\.[\w-]+', path):
                    continue
                files[path] = None
    return list(files)


def resolve_project_path(handoff: Path, declared: str | None) -> str:
    """핸드오프는 항상 <root>/docs/handoffs/ 아래에 만들어지므로 파일 위치가 루트의 근거다.

    헤더의 Project:는 폴더 이름만 담아(다른 컴퓨터에서도 유효) 루트 판별에 쓰지 않는다.
    옛 형식의 절대경로는 파일이 docs/handoffs/ 밖에 있을 때만 호환용으로 본다.
    """
    resolved = handoff.resolve()
    if resolved.parent.name == "handoffs" and resolved.parent.parent.name == "docs":
        return str(resolved.parent.parent.parent)
    if declared and Path(declared).is_absolute() and Path(declared).is_dir():
        return declared
    return str(resolved.parent)


def get_commits_since(timestamp: datetime, project_path: str) -> list[str]:
    """Get list of commits since a given timestamp."""
    if not timestamp:
        return []

    iso_time = timestamp.strftime("%Y-%m-%dT%H:%M:%S")
    success, output = run_cmd(
        ["git", "log", f"--since={iso_time}", "--oneline", "--no-decorate"],
        cwd=project_path
    )

    if success and output:
        return output.split("\n")
    return []


def get_current_branch(project_path: str) -> str | None:
    """Get current git branch."""
    success, branch = run_cmd(
        ["git", "branch", "--show-current"],
        cwd=project_path
    )
    return branch if success else None


def get_changed_files_since(timestamp: datetime, project_path: str) -> list[str]:
    """Get files that changed since timestamp."""
    if not timestamp:
        return []

    iso_time = timestamp.strftime("%Y-%m-%dT%H:%M:%S")
    success, output = run_cmd(
        ["git", "diff", "--name-only", "-z", "HEAD"],
        cwd=project_path
    )
    files = set(output.split('\0')) if success else set()
    success, output = run_cmd(
        ["git", "log", f"--since={iso_time}", "--name-only", "-z", "--format="],
        cwd=project_path
    )
    if success:
        files.update(output.split('\0'))
    files.discard('')
    return sorted(files)


def check_files_exist(files: list[str], project_path: str) -> tuple[list[str], list[str]]:
    """Check which files from handoff still exist."""
    existing = []
    missing = []

    for f in files:
        full_path = Path(project_path) / f
        if full_path.exists():
            existing.append(f)
        else:
            missing.append(f)

    return existing, missing


def calculate_staleness_level(
    days_old: float,
    commits_since: int,
    files_changed: int,
    branch_matches: bool,
    files_missing: int
) -> tuple[str, str, list[str]]:
    """Calculate staleness level and provide recommendations.

    Staleness scoring rationale:
    - Each factor adds 1-3 points based on severity
    - Thresholds based on typical development patterns:
      - Age: 1 day (active work), 7 days (sprint), 30 days (stale)
      - Commits: 5 (minor changes), 20 (feature work), 50 (major changes)
      - Files: 5 (localized), 20 (widespread changes)
    - Final score: 0=FRESH, 1-2=SLIGHTLY_STALE, 3-4=STALE, 5+=VERY_STALE
    """
    issues = []

    # Scoring
    staleness_score = 0

    # Age thresholds: 1 day = active, 7 days = sprint boundary, 30 days = likely stale
    if days_old > 30:
        staleness_score += 3  # Over a month: high risk of outdated context
        issues.append(f"Handoff is {int(days_old)} days old")
    elif days_old > 7:
        staleness_score += 2  # Over a week: moderate staleness
        issues.append(f"Handoff is {int(days_old)} days old")
    elif days_old > 1:
        staleness_score += 1  # Over a day: minor staleness

    # Commit thresholds: 5 = routine, 20 = feature work, 50 = major development
    if commits_since > 50:
        staleness_score += 3  # Major changes likely invalidate handoff context
        issues.append(f"{commits_since} commits since handoff - significant changes")
    elif commits_since > 20:
        staleness_score += 2  # Substantial work done since handoff
        issues.append(f"{commits_since} commits since handoff")
    elif commits_since > 5:
        staleness_score += 1  # Some changes, worth reviewing

    # Branch mismatch: likely working on different feature/context
    if not branch_matches:
        staleness_score += 2  # Different branch = different context
        issues.append("Current branch differs from handoff branch")

    # Missing files: 5+ suggests significant restructuring
    if files_missing > 5:
        staleness_score += 2  # Many refs broken = codebase restructured
        issues.append(f"{files_missing} referenced files no longer exist")
    elif files_missing > 0:
        staleness_score += 1  # Some refs broken
        issues.append(f"{files_missing} referenced file(s) missing")

    # Changed files: 5 = localized, 20 = widespread
    if files_changed > 20:
        staleness_score += 2  # Widespread changes affect handoff relevance
        issues.append(f"{files_changed} files changed since handoff")
    elif files_changed > 5:
        staleness_score += 1  # Some files changed

    # Staleness levels: 0=fresh, 1-2=slight, 3-4=stale, 5+=very stale
    if staleness_score == 0:
        level = "FRESH"
        recommendation = "Minimal staleness signals. Verify current files and unfinished work before resuming."
    elif staleness_score <= 2:
        level = "SLIGHTLY_STALE"
        recommendation = "Review changes and unfinished work before continuing"
    elif staleness_score <= 4:
        level = "STALE"
        recommendation = "Proceed with caution - significant changes may affect context"
    else:
        level = "VERY_STALE"
        recommendation = "Consider creating new handoff - too many changes since original"

    return level, recommendation, issues


def check_staleness(handoff_path: str) -> dict:
    """Run staleness check on a handoff file."""
    path = Path(handoff_path)

    if not path.exists():
        return {"error": f"Handoff file not found: {handoff_path}"}

    # Parse handoff
    try:
        metadata = parse_handoff_metadata(handoff_path)
    except (OSError, UnicodeError) as exc:
        return {"error": f"Unreadable handoff: {path} ({exc})", "staleness_level": "UNKNOWN"}

    # Determine project path (핸드오프 파일 위치 기준, 헤더의 Project:는 표시용)
    project_path = resolve_project_path(path, metadata.get("project_path"))

    # Check if git repo
    success, _ = run_cmd(["git", "rev-parse", "--git-dir"], cwd=project_path)
    is_git_repo = success

    result = {
        "handoff_file": str(path),
        "project_path": project_path,
        "is_git_repo": is_git_repo,
        "created": metadata["created"],
        "handoff_branch": metadata["branch"],
    }

    # Calculate age
    if metadata["created"]:
        age = datetime.now() - metadata["created"]
        result["days_old"] = age.total_seconds() / 86400
        result["hours_old"] = age.total_seconds() / 3600
    else:
        result["days_old"] = None
        result["hours_old"] = None

    if is_git_repo:
        # Git-based checks
        result["current_branch"] = get_current_branch(project_path)
        result["branch_matches"] = (
            result["current_branch"] == metadata["branch"]
            if metadata["branch"] else True
        )

        commits = get_commits_since(metadata["created"], project_path)
        result["commits_since"] = len(commits)
        result["recent_commits"] = commits[:5]  # Show first 5

        changed_files = get_changed_files_since(metadata["created"], project_path)
        result["files_changed_count"] = len(changed_files)
        result["files_changed"] = changed_files[:10]  # Show first 10

        # Check if handoff's modified files still exist
        existing, missing = check_files_exist(metadata["modified_files"], project_path)
        result["referenced_files_exist"] = len(existing)
        result["referenced_files_missing"] = missing

        # Calculate staleness
        level, recommendation, issues = calculate_staleness_level(
            result.get("days_old", 0) or 0,
            result["commits_since"],
            result["files_changed_count"],
            result["branch_matches"],
            len(missing)
        )
        result["staleness_level"] = level
        result["recommendation"] = recommendation
        result["issues"] = issues
    else:
        # Non-git checks (limited)
        result["staleness_level"] = "UNKNOWN"
        result["recommendation"] = "Not a git repo - unable to detect changes"
        result["issues"] = ["Project is not a git repository"]

    # Retain file/branch diagnostics, but never recommend resuming a partial write.
    if metadata["status"] != "Complete":
        result["staleness_level"] = "UNKNOWN"
        result["recommendation"] = "Check the handoff with validate_handoff.py and verify the creation time."
        result["issues"].insert(0, metadata["status"])
    return result


def print_report(result: dict):
    """Print staleness report."""
    if "error" in result:
        print(f"Error: {result['error']}")
        return

    print(f"\n{'='*60}")
    print(f"Handoff Staleness Report")
    print(f"{'='*60}")
    print(f"File: {result['handoff_file']}")
    print(f"Project: {result['project_path']}")

    if result["created"]:
        print(f"Created: {result['created'].strftime('%Y-%m-%d %H:%M:%S')}")
        if result["days_old"] is not None:
            if result["days_old"] < 1:
                print(f"Age: {result['hours_old']:.1f} hours")
            else:
                print(f"Age: {result['days_old']:.1f} days")

    print(f"\n{'='*60}")
    print(f"Staleness Level: {result['staleness_level']}")
    print(f"{'='*60}")
    print(f"\nRecommendation: {result['recommendation']}")

    if result.get("issues"):
        print(f"\nIssues detected:")
        for issue in result["issues"]:
            print(f"  - {issue}")

    if result.get("is_git_repo"):
        print(f"\n--- Git Status ---")
        print(f"Handoff branch: {result.get('handoff_branch', 'Unknown')}")
        print(f"Current branch: {result.get('current_branch', 'Unknown')}")
        print(f"Branch matches: {'Yes' if result.get('branch_matches') else 'No'}")
        print(f"Commits since handoff: {result.get('commits_since', 0)}")
        print(f"Files changed: {result.get('files_changed_count', 0)}")

        if result.get("recent_commits"):
            print(f"\nRecent commits:")
            for commit in result["recent_commits"][:5]:
                print(f"  {commit}")

        if result.get("referenced_files_missing"):
            print(f"\nMissing referenced files:")
            for f in result["referenced_files_missing"][:5]:
                print(f"  - {f}")

    print(f"\n{'='*60}")

    # Color-coded verdict (using text indicators)
    level = result.get("staleness_level", "UNKNOWN")
    if level == "FRESH":
        print("Verdict: [OK] Check current files before resuming")
    elif level == "SLIGHTLY_STALE":
        print("Verdict: [OK] Review changes, then resume")
    elif level == "STALE":
        print("Verdict: [CAUTION] Verify context before resuming")
    elif level == "VERY_STALE":
        print("Verdict: [WARNING] Consider creating fresh handoff")
    else:
        print("Verdict: [UNKNOWN] Manual verification needed")


def find_all_handoffs(project_path: str = None) -> list[Path]:
    """현재 프로젝트의 docs/handoffs/ 안 모든 .md 파일 (날짜 내림차순)."""
    base = detect_project_root(Path(project_path) if project_path else Path.cwd())
    handoffs_dir = base / "docs" / "handoffs"
    if not handoffs_dir.exists():
        return []
    return [path for path, _ in ordered_handoff_files(handoffs_dir)]


def print_summary_row(handoff_path: str, result: dict):
    """일괄 모드용 1줄 요약."""
    level = result.get("staleness_level", "UNKNOWN")
    icon = {
        "FRESH": "[OK]",
        "SLIGHTLY_STALE": "[OK]",
        "STALE": "[CAUTION]",
        "VERY_STALE": "[WARN]",
        "UNKNOWN": "[?]",
    }.get(level, "[?]")
    age = result.get("days_old")
    age_str = "?" if age is None else (f"{int(age)}d" if age >= 1 else "<1d")
    name = Path(handoff_path).name
    detail = ""
    if level == "UNKNOWN":
        detail = result.get("error") or ", ".join(result.get("issues", []))
    print(f"  {icon:<10} {level:<15} {age_str:>6}  {name}" + (f" — {detail}" if detail else ""))


def main():
    args = sys.argv[1:]
    use_all = (not args) or args[0] in ("--all", "-a")

    if use_all:
        # 일괄 모드: docs/handoffs/ 전체 점검
        project_path = args[1] if len(args) > 1 else None
        try:
            handoffs = find_all_handoffs(project_path)
        except ValueError as error:
            print(str(error), file=sys.stderr)
            sys.exit(2)
        if not handoffs:
            print("No handoffs found in docs/handoffs/")
            sys.exit(0)

        print(f"\nChecking staleness for {len(handoffs)} handoff(s):\n")
        print(f"  {'Status':<10} {'Level':<15} {'Age':>6}  File")
        print(f"  {'-' * 10} {'-' * 15} {'-' * 6}  {'-' * 60}")

        worst_level = "FRESH"
        level_priority = {"FRESH": 0, "SLIGHTLY_STALE": 1, "STALE": 2, "UNKNOWN": 3, "VERY_STALE": 4}

        for hf in handoffs:
            result = check_staleness(str(hf))
            print_summary_row(str(hf), result)
            level = result.get("staleness_level", "UNKNOWN")
            if level_priority.get(level, 0) > level_priority.get(worst_level, 0):
                worst_level = level

        print()
        print(f"  Worst level: {worst_level}")
        print(f"  (Run `python check_staleness.py <file>` for details on a specific handoff)")

        # exit code: 가장 심한 레벨 기준
        if worst_level in ("FRESH", "SLIGHTLY_STALE"):
            sys.exit(0)
        elif worst_level == "STALE":
            sys.exit(1)
        else:
            sys.exit(2)

    # 단일 파일 모드 (기존)
    if args[0] in ("-h", "--help"):
        print("Usage:")
        print("  python check_staleness.py                   # all handoffs (summary)")
        print("  python check_staleness.py --all             # same as above")
        print("  python check_staleness.py <handoff-file>    # detailed report for one file")
        print("Example: python check_staleness.py docs/handoffs/2024-01-15-auth.md")
        sys.exit(0)

    handoff_path = args[0]
    result = check_staleness(handoff_path)
    print_report(result)

    # Exit code based on staleness
    level = result.get("staleness_level", "UNKNOWN")
    if level in ["FRESH", "SLIGHTLY_STALE"]:
        sys.exit(0)
    elif level == "STALE":
        sys.exit(1)
    else:
        sys.exit(2)


if __name__ == "__main__":
    main()
