#!/usr/bin/env python3
"""
List available handoff documents in the current project.

Searches for handoff documents in docs/handoffs/ and displays:
- Filename with date
- Title extracted from document
- Status (if marked complete)

Usage:
    python list_handoffs.py           # List handoffs in current project
    python list_handoffs.py /path     # List handoffs in specified path
"""

import re
import sys
from datetime import datetime
from pathlib import Path
from mnemo_markdown import headings, without_fences
from mnemo_project_root import detect_project_root

# Windows에서 print()가 한글을 cp949로 출력하다 깨지는 것을 방지.
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def title_from_content(content: str) -> str:
    match = re.search(r'^#[ \t]+(?:Handoff:[ \t]*)?(.+)$', content, re.MULTILINE)
    if not match:
        return "[Unable to read title]"
    title = match.group(1).strip()
    if title.startswith("[") and title.endswith("]"):
        return "[Untitled - needs completion]"
    return title[:50] + "..." if len(title) > 50 else title


def extract_title(filepath: Path) -> str:
    try:
        return title_from_content(filepath.read_text(encoding="utf-8-sig"))
    except (OSError, UnicodeError):
        return "[Unable to read title]"


# Required sections for every handoff
REQUIRED_SECTIONS = [
    "Current State Summary",
    "Feature/Flow/Decision Snapshot",
    "Implemented Features",
    "Important Context",
    "Immediate Next Steps",
]

# Required ONLY for feature-bearing sessions (Implemented Features lists real features).
# Non-feature handoffs (docs/config/refactor/exploration) need not draw diagrams —
# forcing a composition diagram on a typo fix is ceremony, not signal.
# Origin joins this list for the same reason a diagram does: a session that builds a
# feature is the only place the requirement behind it is still known. Sessions that
# merely explore or tidy have no origin worth recording.
FEATURE_SESSION_REQUIRED_SECTIONS = [
    "Composition Diagram",
    "Origin",
]


def check_todos(content: str) -> tuple[bool, list[str]]:
    """Check for remaining TODO placeholders."""
    todos = re.findall(r'\[TODO:[^\]]*(?:\]|\Z)', content)
    return len(todos) == 0, todos


def is_feature_session(content: str) -> bool:
    """A handoff is 'feature-bearing' if its Implemented Features table lists at least
    one real feature row — not the scaffold placeholder ([...]/TODO) and not an explicit
    none/N/A. Composition/Flow diagrams are required only for feature-bearing sessions."""
    m = re.search(r'#{1,6}\s*Implemented Features', content, re.IGNORECASE)
    if not m:
        return False
    rest = content[m.end():]
    nxt = re.search(r'\n#{1,6}\s', rest)
    table = rest[:nxt.start()] if nxt else rest
    for line in table.splitlines():
        line = line.strip()
        if not line.startswith('|'):
            continue
        cells = [c.strip() for c in line.strip('|').split('|')]
        if not cells:
            continue
        first = cells[0]
        low = first.lower()
        # separator row (---, :--:) or header row
        if first and set(first) <= set('-: '):
            continue
        if low in ('feature/change', 'feature', 'feature/area', ''):
            continue
        # placeholder → not a real feature row
        if first.startswith('[') or 'todo' in low:
            continue
        # explicit none/N/A, optionally followed by a reason ("none - docs only")
        head = re.split(r'[\s\-—–:]+', low, 1)[0]
        if head in ('none', 'n/a', 'na', '없음', '해당') or low in ('-', ''):
            continue
        return True
    return False


def check_required_sections(content: str, required_sections: list) -> tuple[bool, list[str]]:
    """Check that required sections exist and have content."""
    missing = []
    outline = headings(content)
    for section in required_sections:
        for i, (start, level, title) in enumerate(outline):
            if not re.match(rf'{re.escape(section)}\b', title, re.I):
                continue
            end = next((offset for offset, depth, _ in outline[i + 1:] if depth <= level), len(content))
            section_content = content[start:end].partition('\n')[2].strip()
            # 50 chars minimum: roughly 1-2 sentences, enough to convey meaningful context
            if len(section_content) < 50 or '[TODO' in section_content:
                missing.append(f"{section} (incomplete)")
            break
        else:
            missing.append(f"{section} (missing)")

    return len(missing) == 0, missing


def handoff_structure(content: str) -> tuple[bool, list[str]]:
    """Use the same required sections in discovery, staleness checks and validation."""
    feature = is_feature_session(content)
    sections = REQUIRED_SECTIONS + (FEATURE_SESSION_REQUIRED_SECTIONS if feature else [])
    return feature, check_required_sections(content, sections)[1]


def created_at(content: str) -> datetime | None:
    # Accept legacy header fields and the generator's Session Metadata section only.
    header = re.split(r"^ {0,3}#{2,6}[ \t]+(?!Session Metadata[ \t]*$)", without_fences(content), maxsplit=1, flags=re.M | re.I)[0]
    match = re.search(r"^[ \t]*(?:-[ \t]+)?Created:[ \t]*(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})[ \t]*$", header, re.M)
    if match:
        try:
            return datetime.strptime(match.group(1), "%Y-%m-%d %H:%M:%S")
        except ValueError:
            pass
    return None


def completion_status(content: str) -> str:
    _, todos = check_todos(content)
    if todos:
        label = "In Progress" if len(todos) <= 3 else "Needs Work"
        return f"{label} ({len(todos)} TODOs)"
    _, missing = handoff_structure(content)
    if missing:
        return f"Incomplete ({missing[0]})"
    if created_at(content) is None:
        return "Unknown (missing or invalid Created)"
    return "Complete"


def check_completion_status(filepath: Path) -> str:
    try:
        return completion_status(filepath.read_text(encoding="utf-8-sig"))
    except (OSError, UnicodeError):
        return "Unreadable (check file and UTF-8 encoding)"


def parse_date_from_filename(filename: str) -> datetime | None:
    """Extract date from filename.

    지원 형식:
      - 2024-01-15-143022-slug.md  (YYYY-MM-DD-HHMMSS-slug, 정식)
      - 2024-01-15-slug.md         (YYYY-MM-DD-slug, HHMMSS 생략, 레거시)
    """
    match = re.match(r'(\d{4}-\d{2}-\d{2})(?:-(\d{6}))?', filename)
    if not match:
        return None
    try:
        date_str = match.group(1)
        time_str = match.group(2)
        if time_str:
            return datetime.strptime(f"{date_str} {time_str}", "%Y-%m-%d %H%M%S")
        # HHMMSS 없는 레거시 파일은 자정으로 간주
        return datetime.strptime(date_str, "%Y-%m-%d")
    except ValueError:
        return None


def ordered_handoff_files(directory: Path) -> list[tuple[Path, datetime | None]]:
    """같은 초·이름의 충돌 번호는 숫자 순서로 본다. 이후 문서 편집은 순서를 바꾸지 않는다."""
    def newest_first(item: tuple[Path, datetime | None]) -> tuple[datetime, str, int]:
        path, date = item
        base, _, suffix = path.stem.rpartition("-")
        if suffix.isdecimal():
            return date or datetime.min, base, int(suffix)
        return date or datetime.min, path.stem, 1

    files = [(path, parse_date_from_filename(path.name)) for path in directory.glob("*.md")]
    return sorted(files, key=newest_first, reverse=True)


def scan_handoffs(handoffs_dir: Path) -> list[dict]:
    """Use one snapshot for title and status even if the file is being edited."""
    handoffs = []
    for filepath, parsed_date in ordered_handoff_files(handoffs_dir):
        try:
            data = filepath.read_bytes()
            content = data.decode("utf-8-sig").replace("\r\n", "\n").replace("\r", "\n")
            title, status, size = title_from_content(content), completion_status(content), len(data)
        except (OSError, UnicodeError):
            title, status, size = "[Unable to read title]", "Unreadable", None
        handoffs.append({
            "path": str(filepath),
            "filename": filepath.name,
            "title": title,
            "status": status,
            "date": parsed_date,
            "size": size,
        })
    return handoffs


def list_handoffs(project_path: str) -> list[dict]:
    """List all handoff documents in a project."""
    return scan_handoffs(detect_project_root(Path(project_path)) / "docs" / "handoffs")


def resume_candidate(handoffs: list[dict]) -> dict | None:
    return next((h for h in handoffs if h["status"] == "Complete"), None)


def format_date(dt: datetime | None) -> str:
    """Format datetime for display."""
    if dt is None:
        return "Unknown date"
    return dt.strftime("%Y-%m-%d %H:%M")


def print_resume_candidate(handoffs: list[dict]) -> None:
    """A candidate only passes structural checks. Never infer task identity by date."""
    if not handoffs:
        return
    newest = handoffs[0]
    if newest["status"] != "Complete":
        print(f"Latest file needs review: {newest['filename']} ({newest['status']})")
    candidate = resume_candidate(handoffs)
    if candidate:
        print(f"Latest structurally complete candidate: {candidate['path']}")
        print("Confirm the task and current evidence before resuming. Check for work after this document.")
    else:
        print("No structurally complete candidate. Inspect the files and recover missing context before resuming.")


def main():
    # Get project path
    try:
        project_path = str(detect_project_root(Path(sys.argv[1]) if len(sys.argv) > 1 else Path.cwd()))
    except ValueError as error:
        print(str(error), file=sys.stderr)
        return 2

    handoffs = list_handoffs(project_path)

    if not handoffs:
        print(f"No handoffs found in {project_path}/docs/handoffs/")
        print("\nTo create a handoff, run: python create_handoff.py [task-slug]")
        return

    print(f"Found {len(handoffs)} handoff(s) in {project_path}/docs/handoffs/\n")
    print("-" * 80)

    for h in handoffs:
        print(f"  Date: {format_date(h['date'])}")
        print(f"  Title: {h['title']}")
        print(f"  Status: {h['status']}")
        print(f"  File: {h['filename']}")
        print("-" * 80)

    print(f"\nTo resume from a handoff, read the document and follow the resume checklist.")
    print_resume_candidate(handoffs)


if __name__ == "__main__":
    sys.exit(main())
