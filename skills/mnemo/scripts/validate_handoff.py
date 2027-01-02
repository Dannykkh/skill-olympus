#!/usr/bin/env python3
"""
Validate a handoff document for completeness and quality.

Checks:
- No TODO placeholders remaining
- Required sections present and populated
- No potential secrets detected
- Referenced files exist
- Memory entries this session touched carry their reserved tag fields (warning only)
- Component map findings were assigned or deferred (warning only)
- Quality scoring

Usage:
    python validate_handoff.py <handoff-file>
    python validate_handoff.py docs/handoffs/2024-01-15-143022-auth.md
"""

import argparse
import os
import re
import sys
from datetime import datetime, timedelta
from pathlib import Path

from check_staleness import referenced_table_files
from create_handoff import observation_paths, observations, reviews, source_session
from list_handoffs import (
    REQUIRED_SECTIONS, FEATURE_SESSION_REQUIRED_SECTIONS, check_required_sections,
    check_todos, is_feature_session, handoff_structure,
)
from mnemo_markdown import mask_fences, mask_private
from mnemo_project_root import detect_project_root

# Windows에서 print()가 한글을 cp949로 출력하다 깨지는 것을 방지.
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

# Secret detection patterns
SECRET_PATTERNS = [
    (r'["\']?[a-zA-Z_]*api[_-]?key["\']?\s*[:=]\s*["\'][^"\']{10,}["\']', "API key"),
    (r'["\']?[a-zA-Z_]*password["\']?\s*[:=]\s*["\'][^"\']+["\']', "Password"),
    (r'["\']?[a-zA-Z_]*secret["\']?\s*[:=]\s*["\'][^"\']{10,}["\']', "Secret"),
    (r'["\']?[a-zA-Z_]*token["\']?\s*[:=]\s*["\'][^"\']{20,}["\']', "Token"),
    (r'["\']?[a-zA-Z_]*private[_-]?key["\']?\s*[:=]', "Private key"),
    (r'-----BEGIN [A-Z]+ PRIVATE KEY-----', "PEM private key"),
    (r'mongodb(\+srv)?://[^/\s]+:[^@\s]+@', "MongoDB connection string with password"),
    (r'postgres://[^/\s]+:[^@\s]+@', "PostgreSQL connection string with password"),
    (r'mysql://[^/\s]+:[^@\s]+@', "MySQL connection string with password"),
    (r'Bearer\s+[a-zA-Z0-9_\-\.]+', "Bearer token"),
    (r'ghp_[a-zA-Z0-9]{36}', "GitHub personal access token"),
    (r'sk-[a-zA-Z0-9]{48}', "OpenAI API key"),
    (r'xox[baprs]-[a-zA-Z0-9-]+', "Slack token"),
]

# Recommended sections
RECOMMENDED_SECTIONS = [
    "Feature Boundary",
    "Menu / Screen Map",
    "Flow Diagram",
    "Decision Records",
    "Architecture Overview",
    "Critical Files",
    "Files Modified",
    "Decisions Made",
    "Assumptions Made",
    "Potential Gotchas",
]


def check_recommended_sections(content: str) -> list[str]:
    """Check which recommended sections are missing."""
    missing = []
    for section in RECOMMENDED_SECTIONS:
        pattern = rf'(?:^|\n)#{{1,6}}\s*{re.escape(section)}'
        if not re.search(pattern, content, re.IGNORECASE):
            missing.append(section)
    return missing


def scan_for_secrets(content: str) -> list[tuple[str, str]]:
    """Scan content for potential secrets."""
    findings = []
    for pattern, description in SECRET_PATTERNS:
        matches = re.findall(pattern, content, re.IGNORECASE)
        if matches:
            findings.append((description, f"Found {len(matches)} potential match(es)"))
    return findings


def check_file_references(content: str, base_path: str) -> tuple[list[str], list[str]]:
    """Check if referenced files exist."""
    found_files = set(referenced_table_files(content))
    # Inline code and line references also occur outside file tables.
    patterns = [
        r'`([a-zA-Z0-9_\-./]+\.[a-zA-Z]+(?::\d+)?)`',  # Inline code
        r'(?:^|\s)([a-zA-Z0-9_\-./]+\.[a-zA-Z]+:\d+)',  # With line numbers
    ]

    for pattern in patterns:
        matches = re.findall(pattern, content)
        for match in matches:
            # Remove line numbers
            filepath = match.split(':')[0]
            # Skip obvious non-files
            if filepath and not filepath.startswith('http') and '/' in filepath:
                found_files.add(filepath)

    existing = []
    missing = []

    for filepath in found_files:
        full_path = Path(base_path) / filepath
        if full_path.exists():
            existing.append(filepath)
        else:
            missing.append(filepath)

    return existing, missing


def calculate_quality_score(
    todos_clear: bool,
    required_complete: bool,
    missing_required: list,
    missing_recommended: list,
    secrets_found: list,
    files_missing: list
) -> tuple[int, str]:
    """Calculate overall quality score (0-100).

    Scoring rationale:
    - Start at 100, deduct for issues
    - TODOs remaining (-30): Indicates incomplete work, major blocker
    - Missing required sections (-10 each): Core context gaps
    - Secrets detected (-20): Security risk, must be fixed
    - Missing file refs (-5 each, max -20): Stale references
    - Missing recommended (-2 each): Nice-to-have completeness
    """
    score = 100

    # Deductions with justifications
    if not todos_clear:
        # -30: TODOs indicate unfinished work; next agent will lack critical info
        score -= 30
    if not required_complete:
        # -10 per section: Required sections are essential for handoff continuity
        score -= 10 * len(missing_required)
    if secrets_found:
        # -20: Security risk; handoffs may be shared or stored in repos
        score -= 20
    if files_missing:
        # -5 per file (max 4): Indicates stale refs; cap at -20 to avoid over-penalizing
        score -= 5 * min(len(files_missing), 4)

    # -2 per section: Recommended but not critical; minor impact on handoff quality
    score -= 2 * len(missing_recommended)

    score = max(0, score)

    # Rating thresholds based on handoff usability:
    # 90+: Comprehensive, ready to use immediately
    # 70-89: Usable with minor gaps
    # 50-69: Needs work before reliable handoff
    # <50: Too incomplete to be useful
    if score >= 90:
        rating = "Excellent"
    elif score >= 70:
        rating = "Good - Minor improvements suggested"
    elif score >= 50:
        rating = "Fair - Needs attention before handoff"
    else:
        rating = "Poor - Significant work needed"

    return score, rating


def decision_rows(content: str) -> list[dict]:
    """Decisions Made 표의 실제 행. 스캐폴드 플레이스홀더는 행이 아니다."""
    section = re.search(r'#{2,4}\s*Decisions Made\s*\n(.*?)(?=\n#{2,4}\s|\Z)', content, re.S | re.I)
    if not section:
        return []
    rows = []
    for line in section.group(1).splitlines():
        if not line.strip().startswith("|"):
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 2 or not cells[0]:
            continue
        if re.match(r'^[-: ]+$', cells[0]) or cells[0].lower() == "decision":
            continue
        # `none — 이유`도 없음이다. "None 대신 …"처럼 None으로 시작하는 결정은 센다.
        if (cells[0].startswith("[TODO")
                or re.fullmatch(r'[-—]|(?:none|n/a|없음)(?:\s*[-—–:(].*)?', cells[0], re.I)):
            continue
        rows.append({"decision": cells[0], "supersedes": cells[3] if len(cells) > 3 else ""})
    return rows


# 색인과 훅이 만든 빈 틀에는 이 줄이 없어서, 실제로 적은 기억만 걸린다.
ENTRY_DATE = re.compile(r'^[ \t]*(?:[-*][ \t]+)?`?date:`?[ \t]*(\d{4}-\d{2}-\d{2})', re.M)


def remembered_days(memory: Path):
    """기억을 남긴 날들 — 번호가 붙은 항목의 수정일과, 기억 파일에 적힌 `date:`.

    수정일은 나중에 다시 고치면 옮겨 가고, `date:`는 기존 항목을 보완해도 그대로라서 둘 다 본다.
    """
    for entry in memory.glob("*/[0-9]*.md"):
        if ".bak-" not in entry.name:
            yield datetime.fromtimestamp(entry.stat().st_mtime).date().isoformat()
    for path in memory.rglob("*.md"):
        yield from ENTRY_DATE.findall(path.read_text(encoding="utf-8", errors="replace"))


def check_decisions_reached_memory(content: str, root: Path) -> tuple[list[str], list[str]]:
    """이 세션의 결정이 기억까지 갔는가 — 이번 세션 범위의 점검.

    닥터는 프로젝트 전체 백로그를 본다. 인계하려는 사람 앞에 그것을 펼치면 읽지 않게 되고,
    핸드오프가 "기존 백로그는 처리하지 않는다"고 정한 것과도 어긋난다. 여기서 보는 것은
    이번 핸드오프가 적은 결정뿐이다: 기억으로 갔는가, 대체 대상이 실재하는가.

    핸드오프는 사건의 기록이라 곧 과거가 되고, 항목은 모든 미래 세션이 읽는 줄기다.
    결정이 핸드오프에만 남으면 다음 세션은 그것을 찾지 못한다.
    """
    problems, notes = [], []
    rows = decision_rows(content)
    if not rows:
        return problems, notes

    created = re.search(r'-\s*Created:\s*(\d{4}-\d{2}-\d{2})', content)
    day = created.group(1) if created else None

    # 대체 대상으로 적은 항목이 실재하는가 (기계적 확인)
    for row in rows:
        for stem in re.findall(r'\[\[([^\]|#]+)\]\]', row["supersedes"]):
            if not list((root / "memory").glob(f"*/{stem}.md")):
                problems.append(f"대체 대상 [[{stem}]] 을(를) memory/ 에서 찾지 못했습니다")

    # 결정을 적었는데 세션 무렵에 남긴 기억이 하나도 없다면, 그 결정은 핸드오프에만 있다.
    # 세션은 자정을 넘고 핸드오프는 만든 뒤에도 보완하므로, 만든 날이 아니라 세션이 활동한 날과 그다음 날까지 본다.
    # 활동 기록이 없으면 언제 시작했는지 몰라 전날부터 본다.
    # minimal: 같은 기간에 다른 세션이 남긴 기억도 인정한다 — 셸로 쓴 항목까지 어느 세션 것인지 알 수 있을 때 좁힌다
    if day:
        session, _ = _session_source(content)
        seen = [stamp for stamp, _ in observations(root, session)] if session else []
        made, one_day = datetime.fromisoformat(day), timedelta(days=1)
        first = (min([made, *seen]) if seen else made - one_day).date().isoformat()
        last = (max([made, *seen]) + one_day).date().isoformat()
        if not any(first <= d <= last for d in remembered_days(root / "memory")):
            notes.append(f"결정 {len(rows)}건을 적었지만 이 세션 무렵({first}~{last})에 남긴 기억이 없습니다 — "
                         "핸드오프는 이 세션과 함께 과거가 됩니다. 재사용할 결정은 memory/ 항목으로 옮기세요")
    return problems, notes


# 태그 줄 예약 필드 — 기억 항목을 건드린 응답은 그 번호를 태그 줄에 든다 (architecture 055).
# 폴더 → 예약 접두어. 콜론 형식만 예약 필드이고, 하이픈·약어는 자유 검색어로 읽힌다.
RESERVED_PREFIXES = {"architecture": "arch", "learned": "learned", "gotchas": "gotcha"}
RESERVED_FIELD = re.compile(r'\b(arch|learned|gotcha):(\d{3})\b')
LOOSE_FIELD = re.compile(r'\b(arch|learned|gotchas?|a|l|g)([-:])(\d{3})\b')
CANONICAL_PREFIX = {"arch": "arch", "a": "arch", "learned": "learned", "l": "learned",
                    "gotcha": "gotcha", "gotchas": "gotcha", "g": "gotcha"}


def _listed(items: list[str], limit: int = 8) -> str:
    shown = ", ".join(items[:limit])
    return shown + (f" 외 {len(items) - limit}건" if len(items) > limit else "")


TURN_HEADER = re.compile(r'^##\s*\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*(User|Assistant)\b')
CLOCK = re.compile(r'\b\d{1,2}:\d{2}(?::\d{2})?\b')
ENTRY_PATH = re.compile(r'^memory/(architecture|learned|gotchas)/(\d{3})-[^/]+\.md$')


def _clock(text: str) -> str:
    """"9:05" → "09:05:00". 같은 날 안에서 문자열 비교로 시각을 견준다."""
    parts = [int(p) for p in text.split(":")]
    return f"{parts[0]:02d}:{parts[1]:02d}:{parts[2] if len(parts) > 2 else 0:02d}"


def _session_source(content: str) -> tuple[str | None, str]:
    """요구나 선행 인계에 인용한 ID를 현재 세션으로 잘못 읽지 않는다."""
    origin = re.search(r'(?ms)^#{2,4}\s*Origin\b(.*?)(?=^#{1,4}\s|\Z)', content)
    source = re.search(r'(?mi)^\|\s*(?:출처|source)\s*\|\s*(.*?)\s*\|[ \t]*$',
                       origin.group(1) if origin else content)
    if source and (session := source_session(source.group(1))):
        return session, source.group(1)
    metadata = re.search(r'(?mi)^[ \t*-]*(session[\s_-]*id[ \t:]+[^\n]+)', content)
    if metadata:
        return source_session(metadata.group(1)), metadata.group(1)
    return None, ""


def _assistant_tags(conv: Path, start: datetime | None, end: datetime, turns: set[str]) -> list[str]:
    """답변 끝의 저장 표식으로 턴을 식별한다. 구형 기록은 시간 범위로 좁힌다."""
    cli = conv.stem[11:]
    prefix = "turn" if cli == "codex" else f"mnemo-{cli}-event"
    marker_pattern = re.compile(rf"<!-- {re.escape(prefix)}:([a-zA-Z0-9-]+) -->")
    tags, pending = [], []
    collect = False
    for line in conv.read_text(encoding="utf-8-sig", errors="replace").splitlines():
        header = TURN_HEADER.match(line)
        if header:
            pending.clear()
            collect = header.group(2) == "Assistant"
            if collect and start and not turns:
                stamp = datetime.fromisoformat(f"{conv.name[:10]}T{_clock(header.group(1))}")
                collect = start <= stamp <= end
            continue
        if turns and (marker := marker_pattern.fullmatch(line.strip())):
            if marker.group(1) in turns:
                tags.extend(pending)
            pending.clear()
            collect = False
        elif collect and line.lstrip().startswith("#tags:"):
            (pending if turns else tags).append(line)
    return tags


def check_tag_reserved_fields(content: str, root: Path) -> list[str]:
    """세션의 편집 기록과 답변의 예약 태그를 대조한다. 과거 응답 자체는 수정하지 않는다."""
    created = re.search(r'-\s*Created:\s*(\d{4}-\d{2}-\d{2})(?:\s+(\d{1,2}:\d{2}(?::\d{2})?))?', content)
    if not created:
        return []
    day = created.group(1)
    end = datetime.fromisoformat(f"{day}T{_clock(created.group(2)) if created.group(2) else '23:59:59'}")
    session, source = _session_source(content)
    entries, runtimes = set(), set()
    turns: dict[str, set[str]] = {}
    stamps = []
    if session:
        for stamp, record in observations(root, session):
            if stamp > end + timedelta(minutes=15):
                continue
            stamps.append(stamp)
            cli = record.get("cli")
            if cli in ("codex", "antigravity", "grok"):
                runtimes.add(cli)
                identity = record.get("turn_id" if cli == "codex" else "record_id")
                if isinstance(identity, str) and identity:
                    turns.setdefault(cli, set()).add(identity)
            elif record.get("tool") and not record.get("cli"):
                runtimes.add("claude")
            entries.update(root / p for p in observation_paths(record, root)
                           if ENTRY_PATH.match(p) and (root / p).is_file())
        if not stamps:
            return [f"세션 {session[:8]}의 관찰 기록이 없어 세션별 태그 대조를 보류합니다."]
        stamps.extend(datetime.fromisoformat(f"{day}T{_clock(t)}") for t in CLOCK.findall(source))
        end += timedelta(minutes=15)
    start = min(stamps) if stamps else None
    first_day = start.date().isoformat() if start else day
    conversations = [p for p in sorted((root / "conversations").glob("????-??-??-*.md"))
                     if first_day <= p.name[:10] <= end.date().isoformat()
                     and not p.name.endswith("-toollog.md")
                     and (not runtimes or p.stem[11:] in runtimes)]
    if not conversations:
        return []

    tag_lines = [line for conv in conversations
                 for line in _assistant_tags(conv, start, end, turns.get(conv.stem[11:], set()))]
    tags_text = "\n".join(tag_lines)
    carried = {f"{p}:{n}" for p, n in RESERVED_FIELD.findall(tags_text)}

    # 셸로 편집한 파일은 도구 기록에 없을 수 있다. 같은 시간대의 다른 세션이 편집한
    # 근거가 있다면 그 항목을 현재 세션의 태그 누락으로 판정하지 않는다.
    candidates = set()
    for folder in RESERVED_PREFIXES:
        for entry in (root / "memory" / folder).glob("[0-9][0-9][0-9]-*.md"):
            if ".bak-" in entry.name or entry in entries:
                continue
            changed = datetime.fromtimestamp(entry.stat().st_mtime)
            if (start and start <= changed <= end) or (not start and changed.date().isoformat() == day):
                candidates.add(entry)
    if session and candidates:
        dates = {datetime.fromtimestamp(p.stat().st_mtime).date().isoformat() for p in candidates}
        for date in dates:
            for _, record in observations(root, None, date):
                if str(record.get("session", "")).lower() != session:
                    candidates.difference_update(root / p for p in observation_paths(record, root))
    entries.update(candidates)
    scope = (f"(세션 {session[:8]}) " if session else
             f"(출처에 세션 ID가 없어 {day} 하루 전체로 판단 — 다른 세션 항목이 섞였을 수 있습니다) ")

    touched, superseding = [], []
    for entry in sorted(entries):
        field = f"{RESERVED_PREFIXES[entry.parent.name]}:{entry.name[:3]}"
        if field in touched:
            continue
        touched.append(field)
        text = entry.read_text(encoding="utf-8", errors="replace")
        if (re.search(rf'^`?date:\s*{day}', text, re.M)
                and re.search(r'^`?supersedes:', text, re.M)):
            superseding.append(field)

    notes = []
    missing = [field for field in touched if field not in carried]
    if missing:
        notes.append(f"{scope}건드린 항목 {_listed(missing)} 의 번호가 태그 줄에 없습니다 — "
                     "지난 태그 줄은 고치지 않으니, 인계 응답의 #tags:에 붙이세요")

    loose = {}
    for prefix, sep, number in LOOSE_FIELD.findall(tags_text):
        written = f"{prefix}{sep}{number}"
        canonical = f"{CANONICAL_PREFIX[prefix]}:{number}"
        if written != canonical:
            loose[written] = canonical
    if loose:
        pairs = [f"{bad} → {good}" for bad, good in loose.items()]
        notes.append(f"예약 필드로 읽히지 않는 표기: {_listed(pairs)} — 하이픈·약어는 자유 검색어가 됩니다")

    if superseding and "supersedes:" not in tags_text:
        notes.append(f"{scope}{_listed(superseding)} 은(는) 다른 결정을 대체했지만 "
                     "태그 줄에 `supersedes:#slug`가 없습니다")
    return notes


# 생성기가 쓰는 `- Component map:` 줄과, 에이전트가 같은 줄(또는 들여쓴 이어지는 줄)에 붙이는 해소 표식.
COMPONENT_LINE = re.compile(r'^[ \t]*[-*][ \t]*Component map:(.*(?:\n[ \t]{2,}\S.*)*)', re.M)
COMPONENT_RESOLVED = re.compile(r'배정함|보류:|NOT RUN')
# 생성기 문구에는 아래 표식이 나오지 않는다 — 에이전트가 붙였을 때만 맞는다.
COMPONENT_DEFERRED = re.compile(r'보류:')
COMPONENT_STARTED = re.compile(r'시작함')
COMPONENT_DESCRIBED = re.compile(r'설명:')


def check_component_map_line(content: str) -> list[str]:
    """부품 지도 점검이 내민 일이 처리됐는가 — 경고만, 게이트 아님.

    지도는 LLM이 쓰고 TermSnap이 검증한다. 생성기는 상기만 하고 고치지 않으므로, 줄이 일을 내밀었는데
    에이전트가 하지도 보류 사유를 적지도 않았으면 그 상기가 지나간 것이다. 내미는 일은 셋이다 —
    미배정·재생성·오류의 해소(`→ 배정함:`), 이번 세션이 고친 부품의 설명 확인(`→ 설명:`),
    지도가 없을 때 이번 세션이 다룬 부분으로 지도 시작(`→ 시작함:`). `→ 보류: <이유>`는 셋 모두를 닫는다.
    줄이 없으면(코드맵을 쓰지 않는 프로젝트) 조용히 통과한다 — 생성기가 생략하는 조건과 짝이다.
    """
    match = COMPONENT_LINE.search(content)
    if not match:
        return []
    text = match.group(1)
    if COMPONENT_DEFERRED.search(text):
        return []
    notes = []
    started = re.search(r'고친 파일\s+(\d+)', text)
    if started and int(started.group(1)) > 0 and not COMPONENT_STARTED.search(text):
        notes.append(f"지도 없음 · 이번 세션이 고친 파일 {started.group(1)} — 이 부분만 부품으로 적어 "
                     "codemap/component-map.json을 시작하고 같은 줄에 `→ 시작함: <부품>`을, 쓰지 않을 "
                     "이유가 있으면 `→ 보류: <이유>`를 적으세요")
    if not COMPONENT_RESOLVED.search(text):
        open_items = []
        for label in ("미배정", "재생성 필요", "지도 오류"):
            count = re.search(rf'{label}\s+(\d+)', text)
            if count and int(count.group(1)) > 0:
                open_items.append(f"{label} {count.group(1)}")
        if "오래됨" in text:
            open_items.append("산출물이 지도보다 오래됨")
        if open_items:
            notes.append(f"{' · '.join(open_items)} — codemap/component-map.json에 배정하고 MCP "
                         "codemap_component_map으로 검증한 뒤 같은 줄에 `→ 배정함: <부품>` 또는 "
                         "`→ 보류: <이유>`를 적으세요")
    if "고친 부품:" in text and not COMPONENT_DESCRIBED.search(text):
        notes.append("이번 세션이 고친 부품의 설명을 확인하지 않았습니다 — 이번 변경으로 책임·경계·함께 고칠 "
                     "것이 달라졌으면 지도의 description을 고치고 같은 줄에 `→ 설명: <보강한 부품>` 또는 "
                     "`→ 설명: 변경 없음`을 적으세요")
    return notes


def validate_handoff(filepath: str, *, content: str | None = None) -> dict:
    """Run all validations on a handoff file."""
    path = Path(filepath)

    if not path.exists():
        return {"error": f"File not found: {filepath}"}

    # UTF-8 명시: Windows cp949 fallback 방지
    if content is None:
        try:
            content = path.read_text(encoding="utf-8")
        except (OSError, UnicodeError) as exc:
            return {"error": f"Unreadable handoff: {path} ({exc})"}
    base_path = path.parent.parent.parent  # Go up from docs/handoffs/

    feature_session, missing_required = handoff_structure(content)
    required_complete = not missing_required
    todos_clear, remaining_todos = check_todos(content)
    missing_recommended = check_recommended_sections(content)
    secrets_found = scan_for_secrets(content)
    existing_files, missing_files = check_file_references(content, str(base_path))
    memory_problems, memory_notes = check_decisions_reached_memory(content, Path(base_path))
    tag_notes = check_tag_reserved_fields(content, Path(base_path))
    component_notes = check_component_map_line(content)

    # Calculate score
    score, rating = calculate_quality_score(
        todos_clear, required_complete, missing_required,
        missing_recommended, secrets_found, missing_files
    )

    return {
        "filepath": str(path),
        "score": score,
        "rating": rating,
        "feature_session": feature_session,
        "todos_clear": todos_clear,
        "remaining_todos": remaining_todos[:5],  # Limit output
        "todo_count": len(remaining_todos) if not todos_clear else 0,
        "required_complete": required_complete,
        "missing_required": missing_required,
        "missing_recommended": missing_recommended,
        "secrets_found": secrets_found,
        "files_verified": len(existing_files),
        "files_missing": missing_files[:5],  # Limit output
        "memory_problems": memory_problems,
        "memory_notes": memory_notes,
        "tag_notes": tag_notes,
        "component_notes": component_notes,
    }


def print_report(result: dict, *, pending_reviews: bool = False):
    """Print a formatted validation report."""
    if "error" in result:
        print(f"Error: {result['error']}")
        return False

    print(f"\n{'='*60}")
    print(f"Handoff Validation Report")
    print(f"{'='*60}")
    print(f"File: {result['filepath']}")
    print(f"\nQuality Score: {result['score']}/100 - {result['rating']}")
    print(f"{'='*60}")

    # TODOs
    if result['todos_clear']:
        print("\n[PASS] No TODO placeholders remaining")
    else:
        print(f"\n[FAIL] {result['todo_count']} TODO placeholders found:")
        for todo in result['remaining_todos']:
            print(f"       - {todo[:50]}...")

    # Feature-session classification (drives whether diagrams are required)
    if result.get('feature_session'):
        print("\n[INFO] Feature-bearing session - Composition Diagram and Origin required")
    else:
        print("\n[INFO] Non-feature session - diagrams optional (Implemented Features lists no real feature)")

    # Required sections
    if result['required_complete']:
        print("\n[PASS] All required sections complete")
    else:
        print("\n[FAIL] Missing/incomplete required sections:")
        for section in result['missing_required']:
            print(f"       - {section}")

    # Secrets
    if not result['secrets_found']:
        print("\n[PASS] No potential secrets detected")
    else:
        print("\n[WARN] Potential secrets detected:")
        for secret_type, detail in result['secrets_found']:
            print(f"       - {secret_type}: {detail}")

    # File references
    if result['files_missing']:
        print(f"\n[WARN] {len(result['files_missing'])} referenced file(s) not found:")
        for f in result['files_missing']:
            print(f"       - {f}")
    else:
        print(f"\n[INFO] {result['files_verified']} file reference(s) verified")

    # 이 세션의 결정이 기억까지 갔는가 (이번 세션 범위 — 프로젝트 전체 백로그는 닥터의 몫)
    if result.get('memory_problems'):
        print("\n[FAIL] 결정이 가리키는 기억 항목을 찾지 못했습니다:")
        for problem in result['memory_problems']:
            print(f"       - {problem}")
    if result.get('memory_notes'):
        print("\n[WARN] 결정이 기억으로 가지 않았습니다:")
        for note in result['memory_notes']:
            print(f"       - {note}")
    if result.get('tag_notes'):
        print("\n[WARN] 건드린 기억 항목이 태그 줄 예약 필드로 이어지지 않았습니다:")
        for note in result['tag_notes']:
            print(f"       - {note}")
    if result.get('component_notes'):
        print("\n[WARN] 부품 지도 미배정이 해소되지 않았습니다:")
        for note in result['component_notes']:
            print(f"       - {note}")

    # Recommended sections
    if result['missing_recommended']:
        print(f"\n[INFO] Consider adding these sections:")
        for section in result['missing_recommended']:
            print(f"       - {section}")

    print(f"\n{'='*60}")

    # Final verdict
    if result['secrets_found']:
        print("Verdict: BLOCKED - Remove secrets before handoff")
        return False
    elif result.get('memory_problems'):
        # 대체 대상이 실재하지 않으면 계보가 끊긴다. 기계적으로 확인되는 문제라 게이트로 막는다.
        print("Verdict: NEEDS WORK - 대체 대상 기억 항목을 만들거나 참조를 고치세요")
        return False
    elif not result['todos_clear'] or not result['required_complete']:
        print("Verdict: NEEDS WORK - Complete required sections")
        return False
    elif result['score'] >= 70:
        if not pending_reviews:
            print("Verdict: READY for handoff")
        return True
    else:
        print("Verdict: NEEDS WORK - Complete required sections")
        return False


REVIEW_ROW = re.compile(
    r"^- \[[xX]\] `([^`\r\n]+)` · `([^`\r\n]+)` \((?:관찰|Git 후보)\) <!-- atlas:([0-9a-f]{64}) -->[ \t]*$", re.M)


def record_reviews(path: Path, content: str) -> int:
    """성공한 인계의 표시한 파일만 확정한다. 일반 문서 검증은 계속 읽기 전용이다."""
    clean = mask_fences(mask_private(content))
    section = re.search(r"^## Session Memory Review[ \t]*\n(.*?)(?=^##? |\Z)", clean, re.M | re.S)
    if not section:
        return 0
    text = section.group(1)
    rows = REVIEW_ROW.findall(text)
    if not rows:
        return 0
    marker = COMPONENT_LINE.search(text)
    line = marker.group(1) if marker else ""
    if (not line.strip().startswith("RAN") or "고친 부품:" not in line
            or not re.search(r"→\s*설명:\s*\S+", line)
            or COMPONENT_DEFERRED.search(line) or "NOT RUN" in line or check_component_map_line(text)):
        raise ValueError("부품 설명 확인과 지도 검증을 마친 파일만 기록할 수 있다.")
    path = path.resolve()
    root = detect_project_root(path)
    if path.parent != root / "docs" / "handoffs" or path.suffix != ".md":
        raise ValueError("프로젝트 docs/handoffs/의 인계 문서만 기록할 수 있다.")
    # 부품 지도와 검증 산출물이 없거나 오래됐을 때는 장부 폴더도 만들지 않는다.
    reviews.current_owners(root)
    with reviews.edit_ledger(root) as ledger:
        # 잠금을 기다리는 동안 TermSnap이 배정표를 갱신했을 수 있다.
        owners = reviews.current_owners(root)
        files = reviews.handoff_files(root, ledger, [name for name, _, _ in rows], owners)
        for name, component, signature in rows:
            entry = files.get(name)
            if (not entry or entry[0] != component
                    or reviews.fingerprint(name, *entry) != signature):
                raise ValueError(f"{name}의 내용·배정·열람 범위가 바뀌었다. 표시를 풀고 다시 확인한다.")
            reviews.remember(ledger, name, component, entry[1], "handoff", path.relative_to(root).as_posix())
    return len(files)


def main() -> None:
    parser = argparse.ArgumentParser(description="핸드오프 문서를 검증한다.")
    parser.add_argument("filepath", type=Path)
    parser.add_argument("--record-reviews", action="store_true",
                        help="검증 통과 후 부품 설명까지 확인한 [x] 파일을 Atlas 장부에 기록한다")
    args = parser.parse_args()
    try:
        content = args.filepath.read_text(encoding="utf-8") if args.record_reviews else None
    except (OSError, UnicodeError) as exc:
        parser.error(f"Unreadable handoff: {args.filepath} ({exc})")
    result = validate_handoff(str(args.filepath), content=content)
    if not print_report(result, pending_reviews=args.record_reviews):
        sys.exit(1)
    if args.record_reviews and content is not None:
        try:
            count = record_reviews(args.filepath, content)
            print(f"부품 검증 기록 {count}개")
            print("Verdict: READY for handoff")
        except (reviews.AtlasError, OSError, ValueError) as error:
            print(f"부품 검증 기록 NOT RUN — {error}", file=sys.stderr)
            sys.exit(2)


if __name__ == "__main__":
    main()
