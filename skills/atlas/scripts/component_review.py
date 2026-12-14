"""TermSnap 부품 배정과 프로젝트 장부. Atlas와 Mnemo가 같은 설치 원본을 쓴다."""

from __future__ import annotations

import hashlib
import json
import os
import time
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Callable, Iterator

COMPONENT_MAP = "codemap/component-map.json"
COMPONENT_OWNERS = "codemap/components/owners.json"
OWNERS_FORMAT = "termsnap-component-owners/"
# 장부와 결과는 지도와 같은 폴더에 둔다 — 지도와 함께 생기고 함께 사라져야 어긋나지 않는다.
# TermSnap의 codemap/reviews/ledger.json과 같은 자리 잡기다.
WORK_DIR = "codemap/atlas"
DEFAULT_NO_OPEN = (COMPONENT_MAP, "codemap/components/", WORK_DIR + "/", "memory/", "MEMORY.md",
                   "docs/handoffs/", "conversations/")
LEDGER = f"{WORK_DIR}/ledger.json"
LEDGER_FORMAT = "atlas-ledger/1"
CHECK_VERSION = 3  # 이전 check를 통과했지만 아직 병합하지 않은 결과는 새 규칙으로 대조한다.

CLOCK_SLACK = timedelta(seconds=2)


class AtlasError(Exception):
    """계속할 수 없는 상태. 메시지에 다음 행동을 적는다."""


def safe_path(root: Path, name: str) -> Path:
    relative = Path(name)
    path = root / relative
    if (not name or relative.anchor or ".." in relative.parts
            or not path.resolve().is_relative_to(root.resolve())):
        raise AtlasError(f"프로젝트 밖 경로: {name}")
    return path


def parse_owners(contract: dict) -> tuple[datetime, dict[str, str]]:
    """두 도구가 같은 형식, 상대경로, 생성 시각으로 배정을 판정한다."""
    if not str(contract.get("format", "")).startswith(OWNERS_FORMAT):
        raise ValueError(contract.get("format"))
    if not isinstance(contract.get("mapExists"), bool):
        raise ValueError("mapExists")
    generated = datetime.fromisoformat(str(contract["generatedAt"]))
    if generated.tzinfo is None:
        generated = generated.astimezone()
    owners = contract.get("owners", {} if not contract["mapExists"] else None)
    if not isinstance(owners, dict) or any(
        not name or not isinstance(owner, str) or not owner.strip() for name, owner in owners.items()
    ):
        raise ValueError("owners")
    normalized = {name.replace("\\", "/"): owner for name, owner in owners.items()}
    if len(normalized) != len(owners) or not isinstance(contract.get("uncovered", []), list):
        raise ValueError("owners/uncovered")
    int(contract.get("status", {}).get("errors", 0))
    return generated, normalized


def load_owners(root: Path, allow_stale: bool = False) -> dict:
    """owners.json 계약을 읽는다. 묶음을 나눌 수 없는 상태면 이유와 다음 행동을 담아 멈춘다."""
    owners_file = safe_path(root, COMPONENT_OWNERS)
    if not owners_file.is_file():
        # 코드맵을 쓰지 않는 프로젝트와, 코드맵은 있는데 부품 산출물이 없는 프로젝트는 다음 행동이 다르다.
        if not (root / "codemap").is_dir():
            raise AtlasError("codemap/ 폴더가 없다 — TermSnap 코드맵을 쓰지 않는 프로젝트라 아틀라스가 할 일이 없다.")
        raise AtlasError(
            f"codemap/은 있는데 {COMPONENT_OWNERS}이 없다 — TermSnap이 부품 지도를 내지 않는 버전이거나 "
            "아직 생성 전이다. TermSnap을 갱신하거나 프로젝트를 다시 연 뒤 실행한다.")
    try:
        contract = json.loads(owners_file.read_text(encoding="utf-8-sig"))
        generated, contract["owners"] = parse_owners(contract)
    except (OSError, UnicodeError, ValueError, KeyError, AttributeError, TypeError) as error:
        raise AtlasError(f"{COMPONENT_OWNERS}의 형식을 읽지 못함({error}) — TermSnap에서 다시 생성한다.")
    source_map = safe_path(root, COMPONENT_MAP)
    regenerate = "MCP codemap_component_map을 호출하거나 TermSnap에서 프로젝트를 다시 연 뒤 실행한다"
    if contract.get("mapExists") is False:
        # 지도 없이 만든 스텁에는 부품별 파일이 없다. 지도 유무에 따라 다음 행동이 다르다.
        if source_map.is_file():
            raise AtlasError(f"지도는 있는데 산출물이 지도 없이 만든 스텁이다 — {regenerate}.")
        raise AtlasError(f"지도가 아직 없다 — 뼈대(부품과 범위)를 먼저 쓰고, {regenerate}.")
    if not source_map.is_file():
        raise AtlasError(f"부품 지도가 없다 — {regenerate}.")
    if not allow_stale:
        saved = datetime.fromtimestamp(source_map.stat().st_mtime, timezone.utc)
        if saved > generated + CLOCK_SLACK:
            raise AtlasError(
                "산출물이 지도보다 오래됨 — 지도를 고친 뒤 TermSnap이 다시 생성하지 않았다. "
                f"{regenerate} (파일 목록이 낡아도 괜찮으면 --allow-stale).")
    return contract


def current_owners(root: Path) -> dict[str, str]:
    """확인 기록을 확정할 때는 낡은 산출물이나 오류가 있는 지도를 허용하지 않는다."""
    contract = load_owners(root)
    if int(contract.get("status", {}).get("errors", 0)):
        raise AtlasError("지도 오류를 해결하고 TermSnap에서 다시 생성한다.")
    return contract["owners"]


def _selected(component: str, names: list[str]) -> bool:
    return any(component == name or component.startswith(name + ".") for name in names)


def _closed_paths(root: Path, extra: list[str]) -> set[Path]:
    paths = {Path(os.path.abspath(root / name.replace("\\", "/"))) for name in (*DEFAULT_NO_OPEN, *extra)}
    return paths | {path.resolve() for path in paths}


def _is_closed(path: Path, closed: set[Path]) -> bool:
    for candidate in (path, path.resolve()):
        if candidate in closed or any(parent in closed for parent in candidate.parents):
            return True
    return False


def _is_binary(path: Path) -> bool:
    with path.open("rb") as handle:
        return b"\0" in handle.read(4096)


def read_ledger(root: Path) -> dict:
    ledger_file = safe_path(root, LEDGER)
    if not ledger_file.is_file():
        return {"format": LEDGER_FORMAT, "batches": []}
    try:
        ledger = json.loads(ledger_file.read_text(encoding="utf-8-sig"))
        if (ledger.get("format") != LEDGER_FORMAT or not isinstance(ledger.get("batches"), list)
                or not all(isinstance(item, dict) and isinstance(item.get("id"), str)
                           and isinstance(item.get("checked", {}), dict)
                           and isinstance(item.get("files"), list) for item in ledger["batches"])
                or not isinstance(ledger.get("limits", {}), dict)
                or not isinstance(ledger.get("reviews", {}), dict)
                or not isinstance(ledger.get("selection", {}), dict)):
            raise ValueError(ledger.get("format"))
        for key in ("only", "skip", "noOpen"):
            paths = ledger.get("selection", {}).get(key, [])
            if not isinstance(paths, list) or not all(isinstance(p, str) for p in paths):
                raise ValueError(key)
    except (OSError, UnicodeError, ValueError, AttributeError) as error:
        raise AtlasError(f"{LEDGER}를 읽지 못함({error}) — 파일을 옮겨 두고 plan을 다시 실행한다.")
    for batch in ledger["batches"]:
        if batch.get("status") == "checked" and batch.get("checked", {}).get("version") != CHECK_VERSION:
            batch["status"] = "read"
    return ledger


def _file_hash(path: Path) -> str | None:
    if not path.is_file():
        return None
    digest = hashlib.sha1()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def matches(review: dict | None, component: str, digest: str) -> bool:
    return (isinstance(review, dict) and review.get("component") == component
            and review.get("digest") == digest and review.get("source") in ("atlas", "handoff"))


def handoff_files(root: Path, ledger: dict, names: list[str], owners: dict[str, str]) -> dict[str, tuple[str, str]]:
    """세션 후보와 실제 배정의 교집합. only는 Atlas 작업자 범위이고 열람 제외는 양쪽 공통이다."""
    selection = ledger.get("selection", {})
    closed = _closed_paths(root, selection.get("noOpen", []))
    files = {}
    for name in dict.fromkeys(names):
        component = owners.get(name)
        if not component or _selected(component, selection.get("skip", [])):
            continue
        path = safe_path(root, name)
        if _is_closed(path, closed) or not path.is_file() or _is_binary(path):
            continue
        digest = _file_hash(path)
        if digest:
            files[name] = (component, digest)
    return files


def fingerprint(name: str, component: str, digest: str) -> str:
    """핸드오프 작성 시점의 경로·배정·파일 내용이 하나라도 달라졌는지 확인한다."""
    return hashlib.sha256(f"{name}\0{component}\0{digest}".encode("utf-8")).hexdigest()


def remember(ledger: dict, name: str, component: str, digest: str, source: str, evidence: str) -> None:
    reviews = ledger.setdefault("reviews", {})
    if not matches(reviews.get(name), component, digest):
        reviews[name] = {"component": component, "digest": digest, "source": source, "evidence": evidence,
                         "reviewedAt": datetime.now().astimezone().isoformat(timespec="seconds")}


def _retry_sharing(operation: Callable[[], None], timeout: float) -> None:
    """Windows의 짧은 읽기·쓰기 경합만 기다린다. 권한 문제가 지속되면 원래 오류를 돌려준다."""
    deadline = time.monotonic() + timeout
    while True:
        try:
            operation()
            return
        except PermissionError as error:
            if (os.name != "nt" or getattr(error, "winerror", None) not in (None, 5, 32, 33)
                    or time.monotonic() >= deadline):
                raise
            time.sleep(0.025)


def write_ledger(root: Path, ledger: dict) -> None:
    path = safe_path(root, LEDGER)
    if not safe_path(root, "codemap").is_dir():
        raise AtlasError("codemap/ 폴더가 없다.")
    path.parent.mkdir(exist_ok=True)
    temp = NamedTemporaryFile(mode="w", dir=path.parent, encoding="utf-8", delete=False)
    try:
        with temp:
            json.dump(ledger, temp, ensure_ascii=False, indent=1)
            temp.write("\n")
        # status와 인계 후보 조회는 읽기 전용이라 잠금을 잡지 않는다.
        _retry_sharing(lambda: os.replace(temp.name, path), timeout=1.0)
    finally:
        Path(temp.name).unlink(missing_ok=True)


@contextmanager
def edit_ledger(root: Path) -> Iterator[dict]:
    """묶음 상태와 확인 기록을 함께 갱신한다. 프로세스 종료 시 OS가 잠금을 회수한다."""
    if not safe_path(root, COMPONENT_MAP).is_file():
        raise AtlasError("부품 지도가 없다 — 장부를 만들지 않는다.")
    path = safe_path(root, WORK_DIR + "/ledger.lock")
    path.parent.mkdir(exist_ok=True)
    with path.open("a+b") as lock:
        if os.name == "nt":
            import msvcrt
            lock.seek(0)
            # LK_LOCK은 1초마다 한 번씩만 시도해 짧은 작업도 줄이 길면 시간 초과가 난다.
            _retry_sharing(lambda: msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1), timeout=10.0)
        else:
            import fcntl
            fcntl.flock(lock, fcntl.LOCK_EX)
        ledger = read_ledger(root)
        yield ledger
        write_ledger(root, ledger)
