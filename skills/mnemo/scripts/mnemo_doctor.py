#!/usr/bin/env python3
"""
Diagnose one project's memory and report what drifted from the current structure.

Memory decays in ways nothing complains about: MEMORY.md outgrows its index budget,
entries lose the tags that make them findable, SUPERSEDED links point at entries that
were deleted, code anchors name files that moved, and the distillation baseline goes
stale after an observation log rotates. None of it is visible in a diff, because
memory/ is normally outside version control.

Scope is ONE PROJECT — memory lives in <project>/memory/, never in ~/.claude.

Judgement stays with the human. --fix only repairs what is purely mechanical: a
distillation baseline that no longer matches the files it counts, a `#slug` lifecycle
link that matches exactly one entry, and absolute in-project paths inside fixed-format
records (handoff `Project:` headers, tool-log Edit/Write lines, observation path fields).
--upgrade-memory repairs legacy memory links/evidence with unambiguous in-project targets.
Everything else is reported with the evidence needed to decide.

Usage:
    python mnemo_doctor.py                        # 진단만
    python mnemo_doctor.py --fix                  # 기계적으로 안전한 것만 수정
    python mnemo_doctor.py --chart                # 이번 방문을 진료 기록에 남긴다
    python mnemo_doctor.py --promote-structure    # 산문 앵커·암묵적 수명을 구조 줄로 (기억 본문 수정)
    python mnemo_doctor.py --upgrade-memory      # 기존 참조·경로를 현재 evidence 형식으로 (백업)
    python mnemo_doctor.py --project-root <path>
"""

import argparse
import functools
import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import datetime
from pathlib import Path
from urllib.parse import unquote

from mnemo_project_root import detect_project_root, memory_write_lock
from mnemo_markdown import (ENTRY_META, entry_names, headings, is_memory_index,
                            iter_entry_blocks, mask_fences, mask_private, memory_files,
                            meta_line, require_project_path, without_fences)

# Windows에서 print()가 한글을 cp949로 출력하다 깨지는 것을 방지.
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except (AttributeError, ValueError):
        pass

SCRIPTS = Path(__file__).resolve().parent

# 전역 규칙의 인덱스 예산. 넘으면 항상 로드되는 컨텍스트가 그만큼 잠식된다.
MEMORY_INDEX_MAX_LINES = 100
MEMORY_INDEX_MAX_BYTES = 5 * 1024

# 외부 사실(다른 런타임의 동작, 공식 문서)에 기댄 결정의 재확인 주기.
# 만료가 아니라 '다시 재 볼 때'다 — 013은 틀린 줄을 달고 165일을 CURRENT로 있었다.
EXTERNAL_VERIFY_DAYS = 90


class Report:
    """진단 결과. OK/WARN/FAIL과 근거를 함께 들고 있는다."""

    def __init__(self):
        self.rows = []

    def add(self, level, title, detail, hint=None):
        self.rows.append({"level": level, "title": title, "detail": detail, "hint": hint})

    @property
    def failures(self):
        return sum(1 for r in self.rows if r["level"] == "FAIL")

    @property
    def warnings(self):
        return sum(1 for r in self.rows if r["level"] == "WARN")


def count_lines(path: Path) -> int:
    if not path.is_file():
        return 0
    return sum(1 for line in path.read_text(encoding="utf-8", errors="replace").splitlines()
               if line.strip())


def check_structure(root: Path, report: Report) -> None:
    """저장 3계층이 자리에 있는가. 없다고 실패는 아니다 — 아직 안 쓴 것일 수 있다."""
    expected = {
        "MEMORY.md": "인덱스",
        "memory": "정제 기억",
        "conversations": "대화 기록",
        "docs/handoffs": "핸드오프",
    }
    missing = [f"{name}({role})" for name, role in expected.items() if not (root / name).exists()]
    if missing:
        report.add("WARN", "저장 구조", f"없는 계층: {', '.join(missing)}",
                   "기억을 쓰는 작업에서 자동 생성됩니다. 검색만 하려고 빈 파일을 만들지는 마세요.")
    else:
        report.add("OK", "저장 구조", "MEMORY.md / memory / conversations / docs/handoffs 모두 존재")


def check_index_budget(root: Path, report: Report) -> None:
    index = root / "MEMORY.md"
    if not index.is_file():
        report.add("WARN", "인덱스 예산", "MEMORY.md 없음")
        return
    text = index.read_text(encoding="utf-8", errors="replace")
    lines, size = len(text.splitlines()), len(text.encode("utf-8"))
    over = lines > MEMORY_INDEX_MAX_LINES or size > MEMORY_INDEX_MAX_BYTES
    detail = f"{lines}줄 / {round(size / 1024, 1)}KB (한도 {MEMORY_INDEX_MAX_LINES}줄·5KB)"
    report.add("WARN" if over else "OK", "인덱스 예산", detail,
               "카탈로그의 memory-compact 모듈을 읽어 상세를 memory/*.md로 내리세요." if over else None)

    # 인덱스가 가리키는 상세 파일이 실재하는가. 깨지면 검색 1~2단계가 끊긴다.
    links = re.findall(r'\]\(([^)#]+\.md)[^)]*\)', text)
    dead = [link for link in links if not (root / link).exists()]
    report.add("FAIL" if dead else "OK", "인덱스 링크",
               f"{len(links)}개 중 깨짐 {len(dead)}개" + (f": {', '.join(dead[:5])}" if dead else ""),
               "링크를 실제 경로로 고치거나 항목을 인덱스에서 내리세요." if dead else None)


# 다른 CLI가 한국어 이름으로 쓴 머리 줄. 받아 주지 않는다 — 회상과 다른 CLI는 표준 이름만 읽어서,
# 닥터만 받아 주면 닥터에서만 정상으로 보인다. 표준 이름이 빠진 자리에 있을 때만 알린다.
KOREAN_META = {"tags": "태그", "date": "작성일|날짜", "source": "작성자", "status": "상태",
               "files": "근거 파일", "depends-on": "의존 항목"}


def check_entry_metadata(root: Path, report: Report) -> None:
    """검색 가능성은 태그·날짜·작성 CLI에 달려 있다. 없으면 나중에 못 찾는다."""
    total = 0
    missing = {"tags": [], "date": [], "source": []}
    numbered, blocks_per_file, unrecognized = {}, {}, {}
    for path, block in iter_entry_blocks(root):
        total += 1
        # Metadata may follow a long supersession explanation. Limit by entry
        # boundaries, not an arbitrary character budget; examples do not count.
        clean = without_fences(block)
        hs = headings(clean)
        head = clean[:hs[1][0]] if len(hs) > 1 else clean
        title = block.splitlines()[0].strip("# ").strip()[:50]
        where = f"{path.relative_to(root).as_posix()} › {title}"
        for field in missing:
            if not meta_line(field).search(head):
                missing[field].append(where)
        # 머리를 못 읽어 쪼개진 파일은 정작 머리가 있는 첫 절이 어느 항목에도 안 들어간다. 함께 본다.
        heads = [head]
        if path not in blocks_per_file:
            whole = without_fences(path.read_text(encoding="utf-8", errors="replace"))
            top = headings(whole)
            heads.append(whole[:top[1][0]] if len(top) > 1 else whole)
        for text in heads:
            for field, alias in KOREAN_META.items():
                found = meta_line(alias).search(text)
                if found and not meta_line(field).search(text):
                    label = found.group().strip(" \t\r\n-*`#:")
                    unrecognized.setdefault((path, field), f"{path.name}: {label}→{field}")
        blocks_per_file[path] = blocks_per_file.get(path, 0) + 1
        number = re.match(r'(\d{3})-', path.name)
        if number and path.parent.name in {"architecture", "learned", "gotchas"}:
            numbered.setdefault((path.parent.name, number.group(1)), set()).add(path.name)

    if total == 0:
        report.add("WARN", "항목 메타데이터", "정제 기억 항목이 없습니다")
        return
    duplicates = [sorted(names) for names in numbered.values() if len(names) > 1]
    # 번호 파일 하나는 항목 하나다. 여러 개로 나오면 거의 언제나 머리를 못 읽어 소제목마다 잘린 것이다.
    split = sorted(path.name for path, count in blocks_per_file.items()
                   if count > 1 and re.match(r'\d{3}-', path.name)
                   and path.parent.name in {"architecture", "learned", "gotchas"})
    unrecognized = list(unrecognized.values())
    worst = max(len(v) for v in missing.values()) or len(duplicates) or len(split) or len(unrecognized)
    detail = (f"항목 {total}개 / tags 없음 {len(missing['tags'])} · "
              f"date 없음 {len(missing['date'])} · source 없음 {len(missing['source'])}")
    hints = [f"예: {next(v[0] for v in missing.values() if v)}"] if any(missing.values()) else []
    if split:
        detail += f" · 여러 항목으로 쪼개진 번호 파일 {len(split)}개"
        hints.append(f"머리 메타를 읽지 못해 소제목마다 항목으로 잘렸습니다: {', '.join(split[:3])}")
    if unrecognized:
        detail += f" · 인식하지 못한 한국어 머리 줄 {len(unrecognized)}개"
        hints.append("회상·다른 CLI는 표준 이름만 읽으니 바꾸세요: " + ", ".join(unrecognized[:3]))
    if duplicates:
        detail += f" · 파일번호 중복 {len(duplicates)}묶음"
        hints.append("기존 태그·근거의 의미 확인 후 번호 조정: " + ", ".join(duplicates[0]))
    report.add("WARN" if worst else "OK", "항목 메타데이터", detail, " / ".join(hints) or None)


def check_detail_file_size(root: Path, report: Report) -> None:
    """상세 기억 파일이 한 번에 읽기 힘들 만큼 커졌는가.

    인덱스(MEMORY.md)에는 100줄·5KB 예산이 있고 memory-compact가 있지만, 그 도구는
    인덱스 전용이라 memory/*.md에는 아무 상한이 없다. 한 항목을 보려고 200KB를 읽게
    되면 점진적 공개가 무의미해진다.

    분할 방법은 이미 이 저장소 안에 있다 — gotchas/와 learned/가 '여러 파일 + index.md'
    로 나뉘어 있다. 새 구조를 발명할 것이 아니라 그 패턴을 따르면 된다.
    """
    memory = root / "memory"
    if not memory.is_dir():
        return

    split_dirs = sorted(d.name for d in memory.iterdir()
                        if d.is_dir() and d.name not in {"archive", ".archive"} and (d / "index.md").is_file())

    oversized, duplicated = [], []
    for path in memory_files(root):
        size = path.stat().st_size
        entries = sum(1 for line in path.read_text(encoding="utf-8", errors="replace").splitlines()
                      if line.startswith("### "))
        if size > 40 * 1024:
            sections = sum(1 for line in path.read_text(encoding="utf-8", errors="replace").splitlines()
                           if line.startswith("## "))
            oversized.append((path.relative_to(memory).as_posix(), size // 1024, entries, sections))
        # 같은 이름의 분할 디렉터리가 이미 있으면 단일 파일은 잔재일 수 있다.
        if (path.parent == memory and path.stem in split_dirs
                and not is_memory_index(path, path.read_text(encoding='utf-8', errors='replace'))):
            duplicated.append(path.name)

    if not oversized and not duplicated:
        report.add("OK", "상세 파일 크기",
                   f"40KB 넘는 상세 기억 없음" + (f" / 분할된 카테고리: {', '.join(split_dirs)}" if split_dirs else ""))
        return

    detail = []
    if oversized:
        detail.append("큰 파일: " + ", ".join(f"{n} {kb}KB/{e}항목" for n, kb, e, _ in oversized[:3]))
    if duplicated:
        detail.append(f"분할본과 단일본이 함께 있음: {', '.join(duplicated)}")

    hint = None
    if oversized:
        name, kb, entries, sections = oversized[0]
        hint = (f"{name}은 이미 ## 섹션 {sections}개로 나뉘어 있습니다. "
                f"gotchas/·learned/와 같은 '여러 파일 + index.md' 구조로 옮기면 "
                f"한 항목을 보려고 {kb}KB를 읽지 않아도 됩니다."
                if sections > 1 else
                f"{name}이 {kb}KB/{entries}항목입니다. 분할 축을 정해 나누세요.")
    report.add("WARN", "상세 파일 크기", " / ".join(detail), hint)


# 이름 뒤의 닫는 `**`·백틱과 콜론 뒤 표시도 받는다(`- **superseded-by**: [[x]]`, `` `supersedes:` [[x]] ``).
# `[[x]]`를 먼저 잡아 뒤에 붙은 조사(`[[x]]의 …`)가 대상 이름에 섞이지 않게 한다.
LIFECYCLE_LINK = re.compile(
    r'(?im)\b(superseded-by|supersedes)[`*]*\s*:[`*\s]*(\[\[[^\]\n]+\]\]|\[[^\]]*\]\([^)]+\)|[^\s`),*]+)')


def check_lifecycle_links(root: Path, report: Report, fix: bool = False) -> None:
    """결정이 바뀌면 삭제하지 않고 SUPERSEDED로 잇는다. 그 링크가 실제로 이어지는가.

    --fix는 `#slug`처럼 태그 이름으로 가리키던 링크를 `[[NNN-slug]]`(항목 번호)로 바꾼다.
    태그는 검색용이라 세션마다 바뀌고 유일하지도 않아 링크의 재료가 못 된다. 번호는 안 바뀐다.
    바꾸는 조건은 하나 — 같은 디렉터리에서 제목 slug 또는 파일명(번호 뗀 것)이 **정확히**
    일치하는 파일이 **하나**일 때. 접두 일치·추측으로는 잇지 않는다. 잘못 이어진 링크는
    경고가 사라져 끊긴 링크보다 나쁘다.
    """
    # 항목으로 못 읽힌 파일도 실재하면 [[이름]]이 열린다 — 파싱 실패가 '대상 없음'으로 번지지 않게.
    text_by_file, names = {}, {path.stem for path in memory_files(root)}
    for path, block in iter_entry_blocks(root):
        text_by_file.setdefault(path, without_fences(path.read_text(encoding="utf-8", errors="replace")))
        names |= entry_names(path, block)
    def slug(title):
        return re.sub(r'[^\w\s-]', '', title.lower()).strip().replace(' ', '-')

    identifiers, exact_ids = {}, {}
    for path, text in text_by_file.items():
        ids = {path.stem, *(slug(h[2]) for h in headings(text))}
        ids.update(re.findall(r'<a\s+(?:id|name)=["\x27]([^"\x27]+)', text, re.I))
        ids.update(re.findall(r'(?im)^\s*id\s*:\s*([^\s]+)', text))
        # Older entries used inline definitions, e.g. CURRENT #decision-id: ...
        ids.update(re.findall(r'(?<!\w)#([\w-]+):(?=\s)', text))
        # Legacy memory references also use a numbered entry ID, e.g. #086.
        ids.update(m.group(1) for h in headings(text)
                   if (m := re.match(r'(\d+)\b', h[2])))
        identifiers[path.resolve()] = ids
        # --fix가 인정하는 정확 일치 후보: 첫 제목의 slug와 번호를 뗀 파일명뿐이다.
        first = headings(text)
        exact_ids[path.resolve()] = {re.sub(r'^\d{3}-', '', path.stem),
                                     *( [slug(first[0][2])] if first else [] )}
    links = [(path, m.group(1).lower(), m.group(2).strip())
             for path, text in text_by_file.items()
             for m in LIFECYCLE_LINK.finditer(text)]
    superseded_by = [target for _, kind, target in links if kind == 'superseded-by']
    supersedes = [target for _, kind, target in links if kind == 'supersedes']
    if not superseded_by and not supersedes:
        report.add("OK", "수명주기 링크", "SUPERSEDED 링크 없음 (교체된 결정이 없습니다)")
        return

    def resolvable(source: Path, target: str) -> bool:
        # [[NNN-slug]]는 항목 번호로 가리키는 형식이다. 파일 stem이나 옛 다항목 파일의
        # `### NNN-slug` 제목 토큰과 정확히 같아야 한다 — 회상 도구와 같은 규칙(entry_names).
        wiki = re.fullmatch(r'\[\[([^\]|#]+)\]\]', target.strip('`,.;:'))
        if wiki:
            return wiki.group(1) in names
        markdown = re.search(r'\[[^]]*\]\(([^)]+)\)', target)
        target = markdown.group(1) if markdown else target.split()[0].strip('`,')
        filepart, _, fragment = target.partition('#')
        # 산문에 붙은 조사(`docs/x.md의`)는 경로가 아니다.
        filepart = re.sub(r'(\.md)[^A-Za-z0-9_./\\-].*$', r'\1', filepart, flags=re.I)
        if filepart and ('.md' in filepart or '/' in filepart):
            candidates = [(source.parent / filepart).resolve(), (root / filepart).resolve()]
            if any(p in identifiers and (not fragment or fragment in identifiers[p]) for p in candidates):
                return True
            # 기억 밖 문서의 원칙을 대체했다고 적은 경우다. 프로젝트 안에 실재하면 이어진 것으로 본다.
            return not fragment and any(p.is_relative_to(root.resolve()) and p.is_file()
                                        and not p.is_relative_to((root / "memory").resolve())
                                        for p in candidates)
        needle = fragment or filepart
        return bool(needle) and any(needle in ids for ids in identifiers.values())

    def numbered_target(source: Path, target: str):
        """`#slug`가 같은 디렉터리의 정확히 한 항목과 맞으면 그 파일 stem을 돌려준다."""
        bare = target.strip('`,')
        if not bare.startswith('#') or '/' in bare or '.md' in bare:
            return None
        needle = bare[1:]
        here = source.resolve().parent
        hits = [p for p, ids in exact_ids.items()
                if p.parent == here and p != source.resolve() and needle in ids]
        return hits[0].stem if len(hits) == 1 else None

    dangling = [(path, kind, target) for path, kind, target in links if not resolvable(path, target)]
    fixable = [(path, kind, target, stem) for path, kind, target in dangling
               if (stem := numbered_target(path, target))]

    rewritten, untouched, failed = 0, [], set()
    if fix and fixable:
        by_file = {}
        for path, kind, target, stem in fixable:
            by_file.setdefault(path, []).append((kind, target.strip('`,'), stem))
        for path, items in by_file.items():
            # 원본 바이트 그대로 디코드한다 — CRLF와 UTF-8 아닌 바이트를 조용히 바꾸지 않는다.
            original = path.read_bytes()
            try:
                raw = original.decode("utf-8")
            except UnicodeDecodeError:
                untouched.append(f"{path.name}: UTF-8 확인 필요")
                failed.add(path)
                continue
            # 코드 펜스 안의 예시는 링크가 아니다. 검출과 같은 기준으로 건너뛴다.
            fences = [(m.start(), m.end()) for m in re.finditer(r'```.*?```', raw, re.S)]
            def outside(pos):
                return not any(s <= pos < e for s, e in fences)
            changed = raw
            for kind, target, stem in items:
                pattern = re.compile(rf'(?i)\b({kind})([`*]*\s*:[`*\s]*){re.escape(target)}(?![\w-])')
                changed = pattern.sub(
                    lambda m: f"{m.group(1)}{m.group(2)}[[{stem}]]" if outside(m.start()) else m.group(0),
                    changed)
            if changed == raw:
                continue
            try:
                replaced = replace_memory_file(root, path, original, changed)
            except OSError:
                replaced = False
            if replaced:
                rewritten += len(items)
            else:
                untouched.append(f"{path.name}: 동시 변경·쓰기 실패, 원본 유지")
                failed.add(path)
        remaining = [t for p, k, t in dangling
                     if (p, k, t, numbered_target(p, t)) not in fixable or p in failed]
    else:
        remaining = [t for _, _, t in dangling]

    detail = f"superseded-by {len(superseded_by)}개 / supersedes {len(supersedes)}개"
    if rewritten:
        detail += f" / 보정함 {rewritten}개 → [[NNN-slug]] (파일별 원본 .bak 백업)"
    detail += f" / 대상 확인 실패 {len(remaining)}개 (역방향 연결 완전성은 별도 확인)"
    hint = None
    if remaining:
        hint = f"가리키는 대상을 찾지 못한 링크: {', '.join(remaining[:3])}"
    if untouched:
        hint = (hint + " / " if hint else "") + "고치지 못함: " + "; ".join(untouched[:3])
    if fixable and not fix:
        hint = (f"{len(fixable)}개는 같은 디렉터리의 항목 하나와 정확히 일치합니다 — "
                f"--fix 로 [[NNN-slug]] 번호 링크로 바꿉니다. " + (hint or ""))
    report.add("WARN" if remaining else "OK", "수명주기 링크", detail, hint)


def check_distill_offset(root: Path, report: Report, fix: bool) -> None:
    """관찰 로그가 아카이브로 회전하면 기준값만 옛 줄 수로 남아 delta가 음수가 된다.

    훅이 음수를 0으로 클램프하므로 정제 알림이 조용히 억눌린다.
    --fix는 실제 줄 수에 맞춰 기준값을 보정한다.
    """
    offset_path = root / "memory" / ".mnemo-distill-offset"
    gotchas = root / "memory" / "gotchas" / "observations.jsonl"
    learned = root / "memory" / "learned" / "observations.jsonl"

    if not offset_path.is_file():
        report.add("OK", "정제 기준값", "기준값 파일 없음 (아직 정제 이력이 없습니다)")
        return
    parts = offset_path.read_text(encoding="utf-8", errors="replace").split()
    if len(parts) < 3:
        report.add("WARN", "정제 기준값", f"형식을 읽을 수 없습니다: {' '.join(parts)}")
        return

    try:
        base_g, base_l, ref = int(parts[0]), int(parts[1]), parts[2]
    except ValueError:
        report.add("WARN", "정제 기준값", f"숫자가 아닙니다: {' '.join(parts)}")
        return

    now_g, now_l = count_lines(gotchas), count_lines(learned)
    delta = (now_g - base_g) + (now_l - base_l)
    detail = f"delta {delta} (gotchas {now_g}/기준 {base_g}, learned {now_l}/기준 {base_l})"

    if delta >= 0:
        report.add("OK", "정제 기준값", detail)
        return

    if fix:
        offset_path.write_text(f"{now_g} {now_l} {ref}", encoding="utf-8")
        report.add("OK", "정제 기준값",
                   f"보정함: {base_g} {base_l} → {now_g} {now_l} (delta {delta} → 0)",
                   "회전으로 아카이브된 관찰은 이미 쌓인 것이므로 지금을 0점으로 삼습니다.")
    else:
        report.add("FAIL", "정제 기준값", detail,
                   "관찰 로그가 아카이브로 회전한 뒤 기준값이 남았습니다. "
                   "--fix 로 현재 줄 수에 맞춥니다.")


# 기록 안의 경로 필드. 훅(save-tool-use)이 상대화하는 필드와 같다.
HANDOFF_PROJECT_LINE = re.compile(r'^(-\s*Project:\s*)(.*?)\s*$')
TOOLLOG_PATH_LINE = re.compile(r'^(- `\[\d\d:\d\d:\d\d\]` \*\*(?:Edit|Write|NotebookEdit)\*\* )(\S.*?)\s*$')
OBSERVATION_PATH_FIELD = re.compile(r'("(?:file_path|notebook_path|path)"\s*:\s*")((?:[^"\\]|\\.)*)(")')
ABSOLUTE_PATH_TOKEN = re.compile(r'(?<![\w/.\\-])(?:[A-Za-z]:[\\/]|/)[^\s`"\'()<>|,;]+')


def _is_absolute_text(value: str) -> bool:
    if value.startswith("//") or value.startswith(r"\\"):
        return False
    return bool(re.match(r'^(?:[A-Za-z]:[\\/]|/)', value))


def relativize_record_path(value, roots):
    """루트 안의 절대경로면 슬래시 구분 상대경로, 아니면 None. 훅과 같은 규칙이다.

    Windows 드라이브 경로만 대소문자를 무시한다. POSIX에서는 대소문자가 다른 파일이다.
    루트 밖 경로는 다른 곳을 건드렸다는 정보 자체이므로 None을 돌려 그대로 두게 한다.
    """
    if not isinstance(value, str) or not _is_absolute_text(value):
        return None
    candidate = _canonical(value)
    for base in roots:
        fold = str.lower if re.match(r'^[A-Za-z]:/', base) else str
        if fold(candidate) == fold(base):
            return "."
        if fold(candidate).startswith(fold(base) + "/"):
            return candidate[len(base) + 1:]
    return None


@functools.lru_cache(maxsize=None)
def _canonical(value: str) -> str:
    """구분자를 슬래시로 통일하고, 존재하는 가장 긴 앞부분을 실제 경로로 푼다.

    Windows 8.3 짧은 이름(ADMINI~1)이 일부 구성요소에만 섞인 기록도 같은 루트로 본다.
    존재하지 않는 뒷부분(지워진 파일, 헤더 뒤 설명 텍스트)은 그대로 이어 붙인다.
    """
    # 디렉터리 단위로 재귀·캐시한다. 기록 수천 줄이 수백 개 디렉터리를 공유하므로 존재 검사는
    # 디렉터리마다 한 번이면 된다(줄마다 조상 전체를 검사하면 프로젝트 하나에 몇 분이 걸린다).
    text = value.replace("\\", "/")
    if text.startswith("//"):
        return text
    head, sep, tail = text.rpartition("/")
    if not sep or not tail or head.endswith(":") and not head[:-1]:
        return text
    parent = head if (not head or head.endswith(":")) else _canonical(head)
    candidate = f"{parent}/{tail}"
    try:
        if os.path.exists(candidate):
            return os.path.realpath(candidate).replace("\\", "/")
    except (OSError, ValueError):
        pass
    return candidate


def record_roots(root: Path):
    """현재 루트의 정규화된 형태 하나.

    옛 루트를 핸드오프 헤더에서 추론하지 않는다. 한 프로젝트의 docs/handoffs/에는 중첩됐다가
    분리된 저장소, 전신 프로젝트, 워크트리의 핸드오프가 섞여 있어(2026-09-18 실측: claudecode 안의
    aniclew, milpfms 안의 pfms) 그 경로를 루트로 삼으면 남의 파일 경로가 이 프로젝트의 상대경로로
    둔갑한다. 다른 위치를 가리키는 기록은 그대로 두고 개수만 보고한다.
    """
    return [_canonical(str(root)).rstrip("/")]


def _root_prefix_length(value: str, form: str) -> tuple:
    """value가 루트 form으로 시작하면 (정규화한 value, 루트 길이), 아니면 (정규화한 value, 0)."""
    candidate = _canonical(value)
    fold = str.lower if re.match(r'^[A-Za-z]:/', form) else str
    matched = fold(candidate[:len(form)]) == fold(form)
    return candidate, (len(form) if matched else 0)


def _rewrite_lines(text: str, rewrite):
    """줄 단위로 바꾸되 줄 수와 CRLF를 보존한다. rewrite는 바뀐 줄 또는 None을 돌려준다."""
    out, hits = [], 0
    for line in text.split("\n"):
        body = line[:-1] if line.endswith("\r") else line
        changed = rewrite(body)
        if changed is None:
            out.append(line)
        else:
            hits += 1
            out.append(changed + ("\r" if line.endswith("\r") else ""))
    return "\n".join(out), hits


def check_record_paths(root: Path, report: Report, fix: bool = False) -> None:
    """기록 안의 경로는 루트 기준 상대경로여야 프로젝트를 옮기거나 다른 컴퓨터에서 열어도 유효하다.

    훅은 이제 상대경로로 쓰지만 그 전에 쌓인 핸드오프 헤더(`Project:`), 도구 로그(Edit/Write 줄),
    관찰 로그(`file_path` 같은 경로 필드)에는 절대경로가 남아 있다. 이 셋은 형식이 고정돼 있어
    기계적으로 안전하게 바꿀 수 있으므로 --fix 대상이다. 기억 본문의 절대경로는 명령 예시나
    설명일 수 있어 보고만 한다. 기준은 현재 루트뿐이다 — 다른 위치를 가리키는 헤더·경로는
    중첩됐다가 분리된 저장소, 폴더 복사로 물려받은 전신 프로젝트, 워크트리의 흔적일 수 있어
    그대로 두고 개수만 보고한다. 관찰 로그는 줄 수를 보존한다 — 정제 기준값이 줄 수에 기댄다.
    """
    roots = record_roots(root)
    name = root.name
    counts = {"핸드오프 헤더": 0, "도구 로그": 0, "관찰 로그": 0}
    changes = []  # (path, 원본 텍스트, 바뀐 텍스트)
    elsewhere = 0  # 다른 위치를 가리키는 헤더 — 중첩·분리·전신 프로젝트일 수 있어 그대로 둔다

    def read(path: Path) -> str:
        return path.read_bytes().decode("utf-8", errors="surrogateescape")

    def header(line):
        nonlocal elsewhere
        match = HANDOFF_PROJECT_LINE.match(line)
        if not match:
            return None
        rest = match.group(2)
        ticked = rest.startswith("`")
        body = rest[1:] if ticked else rest
        if not _is_absolute_text(body):
            return None
        for form in roots:
            canonical, length = _root_prefix_length(body, form)
            if not length:
                continue
            tail = canonical[length:]
            if ticked and tail.startswith("`"):
                tail = tail[1:]
            # 루트 바로 뒤가 끝·공백·괄호일 때만 루트 자체다. 하위 경로는 중첩 프로젝트의 선언이다.
            if tail == "" or tail[0] in " \t(":
                return f"{match.group(1)}{name}{tail}"
            break
        elsewhere += 1
        return None

    def toollog(line):
        match = TOOLLOG_PATH_LINE.match(line)
        relative = match and relativize_record_path(match.group(2), roots)
        return None if relative is None else match.group(1) + relative

    def observation(line):
        if not line.strip():
            return None
        try:
            record = json.loads(line)
        except json.JSONDecodeError:
            return None
        if not isinstance(record, dict) or not isinstance(record.get("input"), str):
            return None

        def field(match):
            try:
                value = json.loads('"' + match.group(2) + '"')
            except json.JSONDecodeError:
                return match.group(0)
            relative = relativize_record_path(value, roots)
            if relative is None:
                return match.group(0)
            return match.group(1) + json.dumps(relative, ensure_ascii=False)[1:-1] + match.group(3)

        rewritten = OBSERVATION_PATH_FIELD.sub(field, record["input"])
        if rewritten == record["input"]:
            return None
        record["input"] = rewritten
        return json.dumps(record, ensure_ascii=False, separators=(",", ":"))

    handoffs = root / "docs" / "handoffs"
    conversations = root / "conversations"
    targets = [
        ("핸드오프 헤더", header, sorted(handoffs.glob("*.md")) if handoffs.is_dir() else []),
        ("도구 로그", toollog, sorted(conversations.glob("*-toollog.md")) if conversations.is_dir() else []),
        ("관찰 로그", observation, [p for p in (root / "memory" / kind / "observations.jsonl"
                                              for kind in ("gotchas", "learned")) if p.is_file()]),
    ]
    for kind, rewrite, paths in targets:
        for path in paths:
            raw = read(path)
            new, hits = _rewrite_lines(raw, rewrite)
            if hits:
                counts[kind] += hits
                changes.append((path, raw, new))

    # 기억 본문은 보고만 한다. 명령 예시·설명 속 경로를 바꾸는 것은 사람의 판단이다.
    prose = 0
    for path in memory_files(root):
        for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
            if any(relativize_record_path(token, roots) is not None
                   for token in ABSOLUTE_PATH_TOKEN.findall(line)):
                prose += 1

    mechanical = sum(counts.values())
    summary = " / ".join(f"{kind} {count}{'개' if kind == '핸드오프 헤더' else '줄'}"
                         for kind, count in counts.items())
    notes = []
    if elsewhere:
        notes.append(f"다른 위치를 가리키는 헤더 {elsewhere}개는 그대로 둠 (중첩·분리·전신 프로젝트일 수 있음)")
    if prose:
        notes.append(f"기억 본문 {prose}줄은 보고만 (명령 예시·설명일 수 있어 사람이 판단)")
    suffix = "".join(f" / {note}" for note in notes)

    if not mechanical:
        report.add("WARN" if prose else "OK", "기록 안의 절대경로",
                   "핸드오프 헤더·도구 로그·관찰 로그의 루트 안 경로는 모두 상대경로" + suffix)
        return

    if fix:
        skipped = []
        for path, raw, new in changes:
            original = raw.encode("utf-8", errors="surrogateescape")
            if not replace_memory_file(root, path, original, new):
                skipped.append(path.relative_to(root).as_posix())
        if skipped:
            report.add("WARN", "기록 안의 절대경로",
                       f"동시 변경·링크로 보정 보류 {len(skipped)}개: {', '.join(skipped[:5])}" + suffix,
                       "다른 쓰기가 끝난 뒤 --fix 로 남은 경로를 확인합니다.")
            return
        report.add("WARN" if prose else "OK", "기록 안의 절대경로",
                   f"보정함: {summary} → 루트 기준 상대경로 (원본은 .bak-<시각>)" + suffix,
                   "루트 밖 경로는 다른 곳을 건드렸다는 정보이므로 그대로 두었습니다.")
        return

    report.add("WARN", "기록 안의 절대경로", summary + suffix,
               "프로젝트를 옮기거나 다른 컴퓨터에서 열면 옛 위치를 가리킵니다. "
               "--fix 로 루트 기준 상대경로로 바꿉니다 (파일별 .bak-<시각>, 줄 수 보존, 루트 밖 경로는 그대로).")


def run_sibling(script: str, root: Path, extra=()) -> tuple:
    """옆 스크립트를 그대로 호출한다. 판정 로직을 닥터가 복제하면 둘이 갈라진다."""
    path = SCRIPTS / script
    if not path.is_file():
        return None, f"{script} 없음"
    try:
        result = subprocess.run(
            [sys.executable, str(path), "--project-root", str(root), *extra],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=300)
    except (OSError, subprocess.SubprocessError) as error:
        return 2, f"{script} 실행 실패: {error}"
    return result.returncode, (result.stdout or "") + (result.stderr or "")


def check_anchors(root: Path, report: Report) -> None:
    code, out = run_sibling("check_memory_anchors.py", root, ["--limit", "0"])
    if code is None:
        report.add("WARN", "코드 앵커", out)
        return
    match = re.search(r'실재하지 않는 앵커 (\d+)개 \(전체의 (\d+)%\)', out)
    checked = re.search(r'코드 앵커 (\d+)개를 확인', out)
    contextual = re.search(r'현재 파일 존재 검증에서 분리한 참조 (\d+)개', out)
    context_note = f" / 별도 문맥 확인 {contextual.group(1)}개 (존재 여부 미판정)" if contextual else ""
    if code not in (0, 1) or (code == 1 and not match):
        report.add("FAIL", "코드 앵커", f"검사 실패 (exit {code}): {out[:500]}")
        return
    if not checked and not match and "검사할 기억 파일이 없습니다" not in out:
        report.add("WARN", "코드 앵커", "검사 결과를 확인할 수 없습니다: " + out[:500])
        return
    if match:
        report.add("WARN", "코드 앵커",
                   f"검사 {checked.group(1) if checked else '?'}회 / 찾지 못한 파일 참조 {match.group(1)}개" + context_note,
                   "check_memory_anchors.py 로 목록과 이동 후보를 확인하세요. 수정은 사람이 판단합니다.")
    else:
        report.add("WARN" if contextual else "OK", "코드 앵커",
                   (checked.group(0) if checked else "확인할 앵커 없음") + " — 검사 대상에서 누락 없음" + context_note)


def check_observation_classification(root: Path, report: Report) -> None:
    code, out = run_sibling("reclassify_observations.py", root)
    if code is None:
        report.add("WARN", "관찰 분류", out)
        return
    match = re.search(r'옮길 것 (\d+)줄', out)
    if code != 0:
        report.add("FAIL", "관찰 분류", f"검사 실패 (exit {code}): {out[:500]}")
        return
    unparsed = re.search(r'파싱 못 해 그대로 두는 줄 (\d+)줄', out)
    if (unparsed and int(unparsed.group(1))) or (not match and "관찰 로그가 없습니다" not in out):
        report.add("WARN", "관찰 분류", "검사 미완료: " + out[:500])
        return
    if match and int(match.group(1)) > 0:
        report.add("WARN", "관찰 분류",
                   f"옛 훅이 실패로 오분류한 관찰 {match.group(1)}줄이 gotchas에 남아 있습니다",
                   "reclassify_observations.py --apply 로 learned로 옮깁니다 (백업 자동 생성).")
    else:
        report.add("OK", "관찰 분류", "성공 근거가 확인된 이동 대상 없음 (남은 관찰의 정확성은 미확인)")


def earliest_date(paths) -> str:
    """파일명 앞의 날짜를 우선 쓰고, 없으면 수정 시각으로 대신한다."""
    dates = []
    for path in paths:
        match = re.match(r'(\d{4}-\d{2}-\d{2})', path.name)
        if match:
            dates.append(match.group(1))
        else:
            dates.append(datetime.fromtimestamp(path.stat().st_mtime).date().isoformat())
    return min(dates) if dates else ""


def check_record_coverage(root: Path, report: Report) -> None:
    """기록이 프로젝트 시작까지 거슬러 가는가.

    "언제부터 남아 있나"는 "얼마나 자세히 남아 있나"와 다른 질문이다. 기억·핸드오프는
    대개 도입 시점부터 시작하므로 초기 구간은 통째로 비어 있고, 그 구간을 메울 수 있는
    것은 git 커밋뿐이다. memory/와 docs/가 git 추적 밖이라 이 비대칭을 놓치기 쉽다.
    """
    def git(*args):
        try:
            result = subprocess.run(["git", "-C", str(root), *args], capture_output=True,
                                    text=True, encoding="utf-8", errors="replace", timeout=30)
            return result.stdout.strip() if result.returncode == 0 else ""
        except (OSError, subprocess.SubprocessError):
            return ""

    first_commit = git("log", "--reverse", "--format=%ad", "--date=short")
    first_commit = first_commit.splitlines()[0] if first_commit else ""

    layers = {
        "conversations": sorted((root / "conversations").glob("*.md"))
        if (root / "conversations").is_dir() else [],
        "memory": list(memory_files(root))
        if (root / "memory").is_dir() else [],
        "handoffs": sorted((root / "docs" / "handoffs").glob("*.md"))
        if (root / "docs" / "handoffs").is_dir() else [],
    }
    starts = {name: earliest_date(paths) for name, paths in layers.items() if paths}

    if not starts:
        report.add("WARN", "기록 커버리지", "대화·기억·핸드오프가 모두 비어 있습니다",
                   "git 커밋 이력이 유일한 기록입니다.")
        return

    detail = [" · ".join(f"{name} {date}" for name, date in sorted(starts.items(), key=lambda kv: kv[1]))]
    hint, level = None, "OK"

    if not first_commit:
        detail.insert(0, "git 이력 없음")
    else:
        subjects = git("log", "--format=%s").splitlines()
        conventional = sum(
            1 for s in subjects
            if re.match(r'^(feat|fix|chore|docs|refactor|test|perf|build|ci)(\(.+\))?!?:', s))
        share = round(conventional * 100 / len(subjects)) if subjects else 0
        detail.insert(0, f"프로젝트 시작 {first_commit} (커밋 {len(subjects)}개, conventional {share}%)")

        earliest = min(starts.values())
        try:
            gap = (datetime.fromisoformat(earliest) - datetime.fromisoformat(first_commit)).days
        except ValueError:
            gap = 0
        if gap > 30:
            level = "WARN"
            detail.append(f"가장 이른 기록까지 {gap}일 공백")
            hint = (f"{first_commit} ~ {earliest} 구간은 기억·핸드오프에 없습니다. "
                    f"그 시기의 설계 의도는 git 커밋 메시지로만 복원됩니다"
                    + (f" (conventional {share}%라 기계적으로 읽힙니다)." if share >= 50 else "."))

    report.add(level, "기록 커버리지", " / ".join(detail), hint)


def check_history_recoverability(root: Path, report: Report) -> None:
    """처음 보는 프로젝트에서 "여기까지 어떻게 왔는가"를 얼마나 되살릴 수 있는가.

    구조 점검만으로는 "태그가 54개 비었다"까지밖에 못 간다. 정작 필요한 것은
    설계 의도와 변경 내력인데, 그것은 핸드오프에 흩어져 있다. 그래서 복원 경로가
    실제로 열려 있는지를 측정한다 — 없으면 없다고 말해야 다른 경로를 찾는다.
    """
    directory = root / "docs" / "handoffs"
    files = sorted(directory.glob("*.md")) if directory.is_dir() else []
    if not files:
        report.add("WARN", "역사 복원", "핸드오프가 없어 변경 내력을 되살릴 수 없습니다",
                   "설계 산출물(docs/specs, adr)이 있으면 그쪽을 읽으세요.")
        return

    names = {f.name for f in files}
    chained = origins = 0
    for path in files:
        text = path.read_text(encoding="utf-8", errors="replace")
        match = re.search(r'\*\*Continues from\*\*\s*:\s*(.+)', text)
        if match and not re.match(r'(?i)\s*none', match.group(1)):
            ref = re.search(r'\(\./([^)]+)\)|\[([^\]]+\.md)\]', match.group(1))
            target = (ref.group(1) or ref.group(2)) if ref else None
            if target in names:
                chained += 1
        if re.search(r'#{1,6}\s*Origin', text, re.I):
            origins += 1

    dates = sorted(re.match(r'(\d{4}-\d{2}-\d{2})', f.name).group(1)
                   for f in files if re.match(r'\d{4}-\d{2}-\d{2}', f.name))
    span = f"{dates[0]} ~ {dates[-1]}" if dates else "날짜 미상"

    # 계보 복원 폭은 수확기에게 직접 묻는다. 여기서 다시 세면 둘이 갈라진다.
    code, out = run_sibling("harvest_lineage.py", root, ["--limit", "0"])
    if code != 0:
        report.add("WARN" if code is None else "FAIL", "역사 복원",
                   f"계보 검사 미완료 (exit {code}): {out[:500]}")
        return
    files_with_changes = re.search(r'(\d+)개 핸드오프 중 (\d+)개에 변경 기록 존재', out or "")
    lineage = re.search(r'고유 파일 (\d+)개 / 계보 성립\(2회 이상\) (\d+)개', out or "")

    design = {name: len(list((root / "docs" / name).glob("*")))
              for name in ("specs", "adr", "flow-diagrams")
              if (root / "docs" / name).is_dir()}

    detail = [f"핸드오프 {len(files)}개 / 기록 범위 {span}"]
    if files_with_changes:
        covered = int(files_with_changes.group(2))
        detail.append(f"변경 이력 보유 {covered}개 ({round(covered * 100 / len(files))}%)")
    if lineage:
        detail.append(f"계보 복원 가능 파일 {lineage.group(1)}개 (2회 이상 {lineage.group(2)}개)")
    detail.append(f"체인 연결 {chained}/{len(files)} · Origin {origins}개")
    if design:
        detail.append("설계 산출물 " + ", ".join(f"{k} {v}" for k, v in design.items()))

    # 체인이 끊겨 있어도 파일 계보가 살아 있으면 인과는 따라갈 수 있다.
    weak_chain = chained < len(files) * 0.2
    hint = None
    if weak_chain:
        hint = ("핸드오프 체인이 거의 없습니다. 순서는 날짜로, 인과는 파일 계보로 따라가세요 — "
                "harvest_lineage.py --file <경로> 가 그 파일의 변경 내력을 복원합니다.")
    report.add("WARN" if weak_chain else "OK", "역사 복원", " / ".join(detail), hint)


def check_handoffs(root: Path, report: Report) -> None:
    directory = root / "docs" / "handoffs"
    if not directory.is_dir():
        report.add("WARN", "핸드오프", "docs/handoffs/ 없음")
        return
    files = sorted(directory.glob("*.md"))
    if not files:
        report.add("WARN", "핸드오프", "핸드오프가 0개입니다")
        return
    newest = max(files, key=lambda p: p.name)
    has_origin = re.search(r'#{1,6}\s*Origin', newest.read_text(encoding="utf-8", errors="replace"), re.I)
    report.add("OK", "핸드오프",
               f"{len(files)}개 / 최신 {newest.name}" + ("" if has_origin else " (Origin 없음 — 규칙 도입 이전)"))


# ── 줄기와 증거 ────────────────────────────────────────────────────────
# 기억은 주장이고 대화는 증거인데, 둘을 잇는 링크를 아무도 검사하지 않았다.
# 아래 세 검사는 그 링크의 유무·유효성과, 링크가 없어 흙으로 남은 대화를 본다.

STRUCTURE_KEYS = ("evidence", "alternatives", "depends-on", "sources", "files")
ANCHOR_RE = re.compile(
    r'(?<![\w/])((?:skills|hooks|scripts|src|lib|app|tests?|docs)/[A-Za-z0-9_./\-]+\.[A-Za-z0-9]{1,6})')
DECISION_WORDS = re.compile(r'결정|폐기|기각|대신|탈락|채택|바꾸|방침|원칙|superseded', re.I)


def structured_lines(block: str) -> dict:
    """항목이 들고 있는 구조 줄. `files:`처럼 백틱으로 감싼 형태도 같이 읽는다."""
    found = {}
    for key in STRUCTURE_KEYS:
        match = meta_line(re.escape(key), r'\s*(.*)$').search(block)
        if match:
            found[key] = match.group(1).strip()
    return found


def entry_status(block: str) -> str | None:
    """항목의 수명. 명시된 `status:` 줄만 인정한다.

    본문 어딘가의 SUPERSEDED는 하위 결정 하나가 바뀐 것일 수 있어 항목의 상태가 아니다.
    추측으로 상태를 정하면 살아 있는 결정을 죽은 것으로 보고하게 된다.
    """
    match = meta_line('status', r'\s*(.*)$').search(block)
    if not match:
        return None
    value = match.group(1).upper()
    if "SUPERSEDED" in value:
        return "SUPERSEDED"
    if "CURRENT" in value:
        return "CURRENT"
    return None


def local_link_targets(block: str):
    """같은 저장소 안을 가리키는 링크만. 외부 URL과 문서 내 앵커는 검사 대상이 아니다."""
    for _, target in re.findall(r'\[([^\]]*)\]\(([^)]+)\)', block):
        text = target.strip().strip("<>")
        if not text or text.startswith("#") or re.match(r'^[A-Za-z][A-Za-z0-9+.-]*:', text):
            continue
        yield text


def memory_link_target(root: Path, source: Path, target: str):
    """Resolve explicit document/root paths and the old .claude/conversations alias.

    Never search by basename or choose between different existing files.
    """
    value = target.strip().strip("<>")
    if not value or value.startswith("#") or re.match(r'^[A-Za-z][A-Za-z0-9+.-]*:', value):
        return None, "ignored"
    name = unquote(value.partition("#")[0])
    if not name.lower().endswith(".md"):
        return None, "ignored"
    candidates = [source.parent / name, root / name]
    legacy = re.fullmatch(r'(?:\./|\.\./)*\.claude/conversations/([^/]+\.md)', name)
    if legacy:
        candidates.append(root / "conversations" / legacy.group(1))
    found = set()
    for candidate in candidates:
        try:
            resolved = candidate.resolve()
        except (OSError, RuntimeError):
            return None, "unresolved-path"
        if not resolved.is_relative_to(root.resolve()):
            if candidate.is_file():
                return None, "outside-project"
            continue
        if resolved.is_file():
            found.add(resolved)
    if len(found) == 1:
        return next(iter(found)), "resolved"
    return None, "ambiguous" if found else "missing"


def replace_memory_file(root: Path, path: Path, original: bytes, changed: str) -> bool:
    """Back up exact bytes, preserve concurrent changes, then atomically replace."""
    with memory_write_lock(root):
        return _replace_checked(root, path, original, changed)


def _replace_checked(root: Path, path: Path, original: bytes, changed: str) -> bool:
    require_project_path(root, path)
    if path.is_symlink() or path.read_bytes() != original:
        return False
    backup = path.with_name(path.name + ".bak-" + datetime.now().strftime("%Y%m%d-%H%M%S-%f"))
    require_project_path(root, backup)
    with backup.open("xb") as stream:
        stream.write(original)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".mnemo-upgrade-", delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(changed.encode("utf-8", errors="surrogateescape"))
        if path.read_bytes() != original:
            return False
        os.replace(temporary, path)
        temporary = None
        return True
    finally:
        if temporary is not None:
            require_project_path(root, temporary)
            temporary.unlink()


def upgrade_memory_format(root: Path, report: Report, fix: bool = False) -> None:
    """Promote existing public references to evidence without inventing decisions."""
    blocks_by_path = {}
    for path, block in iter_entry_blocks(root, exclude_private=True):
        blocks_by_path.setdefault(path, []).append(block)
    proposed, repaired, links, evidence, pending = 0, 0, 0, 0, []
    link_pattern = re.compile(r'\[[^\]\n]*\]\((?P<target>[^)\n]+)\)')
    for path, blocks in blocks_by_path.items():
        original = path.read_bytes()
        try:
            raw = original.decode("utf-8")
        except UnicodeDecodeError:
            pending.append(f"{path.name}: UTF-8 확인 필요")
            continue
        edits, cursor = [], 0
        for block in blocks:
            # iter_entry_blocks reads universal newlines; recover offsets in original bytes.
            match = re.compile(re.escape(block).replace("\\\n", r"\r?\n")).search(raw, cursor)
            if match is None:
                pending.append(f"{path.name}: 항목 경계 확인 필요")
                continue
            start, end = match.span()
            cursor = end
            content = match.group()
            clean = mask_fences(mask_private(content))
            references = []
            for link in link_pattern.finditer(clean):
                target = link.group("target")
                resolved, reason = memory_link_target(root, path, target)
                if reason == "ignored":
                    continue
                if resolved is None:
                    pending.append(f"{path.name}: {reason} ({target})")
                    continue
                fragment = target.strip().strip("<>").partition("#")[2]
                suffix = "#" + fragment if fragment else ""
                canonical = os.path.relpath(resolved, path.parent.resolve()).replace("\\", "/") + suffix
                if target.strip().startswith("<"):
                    canonical = "<" + canonical + ">"
                if canonical != target:
                    edits.append((start + link.start("target"), start + link.end("target"), canonical))
                    links += 1
                line_start = clean.rfind("\n", 0, link.start()) + 1
                line = clean[line_start:link.start()]
                if (resolved.relative_to(root.resolve()).parts[0] == "conversations"
                        and re.match(r'^\s*(?:[-*]\s*)?[`*]*(?:참조|근거|출처|evidence)[`*]*\s*:', line, re.I)):
                    reference = resolved.relative_to(root.resolve()).as_posix() + suffix
                    if reference not in references:
                        references.append(reference)
            if not references or "evidence" in structured_lines(clean):
                continue
            hs = headings(clean)
            head = clean[:hs[1][0]] if len(hs) > 1 else clean
            meta = list(meta_line('tags|date|source', r'[^\n]*(?:\n|$)').finditer(head))
            if not meta:
                pending.append(f"{path.name}: evidence 삽입 위치 확인 필요")
                continue
            at = meta[-1].end()
            newline = "\r\n" if "\r\n" in content else "\n"
            addition = ("" if content[:at].endswith("\n") else newline)
            addition += "evidence: " + "; ".join(references) + newline
            edits.append((start + at, start + at, addition))
            evidence += 1
        if not edits:
            continue
        proposed += 1
        changed = raw
        for start, end, replacement in sorted(edits, reverse=True):
            changed = changed[:start] + replacement + changed[end:]
        if fix:
            try:
                if replace_memory_file(root, path, original, changed):
                    repaired += 1
                else:
                    pending.append(f"{path.name}: 별칭·동시 변경 확인 필요")
            except OSError:
                pending.append(f"{path.name}: 쓰기 실패, 원본·백업 확인 필요")
    detail = f"대상 파일 {proposed}개 / 링크 경로 {links}개 · evidence 승격 {evidence}개"
    if fix:
        detail += f" / 보정함 {repaired}개 (파일별 원본 .bak 백업)"
    detail += f" / 확인 필요 {len(pending)}개"
    hint = ("--upgrade-memory로 현재 기억 형식에 맞춰 보정합니다. " if proposed and not fix else "")
    if pending:
        hint += "추측·자동 재번호화 없이 원본 유지: " + "; ".join(pending[:3])
    report.add("WARN" if pending or (proposed and not fix) else "OK", "기억 형식 갱신", detail, hint or None)


def check_entry_evidence(root: Path, report: Report) -> dict:
    """주장에는 증거로 가는 문이 있어야 한다.

    항목만 읽고 "그렇게 정했구나"까지는 가도, 의심이 들 때 내려갈 곳이 없으면 같은 논쟁을
    처음부터 다시 한다. 링크가 열리는지, 코드 앵커가 산문에만 있는지를 본다.
    본문의 경로만 있는 항목은 구조 줄로 승격할 후보로 센다.
    """
    entries = list(iter_entry_blocks(root))
    metrics = {"entries": len(entries), "evidence": 0, "dead_links": 0, "prose_only": 0}
    if not entries:
        report.add("WARN", "항목 증거", "정제 기억 항목이 없습니다")
        return metrics

    dead_examples, prose_examples = [], []
    for path, block in entries:
        clean = without_fences(mask_private(block))
        keys = structured_lines(clean)
        if "evidence" in keys:
            metrics["evidence"] += 1
        for target in local_link_targets(clean):
            resolved = (path.parent / unquote(target.split("#")[0])).resolve()
            if not resolved.exists():
                metrics["dead_links"] += 1
                if len(dead_examples) < 5:
                    dead_examples.append(f"{path.name} → {target}")
        if "files" not in keys and ANCHOR_RE.search(clean):
            metrics["prose_only"] += 1
            if len(prose_examples) < 3:
                prose_examples.append(path.name)

    detail = (f"항목 {metrics['entries']}개 / evidence 줄 {metrics['evidence']} · "
              f"열리지 않는 링크 {metrics['dead_links']} · 앵커가 산문에만 {metrics['prose_only']}")
    if dead_examples:
        detail += " / " + ", ".join(dead_examples)
    hint = None
    if metrics["dead_links"]:
        hint = ("링크 대상이 옮겨졌거나 사라졌습니다. 항목은 지우지 말고 경로를 고치거나 "
                "`소실`로 표시하세요 — 판정은 사람이 합니다.")
    elif metrics["prose_only"]:
        hint = (f"--promote-structure로 분할 항목 본문에 있는 실제 파일 경로를 `files:` 줄에 기록할 수 있습니다 "
                f"(예: {', '.join(prose_examples)}).")
    report.add("FAIL" if metrics["dead_links"] else ("WARN" if metrics["prose_only"] else "OK"),
               "항목 증거", detail, hint)
    return metrics


STATUS_LINE = meta_line('status')
DEPENDS_ON = re.compile(r'(?i)depends-on[`*]*\s*:([^\n]*)')
SUPERSEDES_LINE = re.compile(r'(?i)\bsupersedes[`*]*\s*:([^\n]*)')
WIKI_NAME = re.compile(r'\[\[([^\]|#]+)\]\]')
# 이유를 찾을 때 건너뛰는 메타 줄. superseded-by는 뺀다 — 그 줄 안에 이유를 잇는 표기가 많다.
REASON_SKIP = meta_line('status|supersedes|tags|date|source|depends-on|files|sources|evidence|'
                        'alternatives|reopen-when|last_verified')
HEADING_LINE = re.compile(r'^\s{0,3}#{1,6}\s')
REASON_LEAD = re.compile(r"(?i)^\s*(?:[-*>]\s*)?[`*]*(?:(?:변경|대체|교체)\s*이유|이유|후속|정정|reason|why)(?![\w가-힣])"
                         r"|^\s*(?:[-*>]\s*)?20\d\d-\d\d-\d\d(?!\d)")


def _has_reason_near(lines: list, index: int, limit: int = 3) -> bool:
    """교체 표시 근처에 이유가 있는가.

    표시 줄부터 3줄 안의 이유는 그대로 인정한다. 더해서, 다음 소제목 전까지 빈 줄·메타 줄을 뺀
    내용 줄 `limit`개 안에 이유 표시로 시작하는 줄이 있으면 이유가 있다 — 상태·링크 줄 뒤에
    빈 줄을 두고 이유를 쓰는 머리가 흔하다. 창만 넓히면 이유 없이 이어지는 옛 본문(`- 결정: …`)이
    길이 조건으로 통과해 진짜 결손을 놓친다.
    """
    if _has_reason(" ".join(lines[index:index + 3])):
        return True
    seen = 0
    for line in lines[index + 1:]:
        if HEADING_LINE.match(line):
            break
        if not line.strip() or REASON_SKIP.match(line):
            continue
        seen += 1
        if REASON_LEAD.match(line) and _has_reason(line):
            return True
        if seen >= limit:
            break
    return False


def check_decision_reasons(root: Path, report: Report) -> dict:
    """무엇으로 바뀌었나는 링크가 답하지만, 왜 바뀌었나는 아무도 검사하지 않았다.

    이유 없는 교체는 다음 세션이 "그냥 그렇게 정했나 보다"로 읽고, 조건이 바뀌어도
    알아차리지 못한다. 그리고 기대던 결정이 뒤집히면 그 위에 선 결정도 흔들리는데,
    지금은 조용히 CURRENT인 채 낡는다.
    """
    entries = list(iter_entry_blocks(root))
    metrics = {"status_missing": 0, "supersede_total": 0, "supersede_no_reason": 0, "stale_depends": 0,
               "depends_cycle": 0, "depends_missing": 0}
    if not entries:
        return metrics

    # 상태는 기록을 가리킬 수 있는 모든 이름(entry_names)으로 둔다. 다항목 파일은 기록마다 stem이
    # 같아서, stem으로만 두면 마지막 기록의 상태가 앞의 것을 덮는다.
    status_of, no_reason, shaky, cycles, missing = {}, [], [], [], []
    for path, block in entries:
        clean = without_fences(block)
        status = entry_status(clean)
        if status is None:
            metrics["status_missing"] += 1
        for name in entry_names(path, block):
            status_of.setdefault(name, []).append(status)
        # 교체 '사건'은 본문의 표시다. `status:` 줄은 그 결과를 선언할 뿐이라 따로 세지 않는다
        # (둘 다 세면 항목 하나가 두 건으로 보인다). 본문에 표시가 없을 때만 선언을 사건으로 본다.
        lines = clean.splitlines()
        is_status = [bool(STATUS_LINE.match(line)) for line in lines]
        events = [i for i, line in enumerate(lines) if "SUPERSEDED" in line and not is_status[i]]
        if not events:
            events = [i for i, line in enumerate(lines) if "SUPERSEDED" in line]
        for index in events:
            metrics["supersede_total"] += 1
            if not _has_reason_near(lines, index):
                metrics["supersede_no_reason"] += 1
                if len(no_reason) < 5:
                    no_reason.append(f"{path.name}:{index + 1}")
    # 항목으로 못 읽힌 기억 파일도 실재하는 대상이다. 상태는 모르므로 흔들림으로는 세지 않는다.
    for path in memory_files(root):
        status_of.setdefault(path.stem, [None])

    for path, block in entries:
        clean = without_fences(block)
        depends = [name for line in DEPENDS_ON.findall(clean) for name in WIKI_NAME.findall(line)]
        # 다항목 파일은 파일 이름만으로 어느 기록인지 모른다. `### NNN-slug` 이름을 덧붙인다.
        legacy = sorted(entry_names(path, block) - {path.stem})
        where = f"{path.name} › {legacy[0]}" if legacy else path.name
        # 열리지 않는 의존은 상태와 무관하게 센다. 비슷한 이름으로 잇는 것은 사람의 몫이다.
        for name in depends:
            if name not in status_of:
                metrics["depends_missing"] += 1
                if len(missing) < 3:
                    missing.append(f"{where} → {name}")
        if entry_status(clean) != "CURRENT":
            continue
        replaced = {name for line in SUPERSEDES_LINE.findall(clean) for name in WIKI_NAME.findall(line)}
        for name in depends:
            # 이름 하나가 상태가 다른 여러 기록을 가리키면 고르지 않는다.
            if set(status_of.get(name, ())) != {"SUPERSEDED"}:
                continue
            metrics["stale_depends"] += 1
            if len(shaky) < 5:
                shaky.append(f"{where} → {name}")
            # 일부만 대체하고 나머지에 기대는 것은 정상이다. 통째로 대체한 항목에 기댈 때만 순환이다.
            if name in replaced:
                metrics["depends_cycle"] += 1
                if len(cycles) < 3:
                    cycles.append(f"{where} → {name}")

    detail = (f"SUPERSEDED {metrics['supersede_total']}건 중 이유 없음 {metrics['supersede_no_reason']} · "
              f"status 줄 없음 {metrics['status_missing']}/{len(entries)} · "
              f"기대던 결정이 뒤집힌 CURRENT {metrics['stale_depends']}"
              f"(그중 대체한 항목에 기댐 {metrics['depends_cycle']}) · "
              f"기대는 대상 없음 {metrics['depends_missing']}")
    if no_reason:
        detail += " / 이유 없음: " + ", ".join(no_reason)
    if shaky:
        detail += " / 재검토: " + ", ".join(shaky)
    if cycles:
        detail += " / 대체하며 기댐: " + ", ".join(cycles)
    if missing:
        detail += " / 대상 없음: " + ", ".join(missing)
    hints = []
    if metrics["depends_cycle"]:
        hints.append("대체한 항목은 기대는 대상에서 빼고, 이어받는 범위는 supersedes 줄에 적으세요.")
    if metrics["stale_depends"]:
        hints.append("기대던 항목이 바뀌었습니다. 위 CURRENT 항목이 아직 유효한지 확인하세요.")
    if metrics["depends_missing"]:
        hints.append("depends-on이 없는 항목을 가리킵니다. 이름이 비슷하다고 추측해 잇지 말고 "
                     "사람이 실제 대상을 정하세요.")
    if metrics["supersede_no_reason"]:
        hints.append("바꾼 이유는 되살릴 수 없습니다 — 그 결정을 내린 세션의 대화가 유일한 근거입니다. "
                     "닥터는 이유를 지어내지 않습니다; 위 위치를 사람이 채워야 합니다.")
    level = "WARN" if hints else "OK"
    report.add(level, "결정 계보", detail, " / ".join(hints) or None)
    return metrics


def check_open_decisions(root: Path, report: Report) -> dict:
    """살아 있는 결정이 자기를 뒤집을 조건을 말하는가.

    `CURRENT`는 "아직 맞다"가 아니라 "아직 대체되지 않았다"는 뜻이다. 반박할 수 없는 결정은
    아무도 반박하지 않는 한 영원히 현재로 남고, 그러면 결정이 아니라 관습이 된다.
    그래서 각 항목은 **무엇이 바뀌면 다시 보는지**를 말해야 한다. 만료일이 아니다 —
    오래됐다고 무효가 되는 것이 아니라, 되돌릴 조건을 남겨 논쟁이 0이 아니라
    중간에서 다시 시작되게 하는 것이다. 말할 조건이 정말 없으면 `none — <이유>`로 적는다.

    외부 사실(공식 문서·다른 런타임의 동작)에 기댄 결정은 우리가 아무것도 안 해도 낡는다.
    그런 항목에는 `last_verified:`를 함께 본다 — 실측으로 확인한 마지막 날이다.
    """
    entries = list(iter_entry_blocks(root))
    metrics = {"live": 0, "reopen_missing": 0, "external": 0, "verify_stale": 0}
    if not entries:
        return metrics

    closed, stale = [], []
    today = datetime.now()
    for path, block in entries:
        clean = without_fences(block)
        if entry_status(clean) == "SUPERSEDED":
            continue
        metrics["live"] += 1
        if not meta_line('reopen-when').search(clean):
            metrics["reopen_missing"] += 1
            if len(closed) < 5:
                closed.append(path.name)
        # 외부 사실에 기댄 결정만 재확인 대상이다. 우리 설계는 시간으로 낡지 않는다.
        if not (re.search(r'(?i)https?://', clean) or meta_line('sources').search(clean)):
            continue
        metrics["external"] += 1
        # `last_verified:` 2026-09-20 처럼 콜론 뒤에 백틱이 남는 표기를 함께 받는다.
        verified = meta_line('last_verified', r'[`*\s]*(\d{4}-\d{2}-\d{2})').search(clean)
        if not verified:
            metrics["verify_stale"] += 1
            if len(stale) < 5:
                stale.append(f"{path.name}(미확인)")
            continue
        try:
            age = (today - datetime.strptime(verified.group(1), "%Y-%m-%d")).days
        except ValueError:
            continue
        if age > EXTERNAL_VERIFY_DAYS:
            metrics["verify_stale"] += 1
            if len(stale) < 5:
                stale.append(f"{path.name}({age}일)")

    detail = (f"살아 있는 결정 {metrics['live']}개 중 되돌릴 조건 없음 {metrics['reopen_missing']} · "
              f"외부 사실에 기댄 것 {metrics['external']} 중 재확인 필요 {metrics['verify_stale']}")
    if closed:
        detail += " / 조건 없음: " + ", ".join(closed)
    if stale:
        detail += " / 재확인: " + ", ".join(stale)
    hint = None
    if metrics["reopen_missing"]:
        hint = ("`reopen-when:`은 만료일이 아니라 **되돌릴 조건**입니다. 무엇이 바뀌면 다시 보는지 적으면 "
                "다음 사람이 0이 아니라 그 지점에서 논쟁을 시작합니다. 정말 없으면 `none — <이유>`로 적으세요.")
    elif metrics["verify_stale"]:
        hint = (f"외부 사실은 우리가 아무것도 안 해도 낡습니다. 실측으로 다시 확인하고 "
                f"`last_verified:`를 갱신하세요 (기준 {EXTERNAL_VERIFY_DAYS}일).")
    level = "WARN" if (metrics["reopen_missing"] or metrics["verify_stale"]) else "OK"
    report.add(level, "열린 결정", detail, hint)
    return metrics


def _has_reason(context: str) -> bool:
    """교체 표시 옆에 이유가 남아 있는가. 표시·링크·날짜를 걷어낸 나머지로 본다."""
    text = re.sub(r'~~.*?~~', ' ', context)
    text = re.sub(r'\[\[[^\]]*\]\]|\[[^\]]*\]\([^)]*\)|\[[^\]]*\]', ' ', text)
    text = re.sub(r'(?i)superseded-by|supersedes|superseded|current', ' ', text)
    text = re.sub(r'#[\w-]+|20\d\d-\d\d-\d\d', ' ', text)
    text = re.sub(r'[^\w가-힣]+', '', text)
    return len(text) >= 12


def check_unattached_conversations(root: Path, report: Report, ignored: set) -> dict:
    """어느 줄기에도 안 붙은 대화.

    핸드오프도 없고, 어느 항목의 증거로도 인용되지 않았고, 그날 고친 파일이 어느 앵커와도
    겹치지 않는 날이다. 전부 캐내라는 뜻이 아니다 — 결정 어휘가 많은 날부터 보라는 목록이다.
    놓치는 날은 한가한 날이 아니라 바쁜 날이라서, 가장 중요한 결정이 여기 숨는다.
    """
    conversations = root / "conversations"
    metrics = {"conv_days": 0, "unattached_days": 0, "signal_days": 0}
    if not conversations.is_dir():
        report.add("OK", "미부착 대화", "conversations/ 없음 (검사 대상 없음)")
        return metrics

    days = sorted({p.name[:10] for p in conversations.glob("*.md")
                   if re.match(r'\d{4}-\d{2}-\d{2}', p.name)})
    metrics["conv_days"] = len(days)
    if not days:
        report.add("OK", "미부착 대화", "대화 기록이 없습니다")
        return metrics

    attached = {p.name[:10] for p in (root / "docs" / "handoffs").glob("*.md")} \
        if (root / "docs" / "handoffs").is_dir() else set()
    anchors = set()
    for path, block in iter_entry_blocks(root):
        clean = without_fences(block)
        attached |= set(re.findall(r'conversations[/\\](\d{4}-\d{2}-\d{2})', clean))
        for line in clean.splitlines():
            if re.search(r'(?i)^\s*(?:[-*]\s*)?[`*]*evidence', line):
                attached |= set(re.findall(r'(\d{4}-\d{2}-\d{2})', line))
        anchors |= {m.lower() for m in ANCHOR_RE.findall(clean)}

    if anchors:
        for log in sorted((root / "memory").glob("*/observations.jsonl")):
            for line in log.read_text(encoding="utf-8", errors="replace").splitlines():
                if '"Edit"' not in line and '"Write"' not in line:
                    continue
                try:
                    record = json.loads(line)
                except ValueError:
                    continue
                day = str(record.get("timestamp", ""))[:10]
                if day in attached or not day:
                    continue
                payload = record.get("input")
                if isinstance(payload, str):
                    try:
                        payload = json.loads(payload)
                    except ValueError:
                        continue
                if not isinstance(payload, dict):
                    continue
                raw = str(payload.get("file_path") or "").replace("\\", "/").lower()
                if raw and any(raw.endswith(anchor) for anchor in anchors):
                    attached.add(day)

    unattached = [d for d in days if d not in attached and d not in ignored]
    metrics["unattached_days"] = len(unattached)

    scored = []
    for day in unattached:
        signal = 0
        for path in conversations.glob(f"{day}-*.md"):
            try:
                if path.stat().st_size > 4 * 1024 * 1024:
                    continue
                signal += len(DECISION_WORDS.findall(path.read_text(encoding="utf-8", errors="replace")))
            except OSError:
                continue
        if signal >= 10:
            scored.append((signal, day))
    scored.sort(reverse=True)
    metrics["signal_days"] = len(scored)

    detail = (f"대화 {len(days)}일 중 미부착 {len(unattached)}일 · 결정 어휘가 많은 날 {len(scored)}")
    if ignored:
        detail += f" (무관 판정 {len(ignored)}일 제외)"
    if scored:
        detail += " / 우선: " + ", ".join(f"{day}({signal})" for signal, day in scored[:5])
    hint = None
    if scored:
        hint = ("이 날들부터 되짚으세요. 일괄 분류하지 말고, 붙은 결과는 해당 항목의 `evidence:`에 "
                "적으세요. 무관하다고 판정한 날은 차트에 `- 무관: <날짜>`로 남기면 다시 묻지 않습니다.")
    report.add("WARN" if scored else "OK", "미부착 대화", detail, hint)
    return metrics


PROMOTE_META = meta_line('tags|date|source|status')


def promote_structure(root: Path, report: Report) -> list:
    """산문에만 있던 앵커와 암묵적 수명을 구조 줄로 올린다 (--promote-structure).

    텍스트에 이미 있는 것을 기계가 읽을 수 있는 자리로 옮길 뿐, 없는 것을 지어내지 않는다.
    두 가지만 건드린다:
      - `files:` — 본문이 이미 가리키는 코드 경로. 파일에서 결정으로 되짚는 역색인의 재료다.
      - `status:` — 교체 표시가 **어디에도 없으면** CURRENT, **메타데이터 줄에 있으면** SUPERSEDED.
        본문 중간의 SUPERSEDED는 하위 결정 하나가 바뀐 것일 수 있으므로 사람에게 남긴다.
    한 파일에 항목이 여럿인 단일본은 손대지 않는다 — 삽입 위치가 기계적으로 확정되지 않는다.
    """
    blocks_by_path = {}
    for path, block in iter_entry_blocks(root):
        blocks_by_path.setdefault(path, []).append(block)

    changed, skipped = [], 0
    for path, blocks in sorted(blocks_by_path.items()):
        if len(blocks) != 1:
            skipped += 1
            continue
        original = path.read_bytes()
        try:
            raw = original.decode("utf-8")
        except UnicodeDecodeError:
            skipped += 1
            continue
        clean = without_fences(raw)
        keys = structured_lines(clean)
        additions = []

        if "files" not in keys:
            anchors = []
            for anchor in ANCHOR_RE.findall(clean):
                if anchor not in anchors and (root / anchor).exists():
                    anchors.append(anchor)
            if anchors:
                additions.append(f"`files:` {', '.join(anchors[:12])}")

        if entry_status(clean) is None:
            lines = clean.splitlines()
            meta = [i for i, line in enumerate(lines) if ENTRY_META.match(line)]
            head = "\n".join(lines[:(max(meta) + 1) if meta else 0])
            if "SUPERSEDED" in head:
                additions.append("`status: ❌ SUPERSEDED`")
            elif "SUPERSEDED" not in clean:
                additions.append("`status: ✅ CURRENT`")

        if not additions:
            continue
        source_lines = raw.splitlines(keepends=True)
        meta = [i for i, line in enumerate(source_lines) if PROMOTE_META.match(line)]
        if not meta:
            skipped += 1
            continue
        at = max(meta) + 1
        # 원래 줄바꿈을 따른다 — 줄 몇 개를 더하려고 파일 전체의 CRLF를 LF로 바꾸지 않는다.
        newline = "\r\n" if "\r\n" in raw else "\n"
        if not source_lines[at - 1].endswith(("\n", "\r")):
            source_lines[at - 1] += newline
        merged = "".join(source_lines[:at] + [line + newline for line in additions] + source_lines[at:])
        try:
            replaced = replace_memory_file(root, path, original, merged)
        except OSError:
            replaced = False
        if not replaced:
            skipped += 1
            continue
        changed.append(f"{path.name}({len(additions)}줄)")

    if changed:
        note = f"구조 줄 승격 {len(changed)}개 항목"
        if skipped:
            note += f" / 단일본·메타데이터 없음·동시 변경 {skipped}개는 사람 판단"
        report.add("OK", "구조 줄 승격", note + " — 파일별 원본 .bak 백업")
        return [note]
    return []


# ── 진료 기록 ──────────────────────────────────────────────────────────
# 지금까지 닥터는 매번 초진이었다. 진단을 어디에도 남기지 않으니 두 번째 방문이
# 첫 방문보다 나을 수 없었다. 차트는 기록에 대한 '판단'만 담는다 — 프로젝트에 대한
# 사실은 항목과 대화에 있고, 차트를 지워도 기억은 온전하다. 잃는 것은 차이를 아는 능력뿐.

CHART_NAME = ".mnemo-doctor-chart.md"


def read_chart(root: Path) -> dict:
    """지난 방문의 수치와, 사람이 '무관'으로 판정해 둔 날짜."""
    path = root / "memory" / CHART_NAME
    state = {"metrics": None, "when": None, "ignored": set()}
    if not path.is_file():
        return state
    text = path.read_text(encoding="utf-8", errors="replace")
    for match in re.finditer(r'<!--\s*metrics\s+(\{.*?\})\s*-->', text):
        try:
            state["metrics"] = json.loads(match.group(1))
        except ValueError:
            continue
    visits = re.findall(r'^##\s+(\S+ \S+)', text, re.M)
    if visits:
        state["when"] = visits[-1]
    for line in text.splitlines():
        marked = re.match(r'^\s*[-*]\s*무관\s*:\s*(.+)$', line)
        if marked:
            state["ignored"] |= {d for d in re.findall(r'\d{4}-\d{2}-\d{2}', marked.group(1))}
    return state


def append_chart(root: Path, metrics: dict, fixed: list, fix: bool, *, upgrade_memory: bool = False) -> None:
    with memory_write_lock(root):
        _append_visit(root / "memory" / CHART_NAME, metrics, fixed, fix, upgrade_memory)


def _append_visit(path: Path, metrics: dict, fixed: list, fix: bool, upgrade_memory: bool) -> None:
    new = not path.is_file()
    stamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    lines = []
    if new:
        lines += ["# Mnemo 진료 기록", "",
                  "> 닥터가 방문마다 덧붙이는 판단 기록입니다. 고치지 말고 덧붙이세요.",
                  "> 기록에 대한 판단만 담습니다 — 프로젝트에 대한 사실은 항목과 대화에 있습니다.",
                  "> 무관하다고 판정한 날은 `- 무관: 2026-03-18, 2026-04-07`처럼 적으면 다시 묻지 않습니다.", ""]
    modes = [name for active, name in ((fix, "--fix"), (upgrade_memory, "--upgrade-memory")) if active]
    lines.append(f"## {stamp} · {' + '.join(modes) or '진단만'}")
    lines.append(f"<!-- metrics {json.dumps(metrics, ensure_ascii=False, sort_keys=True)} -->")
    lines.append("- 수치: " + " · ".join(f"{key} {value}" for key, value in sorted(metrics.items())))
    lines.append("- 고친 것: " + ("; ".join(fixed) if fixed else "없음"))
    lines.append("- 미룸: 이유 없는 SUPERSEDED {0}건 · 앵커가 산문에만 {1}건 · 신호 있는 미부착 {2}일 · "
                 "되돌릴 조건 없음 {3}건 · 외부 사실 재확인 {4}건 · 기대는 대상 없음 {5}건".format(
        metrics.get("supersede_no_reason", 0), metrics.get("prose_only", 0), metrics.get("signal_days", 0),
        metrics.get("reopen_missing", 0), metrics.get("verify_stale", 0), metrics.get("depends_missing", 0)))
    lines.append("")
    with path.open("a", encoding="utf-8", newline="\n") as handle:
        handle.write("\n".join(lines))


def report_chart_delta(previous: dict, metrics: dict, report: Report) -> None:
    """같은 것을 다시 세지 않고, 지난 방문 이후 무엇이 달라졌는지만 말한다."""
    old = previous.get("metrics")
    if not old:
        report.add("OK", "진료 기록", "첫 방문입니다 (이번 수치를 차트에 남깁니다)")
        return
    labels = {"dead_links": "열리지 않는 링크", "prose_only": "앵커가 산문에만",
              "supersede_no_reason": "이유 없는 SUPERSEDED", "stale_depends": "흔들리는 CURRENT",
              "unattached_days": "미부착 날", "evidence": "evidence 줄", "entries": "항목",
              "status_missing": "status 줄 없음", "signal_days": "신호 있는 미부착", "reopen_missing": "되돌릴 조건 없음",
              "verify_stale": "외부 사실 재확인 필요", "live": "살아 있는 결정", "external": "외부 사실에 기댄 결정",
              "depends_cycle": "대체한 항목에 기댐", "depends_missing": "기대는 대상 없음"}
    moved = [f"{labels.get(key, key)} {old[key]}→{metrics[key]}"
             for key in metrics if key in old and old[key] != metrics[key]]
    detail = f"지난 방문 {previous.get('when') or '시각 미상'} 대비 — "
    detail += ", ".join(moved) if moved else "달라진 수치 없음"
    if previous.get("ignored"):
        detail += f" / 무관 판정 {len(previous['ignored'])}일은 목록에서 제외"
    report.add("OK", "진료 기록", detail)


def main():
    parser = argparse.ArgumentParser(
        description="프로젝트 기억을 현재 구조 기준으로 진단한다 (수정은 --fix, 기계적인 것만)")
    parser.add_argument("--project-root", default=".", help="프로젝트 경로 (기본: 현재 디렉터리)")
    parser.add_argument("--fix", action="store_true",
                        help="기계적으로 안전한 것만 고친다 (정제 기준값, #slug 링크 번호화, 기록 안의 루트 내부 절대경로)")
    parser.add_argument("--upgrade-memory", action="store_true",
                        help="확인된 기존 기억 링크·참조를 현재 evidence 형식으로 보정 (원본 백업, 의미·번호 추정 없음)")
    parser.add_argument("--chart", action="store_true",
                        help="이번 방문을 진료 기록(memory/.mnemo-doctor-chart.md)에 남긴다. "
                             "--fix는 이미 포함한다. 진단만 할 때는 쓰지 않는다 — 읽기 전용 진단은 파일을 만들지 않는다")
    parser.add_argument("--promote-structure", action="store_true",
                        help="산문에만 있던 코드 앵커와 암묵적 수명을 `files:`·`status:` 구조 줄로 올린다 (기억 본문을 고치므로 --fix와 분리, 파일별 백업)")
    args = parser.parse_args()

    try:
        root = detect_project_root(Path(args.project_root))
    except ValueError as error:
        print(f"[ERROR] 프로젝트 루트를 확인하지 못했습니다: {error}")
        print("        Git 저장소가 아니거나 mnemo 마커가 없는 경로입니다.")
        sys.exit(2)

    chart = read_chart(root)

    report = Report()
    check_structure(root, report)
    check_index_budget(root, report)
    upgrade_memory_format(root, report, args.upgrade_memory)
    check_entry_metadata(root, report)
    check_detail_file_size(root, report)
    check_lifecycle_links(root, report, args.fix)
    check_distill_offset(root, report, args.fix)
    check_record_paths(root, report, args.fix)
    check_observation_classification(root, report)
    check_anchors(root, report)
    check_handoffs(root, report)
    check_history_recoverability(root, report)
    check_record_coverage(root, report)

    metrics = {}
    metrics.update(check_entry_evidence(root, report))
    metrics.update(check_decision_reasons(root, report))
    metrics.update(check_open_decisions(root, report))
    fixed = promote_structure(root, report) if args.promote_structure else []
    if args.upgrade_memory:
        fixed.extend(f"기억 형식 갱신: {row['detail']}" for row in report.rows if row['title'] == '기억 형식 갱신')
    metrics.update(check_unattached_conversations(root, report, chart["ignored"]))
    report_chart_delta(chart, metrics, report)

    print(f"\nMnemo Doctor — {root}")
    print("=" * 64)
    for row in report.rows:
        print(f"  [{row['level']:4}] {row['title']}")
        print(f"         {row['detail']}")
        if row["hint"]:
            print(f"         → {row['hint']}")
    print("=" * 64)

    if report.failures:
        print(f"  실패 {report.failures}건 / 경고 {report.warnings}건")
    elif report.warnings:
        print(f"  경고 {report.warnings}건 — 추가 확인 항목입니다. 기억 손상 판정은 아닙니다.")
    else:
        print("  이상 없음.")
    if not args.fix and report.failures:
        print("  기계적으로 고칠 수 있는 항목은 --fix 로 처리합니다.")

    if args.chart or args.fix or args.promote_structure or args.upgrade_memory:
        try:
            append_chart(root, metrics, fixed, args.fix, upgrade_memory=args.upgrade_memory)
            print(f"  진료 기록: memory/{CHART_NAME} 에 이번 방문을 남겼습니다.")
        except OSError as error:
            print(f"  진료 기록을 남기지 못했습니다: {error}")
    elif not (root / "memory" / CHART_NAME).is_file():
        print("  진료 기록이 없습니다 — --chart 로 시작하면 다음 방문이 차이만 말합니다.")
    print()

    sys.exit(1 if report.failures else 0)


if __name__ == "__main__":
    main()
