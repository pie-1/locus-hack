import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

class Config:
    PORT = int(os.getenv("PORT", "8001"))
    ASR_MODEL_SIZE = os.getenv("ASR_MODEL_SIZE", "small")
    WHISPER_CACHE_DIR = os.getenv("WHISPER_CACHE_DIR", "./data/models/whisper")
    PYANNOTE_CACHE_DIR = os.getenv("PYANNOTE_CACHE_DIR", "./data/models/pyannote")
    HF_TOKEN = os.getenv("HF_TOKEN", "").strip() or None
    GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip() or None
    GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")

    @classmethod
    def ensure_dirs(cls):
        Path(cls.WHISPER_CACHE_DIR).mkdir(parents=True, exist_ok=True)
        Path(cls.PYANNOTE_CACHE_DIR).mkdir(parents=True, exist_ok=True)

config = Config()