"""Use the same project boundary as the live hooks, including installed helpers."""

from contextlib import contextmanager
import os
from pathlib import Path
import subprocess
import time
from typing import Callable, Iterator


def _resolve(start: Path, *, explicit: bool = False, validate_only: bool = False) -> Path:
    helper = next((parent / "hooks" / "mnemo-project-root.js"
                   for parent in Path(__file__).resolve().parents
                   if (parent / "hooks" / "mnemo-project-root.js").is_file()), None)
    if helper is None:
        raise ValueError("Mnemo project-root helper is missing; reinstall the Mnemo adapter")
    candidate = str(Path(start).expanduser().absolute())
    args = ["node", str(helper)]
    if validate_only:
        args.append("--validate")
    args.extend([candidate, "--recovery"])
    if explicit:
        args.append("--explicit")
    try:
        result = subprocess.run(args, capture_output=True, text=True, encoding="utf-8",
                                errors="replace", timeout=15, check=False)
    except (OSError, subprocess.TimeoutExpired) as error:
        raise ValueError("Mnemo project-root helper could not run; Node.js is required") from error
    if result.returncode or not result.stdout.strip():
        raise ValueError(f"unsafe Mnemo project root (unconfirmed boundary, CLI configuration, or escaping storage): {candidate}")
    return Path(result.stdout.strip()).resolve(strict=False)


def validate_project_root(start: Path) -> Path:
    """Validate a path, including a historical alias that no longer exists."""
    return _resolve(start, validate_only=True)


def detect_project_root(start: Path, *, explicit: bool = False) -> Path:
    """Resolve Git/marker roots; only an explicit non-Git workspace can initialize."""
    candidate = Path(start)
    if candidate.is_file():
        candidate = candidate.parent
    return _resolve(candidate, explicit=explicit)


MEMORY_LOCK = "memory/.mnemo-write.lock"


def retry_sharing(operation: Callable[[], None], timeout: float) -> None:
    """Retry brief Windows sharing conflicts without swallowing persistent failures."""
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


@contextmanager
def memory_write_lock(root: Path) -> Iterator[None]:
    """Serialize cooperating writers of a project's derived memory files."""
    path = root / MEMORY_LOCK
    if path.is_symlink() or not path.resolve().is_relative_to(root.resolve()):
        raise OSError(f"unsafe memory lock path: {path}")
    path.parent.mkdir(parents=True, exist_ok=True)
    # Keep one stable file across atomic replacements. Closing it releases the OS lock.
    with path.open("a+b") as lock:
        if os.name == "nt":
            import msvcrt
            lock.seek(0)
            # LK_LOCK sleeps a full second per collision, exhausting its ten attempts in bursts.
            retry_sharing(lambda: msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1), timeout=10.0)
        else:
            import fcntl
            fcntl.flock(lock, fcntl.LOCK_EX)
        yield
