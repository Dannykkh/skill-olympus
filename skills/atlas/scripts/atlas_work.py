#!/usr/bin/env python3
"""아틀라스 작업 장부 — 부품 지도 전체 정리에서 계산으로 되는 부분.

하는 일은 셋이다. 읽을 묶음을 나누고(plan), 작업자가 돌려준 근거 줄이 실제로 있는지
대조하고(check), 어디까지 했는지 적는다(status·mark).

부품별 파일 목록은 TermSnap이 낸 codemap/components/owners.json에서만 얻는다. 지도의 glob을
여기서 다시 풀지 않는다 — 규칙이 두 곳에 생기면 어긋나고, 판정의 정본은 TermSnap이다.
지도(component-map.json)는 고치지 않는다. 설명을 쓰고 지도를 병합하는 것은 메인 세션이다.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime
from pathlib import Path

from component_review import (
    AtlasError, CHECK_VERSION, COMPONENT_MAP, COMPONENT_OWNERS, DEFAULT_NO_OPEN, LEDGER, LEDGER_FORMAT,
    WORK_DIR, _closed_paths, _file_hash, _is_binary, _is_closed, _selected, current_owners, edit_ledger, load_owners,
    matches, read_ledger, remember, safe_path, write_ledger,
)

# minimal: 바이트 수로 묶음 크기를 어림한다 — 묶음이 작업자 모델의 프롬프트 한도를 넘었다는
# 보고가 나오면 토큰 계산으로 바꾼다. 20만 바이트는 한글·코드가 섞인 글에서 대략 10만 토큰 아래다.
DEFAULT_MAX_BYTES = 200_000
DEFAULT_MAX_FILES = 30
MAX_CLAIMS = 5
STATUSES = ("pending", "read", "checked", "needs-review", "merged", "skipped")
EVIDENCE = re.compile(r"^(?P<path>.+?):(?P<start>\d+)(?:-(?P<end>\d+))?$")


def find_root(start: Path) -> Path:
    """가장 가까운 .git(폴더 또는 worktree 파일)이 있는 곳. 없으면 시작 폴더."""
    start = start.resolve()
    for candidate in (start, *start.parents):
        if (candidate / ".git").exists():
            return candidate
    return start


def _digest(hashes: dict[str, str], files: list[str]) -> str:
    """묶음의 내용 지문. 파일이 바뀌면 달라져서 다시 읽을 묶음을 가려낸다."""
    total = hashlib.sha1()
    for name in files:
        total.update(f"{name}\t{hashes[name]}\n".encode("utf-8"))
    return total.hexdigest()


def _slug(batch_id: str) -> str:
    return re.sub(r"[^A-Za-z0-9._-]+", "_", batch_id)


def _citations_changed(root: Path, batch: dict, closed: set[Path]) -> bool:
    return any(_is_closed(safe_path(root, name), closed) or _file_hash(root / name) != seen
               for name, seen in (batch.get("cited") or {}).items())


def _result_changed(root: Path, batch: dict) -> bool:
    """작업자가 대조 이후 완독 범위나 근거를 정정하면 그 결과를 다시 확인한다."""
    checked = batch.get("checked", {}).get("resultDigest")
    return not checked or _file_hash(safe_path(root, batch["result"])) != checked


def plan(root: Path, only: list[str] | None = None, skip: list[str] | None = None,
         max_bytes: int | None = None, max_files: int | None = None,
         allow_stale: bool = False, no_open: list[str] | None = None, reset: bool = False,
         gaps: bool = False) -> dict:
    """owners.json의 부품별 파일을 묶음으로 나눠 장부에 적는다.

    다시 실행해도 안전하다. 범위(only·skip·열지 않을 곳)와 상한은 장부에 남아, 인자 없이 다시 부르면
    지난 것을 그대로 쓴다 — 이어서 할 때 범위가 풀려 건너뛴 부품까지 읽히는 일을 막는다.
    배정과 내용이 같은 확인 파일은 재사용하고 아직 확인하지 않은 파일만 작업자에게 보낸다.
    """
    if gaps and (reset or only):
        raise AtlasError("--gaps는 --all, --only와 함께 쓸 수 없다.")
    if not safe_path(root, COMPONENT_MAP).is_file():
        load_owners(root, allow_stale)  # 지도 없는 프로젝트에는 장부 폴더를 만들기 전에 원인을 알린다.
    with edit_ledger(root) as ledger:
        # 장부를 기다리는 동안 앞선 인계가 새 배정표로 확인을 마쳤을 수 있다.
        contract = load_owners(root, allow_stale)
        notes = _plan(root, ledger, contract, only, skip, max_bytes, max_files, no_open, reset, gaps,
                      not allow_stale and not int(contract.get("status", {}).get("errors", 0)))
        if load_owners(root, allow_stale)["owners"] != contract["owners"]:
            raise AtlasError("계획 중 부품 배정이 바뀌었다 — plan을 다시 실행한다.")
    return {**ledger, "notes": notes}


def _plan(root: Path, ledger: dict, contract: dict, only: list[str] | None, skip: list[str] | None,
          max_bytes: int | None, max_files: int | None, no_open: list[str] | None, reset: bool,
          gaps: bool, can_migrate: bool) -> dict:
    by_component: dict[str, list[str]] = {}
    for name, component in contract["owners"].items():
        by_component.setdefault(component, []).append(name)

    stored = {} if reset else (ledger.get("selection") or {})
    limits = {} if reset else (ledger.get("limits") or {})
    given = gaps or any((only, skip, no_open))
    only = [] if gaps else only or list(stored.get("only") or [])
    if gaps:
        skip = list(dict.fromkeys([*stored.get("skip", []), *(skip or [])]))
        no_open = list(dict.fromkeys([*stored.get("noOpen", []), *(no_open or [])]))
    else:
        skip = skip or stored.get("skip", [])
        no_open = no_open or stored.get("noOpen", [])
    closed = _closed_paths(root, no_open)
    max_bytes = max_bytes or int(limits.get("maxBytes") or DEFAULT_MAX_BYTES)
    max_files = max_files or int(limits.get("maxFiles") or DEFAULT_MAX_FILES)

    previous = {batch["id"]: batch for batch in ledger["batches"]}
    batches, notes = [], {"missing": [], "binary": [], "changed": [], "recheck": [],
                          "reused": bool(not given and (only or skip or no_open))}
    coverage: dict[str, dict] = {}
    reviews = ledger.setdefault("reviews", {})
    for component in sorted(by_component):
        if skip and _selected(component, skip):
            continue
        active = not only or _selected(component, only)
        groups, current, size = [], [], 0
        hashes, sizes = {}, {}
        for name in sorted(by_component[component]):
            path = safe_path(root, name)
            if _is_closed(path, closed):
                continue
            if path.is_file() and _is_binary(path):
                notes["binary"].append(name)
                continue
            digest = _file_hash(path)
            if digest is None:
                notes["missing"].append(name)
                continue
            hashes[name] = digest
            length = sizes[name] = path.stat().st_size
            # 폴더 순서대로 채워서 같은 폴더 파일이 한 묶음에 모이게 한다.
            if current and (size + length > max_bytes or len(current) >= max_files):
                groups.append(current)
                current, size = [], 0
            current.append(name)
            size += length
        if current:
            groups.append(current)
        if not hashes:
            continue
        # 옛 장부는 파일별 지문이 없다. 끝까지 읽고 대조한 바로 그 묶음만 한 번 승계한다.
        if can_migrate:
            for number, group in enumerate(groups, 1):
                old = previous.get(f"{component}#{number}", {})
                checked = old.get("checked") or {}
                if (old.get("status") == "merged" and checked.get("version") in (None, 1, 2)
                        and checked.get("readFully") == checked.get("files") == len(group)
                        and checked.get("bad") == checked.get("problems") == 0
                        and old.get("digest") == _digest(hashes, group)):
                    for name in group:
                        remember(ledger, name, component, hashes[name], "atlas", old["id"])

        # only는 작업자 배정 범위다. 그 밖의 부품도 빠진 파일 수는 드러낸다.
        remaining = {name for name, digest in hashes.items() if not matches(reviews.get(name), component, digest)}
        coverage[component] = {"files": len(hashes), "remaining": len(remaining), "active": active,
                               "changed": sum(name in reviews for name in remaining)}
        if not active:
            continue
        for number, group in enumerate(groups, 1):
            batch_id = f"{component}#{number}"
            pending = [name for name in group if name in remaining]
            files = pending or group
            size = sum(sizes[name] for name in files)
            batch = {"id": batch_id, "component": component, "files": files, "bytes": size,
                     "digest": _digest(hashes, files), "status": "pending" if pending else "merged",
                     "result": f"{WORK_DIR}/results/{_slug(batch_id)}.json"}
            if size > max_bytes:
                batch["oversize"] = True
            old = previous.get(batch_id)
            if not pending:
                batch["reused"] = True
                if old and old.get("status") == "merged" and old.get("digest") == batch["digest"]:
                    batch.update({key: old[key] for key in ("checked", "cited", "fullFiles") if key in old})
            elif old and old.get("digest") == batch["digest"] and old.get("status") != "merged":
                for key in ("status", "checked", "cited", "fullFiles"):
                    if key in old:
                        batch[key] = old[key]
                # 묶음 밖의 파일을 근거로 인용했는데 그 파일이 바뀌었으면, 줄 번호는 맞아도 내용이 다르다.
                # 아직 지도에 넣지 않은 묶음은 다시 대조하게 한다.
                if batch["status"] in ("checked", "needs-review", "read"):
                    if not safe_path(root, batch["result"]).is_file():
                        batch["status"] = "pending"
                    elif _result_changed(root, batch) or _citations_changed(root, batch, closed):
                        batch["status"] = "read"
                        notes["recheck"].append(batch_id)
            elif old and old.get("status") not in (None, "pending"):
                notes["changed"].append(batch_id)
            batches.append(batch)

    ledger.update({
        "coverage": coverage, "plannedAt": datetime.now().astimezone().isoformat(timespec="seconds"),
        "ownersGeneratedAt": contract["generatedAt"],
        "selection": {"only": only, "skip": skip, "noOpen": no_open},
        "limits": {"maxBytes": max_bytes, "maxFiles": max_files},
        "mapErrors": int(contract.get("status", {}).get("errors", 0)),
        "uncovered": len(contract.get("uncovered", [])), "batches": batches,
    })
    return notes


def _batch(ledger: dict, batch_id: str) -> dict:
    for batch in ledger["batches"]:
        if batch["id"] == batch_id:
            return batch
    raise AtlasError(f"장부에 '{batch_id}' 묶음이 없다 — status로 묶음 이름을 확인한다.")


def _verify_batch(root: Path, batch: dict, closed: set[Path]) -> dict[str, str]:
    for name in batch["files"]:
        if _is_closed(safe_path(root, name), closed):
            raise AtlasError(f"열람 금지 경로가 묶음에 있다({name}) — plan --no-open으로 범위를 다시 정한다.")
    try:
        hashes = {}
        for name in batch["files"]:
            value = _file_hash(root / name)
            if value is None:
                raise FileNotFoundError(name)
            hashes[name] = value
        digest = _digest(hashes, batch["files"])
    except OSError as error:
        raise AtlasError(f"묶음 파일을 읽을 수 없다({error}) — 파일을 확인하고 plan을 다시 실행한다.") from error
    if digest != batch["digest"]:
        raise AtlasError("묶음 파일이 계획 이후 바뀌었다 — plan을 다시 실행한 뒤 새 brief로 읽는다.")
    return hashes


def mark(root: Path, batch_id: str, status: str) -> dict:
    if status not in STATUSES:
        raise AtlasError(f"상태는 {', '.join(STATUSES)} 중 하나다.")
    with edit_ledger(root) as ledger:
        batch = _batch(ledger, batch_id)
        if status == "merged" and batch["status"] != "merged":
            closed = _closed_paths(root, ledger.get("selection", {}).get("noOpen", []))
            hashes = _verify_batch(root, batch, closed)
            checked = batch.get("checked", {})
            if (batch["status"] != "checked" or "fullFiles" not in batch
                    or checked.get("version") != CHECK_VERSION or checked.get("bad") != 0
                    or checked.get("problems") != 0 or _result_changed(root, batch)
                    or _citations_changed(root, batch, closed)):
                raise AtlasError(f"{batch_id}의 근거를 다시 확인해야 한다 — check에 묶음 이름을 주어 대조한다.")
            owners = current_owners(root)
            if any(owners.get(name) != batch["component"] for name in hashes):
                raise AtlasError("부품 배정이 바뀌었다 — plan을 다시 실행한다.")
            for name in batch["fullFiles"]:
                remember(ledger, name, batch["component"], hashes[name], "atlas", batch_id)
        batch["status"] = status
    return batch


BRIEF_FILE = "references/reader-brief.md"
BRIEF_BLOCK = re.compile(r"<!-- BRIEF_START -->\s*```text\r?\n(.*?)\r?\n```\s*<!-- BRIEF_END -->", re.S)


def brief(root: Path, batch_id: str, no_open: list[str] | None = None) -> str:
    """읽기 작업자에게 그대로 줄 지시문. 틀은 reader-brief.md 한 곳에만 있고 여기서 묶음 값으로 채운다.

    손으로 채우면 경로를 절대로 쓸지, 파일 목록을 어떻게 적을지가 실행마다 달라진다.
    """
    ledger = read_ledger(root)
    batch = _batch(ledger, batch_id)
    template_file = Path(__file__).resolve().parents[1] / BRIEF_FILE
    try:
        block = BRIEF_BLOCK.search(template_file.read_text(encoding="utf-8-sig"))
    except OSError as error:
        raise AtlasError(f"{BRIEF_FILE}를 읽지 못함({error}) — 스킬을 다시 설치한다.")
    if not block:
        raise AtlasError(f"{BRIEF_FILE}에 지시 틀 구간(BRIEF_START~BRIEF_END)이 없다 — 스킬을 다시 설치한다.")
    notes = []
    siblings = sum(1 for other in ledger["batches"] if other["component"] == batch["component"])
    if siblings > 1:
        notes.append(f"- 이 부품은 묶음 {siblings}개로 나뉘어 있고 이것은 그중 하나입니다. "
                     "책임 문장은 이 묶음의 파일이 맡는 몫을 씁니다.")
    if batch.get("oversize"):
        notes.append("- 상한보다 큰 파일이 있습니다. 여러 번에 나눠 끝까지 읽습니다.")
    saved = (ledger.get("selection") or {}).get("noOpen") or []
    extra = [*saved, *(no_open or [])]
    _verify_batch(root, batch, _closed_paths(root, extra))
    values = {
        "<<ROOT>>": str(root),
        "<<RESULT>>": str(safe_path(root, batch["result"])),
        "<<COMPONENT>>": batch["component"],
        "<<BATCH>>": batch["id"],
        "<<DIGEST>>": batch["digest"],
        "<<FILES>>": "\n".join(f"  - `{name}`" for name in batch["files"]),
        "<<NOTES>>": "\n".join(notes),
        "<<NO_OPEN>>": ", ".join(f"`{path}`" for path in dict.fromkeys((*DEFAULT_NO_OPEN, *extra))),
    }
    text = block.group(1)
    for token, value in values.items():
        text = text.replace(token, value)
    # 채울 것이 없어 빈 줄만 남은 자리를 정리한다.
    return re.sub(r"\n{3,}", "\n\n", text).strip() + "\n"


def _cite(root: Path, raw, cache: dict, closed: set[Path]) -> tuple[str, str]:
    """근거 하나를 실제 파일에서 꺼낸다. (보여 줄 줄, 판정) — 판정은 ok·weak·bad."""
    match = EVIDENCE.match(str(raw).strip().replace("\\", "/"))
    if not match:
        return f"{raw} | (줄 번호 없음)", "weak"
    name, start = match["path"], int(match["start"])
    end = int(match["end"] or start)
    resolved_root = root.resolve()
    target = (root / name).resolve()
    if resolved_root != target and resolved_root not in target.parents:
        return f"{raw} | !! 프로젝트 밖 경로", "bad"
    if _is_closed(root / name, closed):
        return f"{raw} | !! 열람 금지 경로", "bad"
    if name not in cache:
        # 표시한 줄과 장부의 지문은 반드시 같은 바이트에서 얻는다.
        data = target.read_bytes() if target.is_file() else None
        cache[name] = None if data is None else (
            data.decode("utf-8-sig", errors="replace").splitlines(), hashlib.sha1(data).hexdigest())
    entry = cache[name]
    if entry is None:
        return f"{raw} | !! 파일 없음", "bad"
    content, _ = entry
    if start < 1 or end < start or end > len(content):
        return f"{raw} | !! 줄 범위 밖(파일은 {len(content)}줄)", "bad"
    text = next((line.strip() for line in content[start - 1:end] if line.strip()), "")
    return f"{raw} | {text[:140]}", "ok"


def _listed(entries: object) -> set[str]:
    """'install.bat (64-69행)'처럼 설명이 붙은 항목에서 경로만 꺼낸다."""
    found = set()
    for entry in entries if isinstance(entries, list) else []:
        text = str(entry).strip().replace("\\", "/")
        found.add(re.split(r"\s+[(（]", text, 1)[0].strip().casefold())
    return found


def check_result(root: Path, batch: dict, result: dict, no_open: list[str] | None = None) -> dict:
    """작업자 결과의 형식과 근거 줄을 실제 파일과 대조한다.

    주장이 옳은지는 판정하지 않는다. 인용한 줄을 꺼내 주장 옆에 보여 주고, 없는 파일·범위 밖 줄처럼
    읽지 않고도 틀렸다고 말할 수 있는 것만 가려낸다. 나머지 판단은 메인 세션이 한다.
    """
    problems, warnings, shown = [], [], []
    closed = _closed_paths(root, no_open or [])
    try:
        _verify_batch(root, batch, closed)
    except AtlasError as error:
        return {"ok": False, "summary": {"claims": 0, "citations": 0, "bad": 0, "problems": 1,
                                         "readFully": 0, "files": len(batch["files"]), "defects": 0},
                "problems": [str(error)], "warnings": [], "claims": [], "defects": [], "citedFiles": []}
    # 지시문에 실어 보낸 지문이 그대로 돌아와야 한다. 다르면 파일이 바뀌기 전에 읽은 옛 결과다 —
    # 다시 읽을 묶음에 옛 결과 파일이 남아 있을 때 그것이 통과하는 일을 막는다.
    if result.get("component", batch["component"]) != batch["component"] or result.get("batch", batch["id"]) != batch["id"]:
        problems.append("결과의 부품이나 묶음 이름이 다르다 — 새 brief로 다시 맡긴다")
    if str(result.get("digest", "")).strip() != batch["digest"]:
        problems.append("결과의 digest가 이 묶음의 지금 내용과 다르다 — 파일이 바뀌기 전에 읽은 결과이니 다시 맡긴다")
    if not isinstance(result.get("responsibility"), str) or not result["responsibility"].strip():
        problems.append("responsibility가 비어 있다")
    claims = result.get("co_changes")
    if not isinstance(claims, list):
        problems.append("co_changes가 목록이 아니다")
        claims = []
    if len(claims) > MAX_CLAIMS:
        warnings.append(f"함께 고칠 것 {len(claims)}건 — 중요도 순 {MAX_CLAIMS}건까지만 받는다")

    cache: dict[str, tuple[list[str], str] | None] = {}
    cited = bad = 0
    for index, claim in enumerate(claims, 1):
        if not isinstance(claim, dict) or not str(claim.get("claim", "")).strip():
            problems.append(f"{index}번 항목에 claim이 없다")
            continue
        confidence = claim.get("confidence")
        if confidence not in ("verified", "inferred"):
            problems.append(f"{index}번 항목의 confidence가 verified·inferred가 아니다")
        evidence = claim.get("evidence") if isinstance(claim.get("evidence"), list) else []
        if not evidence:
            problems.append(f"{index}번 항목에 근거가 없다")
        elif confidence == "verified" and len(evidence) < 2:
            warnings.append(f"{index}번 항목은 verified인데 근거가 한 곳이다")
        lines = []
        for raw in evidence:
            cited += 1
            line, verdict = _cite(root, raw, cache, closed)
            lines.append(line)
            if verdict == "bad":
                bad += 1
            elif verdict == "weak":
                warnings.append(f"{index}번 항목의 근거 '{raw}'에 줄 번호가 없다")
        shown.append({"claim": str(claim.get("claim", "")).strip(), "confidence": confidence, "evidence": lines})

    # 결함 후보는 지도에 들어가지 않고 보고에만 쓰인다. 그래도 근거 줄은 같은 방식으로 대조한다.
    defects = []
    candidates = result.get("defect_candidates", [])
    if not isinstance(candidates, list):
        problems.append("defect_candidates가 목록이 아니다")
        candidates = []
    for candidate in candidates:
        if not isinstance(candidate, dict):
            problems.append("결함 후보에 note와 evidence를 담은 객체가 필요하다")
            continue
        if not str(candidate.get("note", "")).strip():
            continue
        lines = []
        evidence = candidate.get("evidence")
        if not isinstance(evidence, list) or not evidence:
            problems.append(f"결함 후보 '{candidate['note']}'에 근거 줄이 없다")
            evidence = []
        for raw in evidence:
            cited += 1
            line, verdict = _cite(root, raw, cache, closed)
            lines.append(line)
            if verdict == "weak":
                problems.append(f"결함 후보 '{candidate['note']}'의 근거 '{raw}'에 줄 번호가 없다")
            bad += verdict == "bad"
        defects.append({"note": str(candidate["note"]).strip(), "evidence": lines})

    files = batch["files"]
    partial = _listed(result.get("files_read_partly")) | _listed(result.get("files_not_opened"))
    reported = _listed(result.get("files_read_fully")) | partial
    unreported = [name for name in files if name.casefold() not in reported]
    if unreported:
        warnings.append(f"읽었는지 밝히지 않은 파일 {len(unreported)}개: {', '.join(unreported[:5])}")
    # 부분 열람·미열람 표시가 우선한다. 대소문자만 다른 이웃 파일까지 확인 처리하지 않는다.
    raw = result.get("files_read_fully")
    declared = {entry.replace("\\", "/").strip() for entry in (raw if isinstance(raw, list) else [])
                if isinstance(entry, str)}
    full_files = [name for name in files if name.casefold() not in partial and name in declared]

    digests = {name: entry[1] for name, entry in cache.items() if entry is not None}
    summary = {"claims": len(claims), "citations": cited, "bad": bad, "problems": len(problems),
               "readFully": len(full_files), "files": len(files), "defects": len(defects)}
    return {"ok": not problems and not bad, "summary": summary, "problems": problems,
            "warnings": warnings, "claims": shown, "defects": defects,
            "fullFiles": full_files, "citedFiles": sorted(digests), "citedDigests": digests}


def check(root: Path, batch_id: str) -> dict:
    with edit_ledger(root) as ledger:
        return _check(root, batch_id, ledger)


def _check(root: Path, batch_id: str, ledger: dict) -> dict:
    batch = _batch(ledger, batch_id)
    result_file = safe_path(root, batch["result"])
    if not result_file.is_file():
        raise AtlasError(f"{batch['result']} 없음 — 작업자가 결과를 아직 쓰지 않았다.")
    raw = result_file.read_bytes()
    no_open = (ledger.get("selection") or {}).get("noOpen", [])
    try:
        result = json.loads(raw.decode("utf-8-sig"))
        if not isinstance(result, dict):
            raise ValueError("객체가 아니다")
    except (OSError, UnicodeError, ValueError) as error:
        report = {"ok": False, "summary": {"problems": 1}, "problems": [f"결과 JSON을 읽지 못함({error})"],
                  "warnings": [], "claims": [], "defects": []}
    else:
        report = check_result(root, batch, result, no_open)
    batch["cited"] = report.pop("citedDigests", {})
    if report["ok"] and _citations_changed(root, batch, _closed_paths(root, no_open)):
        report["problems"].append("대조 중 인용 파일이 바뀌었다 — check로 다시 대조한다.")
        report["summary"]["problems"] += 1
        report["ok"] = False
    batch["status"] = "checked" if report["ok"] else "needs-review"
    # 검사한 바로 그 바이트의 지문을 쓴다. 파일을 다시 열면 그사이 바뀐 결과를 승인할 수 있다.
    batch["checked"] = {**report["summary"], "version": CHECK_VERSION,
                        "resultDigest": hashlib.sha1(raw).hexdigest()}
    batch["fullFiles"] = report.get("fullFiles", []) if report["ok"] else []
    report["id"] = batch_id
    return report


def _print_plan(ledger: dict) -> None:
    coverage = ledger["coverage"]
    rows: dict[str, list[dict]] = {}
    for batch in ledger["batches"]:
        rows.setdefault(batch["component"], []).append(batch)
    print(f"부품 {len(rows)}개 · 묶음 {len(ledger['batches'])}개 · 전체 미분류 {ledger['uncovered']}"
          f" · 지도 오류 {ledger['mapErrors']}")
    for component, batches in rows.items():
        row = coverage[component]
        size = sum(batch["bytes"] for batch in batches)
        states = ",".join(sorted({batch["status"] for batch in batches}))
        mark_ = " [상한보다 큰 파일]" if any(batch.get("oversize") for batch in batches) else ""
        print(f"  {size / 1024:8.0f} KB 남음 {row['remaining']}/{row['files']}파일 묶음 {len(batches):2}"
              f"  {states:12} {component}{mark_}")
    total = sum(row["files"] for row in coverage.values())
    remaining = sum(row["remaining"] for row in coverage.values())
    changed = sum(row["changed"] for row in coverage.values())
    print(f"전체 확인 범위 {len(coverage)}부품 · 파일 {total}개 중 확인 {total - remaining} · "
          f"미확인 {remaining - changed} · 변경 {changed}")
    for name, row in coverage.items():
        if not row["active"] and row["remaining"]:
            print(f"  범위 밖 — {name} 남음 {row['remaining']}/{row['files']} (plan --gaps로 포함)")
    notes = ledger.get("notes") or {}
    selection = ledger.get("selection") or {}
    parts = [f"{label} {', '.join(selection[key])}" for key, label in
             (("only", "깊게 읽기"), ("skip", "건너뛰기"), ("noOpen", "열지 않을 곳")) if selection.get(key)]
    if parts:
        reused = " (지난 범위를 그대로 씀 — 처음부터 다시 정하려면 --all)" if notes.get("reused") else ""
        print("범위: " + " · ".join(parts) + reused)
    if notes.get("changed"):
        print(f"파일이 바뀌어 다시 읽을 묶음: {', '.join(notes['changed'])}")
    if notes.get("recheck"):
        print(f"작업자 결과나 인용 근거를 다시 대조할 묶음: {', '.join(notes['recheck'])}")
    if notes.get("missing"):
        print(f"산출물에는 있으나 지금 없는 파일 {len(notes['missing'])}개 — 다시 생성이 필요할 수 있다")
    if notes.get("binary"):
        print(f"바이너리로 보여 뺀 파일 {len(notes['binary'])}개")
    if ledger["mapErrors"]:
        print("지도 오류가 남아 있다 — codemap/components/index.md를 읽고 뼈대부터 고친다")


def _print_check(report: dict) -> None:
    summary = report["summary"]
    print(f"[{'OK' if report['ok'] else '확인 필요'}] {report['id']} — 주장 {summary.get('claims', 0)}"
          f" · 근거 {summary.get('citations', 0)} · 틀린 근거 {summary.get('bad', 0)}"
          f" · 끝까지 읽은 파일 {summary.get('readFully', 0)}/{summary.get('files', 0)}")
    for problem in report["problems"]:
        print(f"  !! {problem}")
    for warning in report["warnings"]:
        print(f"  주의: {warning}")
    for number, claim in enumerate(report["claims"], 1):
        print(f"  {number}. [{claim['confidence']}] {claim['claim']}")
        for line in claim["evidence"]:
            print(f"       {line}")
    for defect in report["defects"]:
        print(f"  결함 후보: {defect['note']}")
        for line in defect["evidence"]:
            print(f"       {line}")


def main(argv: list[str] | None = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description="Atlas work ledger: plan reading batches, check cited evidence")
    parser.add_argument("--project-root", help="프로젝트 루트(기본: 현재 폴더에서 가장 가까운 Git 루트)")
    commands = parser.add_subparsers(dest="command", required=True)
    planner = commands.add_parser("plan", help="owners.json에서 읽을 묶음을 나눠 장부에 적는다")
    scope = planner.add_mutually_exclusive_group()
    scope.add_argument("--gaps", action="store_true", help="지난 only 밖도 포함한다. skip과 no-open은 유지한다")
    scope.add_argument("--only", nargs="*", default=[], help="이 부품(과 그 아래)만")
    planner.add_argument("--skip", nargs="*", default=[], help="이 부품(과 그 아래)은 뺀다")
    planner.add_argument("--no-open", nargs="*", default=[], help="작업자가 열지 않을 경로(장부에 남는다)")
    planner.add_argument("--all", action="store_true", dest="reset", help="장부에 남은 범위와 상한을 버리고 다시 정한다")
    planner.add_argument("--max-bytes", type=int, help=f"묶음 상한 바이트(기본 {DEFAULT_MAX_BYTES})")
    planner.add_argument("--max-files", type=int, help=f"묶음 상한 파일 수(기본 {DEFAULT_MAX_FILES})")
    planner.add_argument("--allow-stale", action="store_true", help="산출물이 지도보다 오래돼도 진행")
    commands.add_parser("status", help="장부의 묶음별 상태")
    checker = commands.add_parser("check", help="작업자 결과의 근거 줄을 실제 파일과 대조한다")
    checker.add_argument("batch", nargs="*", help="묶음 이름(생략하면 결과 파일이 있는 read 묶음 전부)")
    briefer = commands.add_parser("brief", help="읽기 작업자에게 줄 지시문을 묶음 값으로 채워 출력한다")
    briefer.add_argument("batch")
    briefer.add_argument("--no-open", nargs="*", default=[], help="작업자가 열지 않을 경로를 더한다")
    marker = commands.add_parser("mark", help="묶음 상태를 적는다")
    marker.add_argument("batch")
    marker.add_argument("status", choices=STATUSES)
    args = parser.parse_args(argv)

    root = Path(args.project_root).resolve() if args.project_root else find_root(Path.cwd())
    try:
        if args.command == "plan":
            _print_plan(plan(root, args.only, args.skip, args.max_bytes, args.max_files, args.allow_stale,
                             args.no_open, args.reset, args.gaps))
            print(f"장부: {LEDGER}")
            return 0
        if args.command == "status":
            ledger = read_ledger(root)
            if ledger.get("reviews"):
                print(f"파일별 확인 기록 {len(ledger['reviews'])}개 — 현재 유효 범위는 plan으로 다시 계산한다.")
            counts: dict[str, int] = {}
            for batch in ledger["batches"]:
                counts[batch["status"]] = counts.get(batch["status"], 0) + 1
                print(f"  {batch['status']:12} {len(batch['files']):3}파일 {batch['bytes'] / 1024:7.0f} KB  {batch['id']}")
            print("합계: " + (", ".join(f"{name} {count}" for name, count in sorted(counts.items())) or "묶음 없음"))
            return 0
        if args.command == "brief":
            print(brief(root, args.batch, args.no_open), end="")
            return 0
        if args.command == "mark":
            batch = mark(root, args.batch, args.status)
            print(f"{batch['id']} → {batch['status']}")
            if args.status == "merged" and "fullFiles" in batch:
                remaining = len(batch["files"]) - len(batch["fullFiles"])
                if remaining:
                    print(f"부분 확인 — {remaining}개 파일은 다음 plan에서 다시 배정한다.")
            return 0
        # 이름이 없으면 결과 파일이 있고 아직 통과하지 않은 묶음 전부 — 다시 맡겨 덮어쓴 결과도 여기 걸린다.
        targets = args.batch or [batch["id"] for batch in read_ledger(root)["batches"]
                                 if (batch["status"] in ("pending", "read", "needs-review")
                                     or batch["status"] == "checked" and _result_changed(root, batch))
                                 and safe_path(root, batch["result"]).is_file()]
        if not targets:
            print("대조할 결과가 없다 — 작업자가 결과 파일을 쓴 묶음이 없다.")
            return 0
        reports = [check(root, target) for target in targets]
        for report in reports:
            _print_check(report)
        return 0 if all(report["ok"] for report in reports) else 1
    except (AtlasError, OSError) as error:
        print(f"중단: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
