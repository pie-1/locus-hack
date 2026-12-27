"""Central configuration. Every setting is an environment variable (see .env.example)."""
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()


def _bool(name: str, default: bool) -> bool:
    v = os.getenv(name)
    return default if v is None else v.strip().lower() in ("1", "true", "yes", "on")


def _int(name: str, default: int) -> int:
    try:
        return int(os.getenv(name, str(default)))
    except ValueError:
        return default


def _float(name: str, default: float) -> float:
    try:
        return float(os.getenv(name, str(default)))
    except ValueError:
        return default


def _list(name: str, default: str = "") -> list:
    return [x.strip() for x in os.getenv(name, default).split(",") if x.strip()]


_DEFAULT_ASR_PROMPT = "प्रहरी कार्यालय, जाहेरी दरखास्त, मोटरसाइकल चोरी, साइबर ठगी, घरेलु हिंसा, बेपत्ता।"


class Config:
    PORT = _int("PORT", 8001)
    ALLOWED_ORIGINS = _list("ALLOWED_ORIGINS", "*")

    FILE_ROOTS = [
        Path(p).expanduser().resolve()
        for p in os.getenv("FILE_ROOTS", "").split(os.pathsep)
        if p.strip()
    ]
    MAX_AUDIO_MB = _int("MAX_AUDIO_MB", 100)
    MAX_PDF_MB = _int("MAX_PDF_MB", 20)

    ASR_BACKEND = os.getenv("ASR_BACKEND", "auto").strip().lower()
    ASR_FALLBACK_LOCAL = _bool("ASR_FALLBACK_LOCAL", True)
    ASR_MODEL_SIZE = os.getenv("ASR_MODEL_SIZE", "small")
    ASR_BEAM_SIZE = _int("ASR_BEAM_SIZE", 5)
    ASR_CPU_THREADS = _int("ASR_CPU_THREADS", 0)
    ASR_PROMPT = os.getenv("ASR_PROMPT", _DEFAULT_ASR_PROMPT)
    ASR_TIMEOUT = _float("ASR_TIMEOUT", 120.0)
    WHISPER_CACHE_DIR = os.getenv("WHISPER_CACHE_DIR", "./data/models/whisper")
    WARMUP = _bool("WARMUP", True)
    DEMO_SIDECAR = _bool("DEMO_SIDECAR", False)

    GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip() or None
    GROQ_ASR_MODEL = os.getenv("GROQ_ASR_MODEL", "whisper-large-v3")
    GROQ_CHAT_MODEL = os.getenv("GROQ_CHAT_MODEL", os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"))
    GROQ_MODEL = GROQ_CHAT_MODEL

    DIARIZATION = os.getenv("DIARIZATION", "heuristic").strip().lower()
    HF_TOKEN = os.getenv("HF_TOKEN", "").strip() or None

    CLASSIFY_LEGACY_LABELS = _bool("CLASSIFY_LEGACY_LABELS", True)

    def ensure_dirs(self):
        Path(self.WHISPER_CACHE_DIR).mkdir(parents=True, exist_ok=True)


config = Config()