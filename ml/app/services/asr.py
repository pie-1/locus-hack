import os
import re
from faster_whisper import WhisperModel
from app.config import config

_model = None

# Any non-target script (Tamil, Kannada, Hangul, etc.) means the segment is noise.
_OTHER_SCRIPT_RE = re.compile(r"[\u0B80-\u0BFF\u0C00-\u0C7F\uAC00-\uD7AF]")

def get_model():
    global _model
    if _model is None:
        config.ensure_dirs()
        import torch
        device = "cuda" if torch.cuda.is_available() else "cpu"
        compute = "float16" if device == "cuda" else "int8"
        _model = WhisperModel(
            config.ASR_MODEL_SIZE,
            device=device,
            compute_type=compute,
            download_root=config.WHISPER_CACHE_DIR,
        )
    return _model


def _is_noise(text: str, no_speech_prob: float = None) -> bool:
    if not text or not text.strip():
        return True
    if _OTHER_SCRIPT_RE.search(text):
        return True
    if no_speech_prob is not None and no_speech_prob > 0.6 and len(text.strip()) < 15:
        return True
    # Pure punctuation / symbols
    if not re.search(r"[\u0900-\u097F\u0041-\u007A\u0030-\u0039]", text):
        return True
    return False


def transcribe_file(audio_path: str, language: str = "ne"):
    if not os.path.exists(audio_path):
        raise FileNotFoundError(audio_path)

    model = get_model()
    segments, info = model.transcribe(
        audio_path,
        language=language,
        task="transcribe",
        vad_filter=True,
        condition_on_previous_text=False,
    )

    out = []
    for s in segments:
        text = (s.text or "").strip()
        no_speech = getattr(s, "no_speech_prob", None)
        if _is_noise(text, no_speech):
            continue
        conf = max(0.0, min(1.0, 1.0 + (s.avg_logprob / 10.0)))
        out.append({
            "start": float(s.start),
            "end": float(s.end),
            "text": text,
            "confidence": round(conf, 3),
        })

    full_text = " ".join(x["text"] for x in out)
    return full_text, out