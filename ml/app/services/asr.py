import os
import re
import logging
from faster_whisper import WhisperModel
from app.config import config

logger = logging.getLogger("hp.asr")

_model = None
_OTHER_SCRIPT_RE = re.compile(r"[\u0B80-\u0BFF\u0C00-\u0C7F\uAC00-\uD7AF]")

# Prompt that nudges the model to output Devanagari (not romanized).
DEVANAGARI_PROMPT = (
    "यो नेपाली प्रहरी जाहेरी हो। नेपाली देवनागरी लिपिमा मात्र लेख्नुहोस्। "
    "उदाहरण: मेरो नाम सीता शर्मा हो। मोटरसाइकल नम्बर लु ३ प ४५६७। "
    "मिति २०८३/०७/०५। राति ९:३० बजे। क्षति रु. १,८०,०००।"
)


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
        initial_prompt=DEVANAGARI_PROMPT,
        temperature=0.0,
    )

    out = []
    for s in segments:
        text = (s.text or "").strip()
        if _is_noise(text, getattr(s, "no_speech_prob", None)):
            continue
        conf = max(0.0, min(1.0, 1.0 + (s.avg_logprob / 10.0)))
        out.append({
            "start": float(s.start),
            "end": float(s.end),
            "text": text,
            "confidence": round(conf, 3),
        })

    full_text = " ".join(x["text"] for x in out)
    logger.info(f"[asr] segments={len(out)} chars={len(full_text)}")
    return full_text, out