"""Safe file access. The Node backend sends file paths; never trust them blindly."""
import logging
from pathlib import Path

from app.config import config

logger = logging.getLogger("hp.paths")

AUDIO_EXT = {".wav", ".mp3", ".m4a", ".mp4", ".ogg", ".oga", ".opus", ".webm", ".flac", ".aac", ".3gp"}
PDF_EXT = {".pdf"}


def warn_if_dev_mode():
    if not config.FILE_ROOTS:
        logger.warning("FILE_ROOTS is empty: any audio/pdf path is readable. Set FILE_ROOTS before deploying.")


def resolve_safe(path: str, allowed_ext: set, max_mb: int = 0) -> str:
    """Return an absolute path, or raise ValueError / PermissionError / FileNotFoundError."""
    if not path or not isinstance(path, str) or "\x00" in path:
        raise ValueError("invalid path")
    p = Path(path).expanduser().resolve()
    if p.suffix.lower() not in allowed_ext:
        raise PermissionError(f"file type {p.suffix or '(none)'} is not allowed")
    if config.FILE_ROOTS and not any(p == r or r in p.parents for r in config.FILE_ROOTS):
        raise PermissionError("path is outside the allowed upload folders")
    if not p.is_file():
        raise FileNotFoundError(str(p))
    if max_mb and p.stat().st_size > max_mb * 1024 * 1024:
        raise ValueError(f"file is larger than {max_mb} MB")
    return str(p)