"""
Tries WhisperX + pyannote for real diarization.
Falls back to turn-taking (speakers.py) if HF token or whisperx not available.
"""

import os
from app.config import config
from app.services.speakers import label_speakers

def _try_whisperx(audio_path: str):
    if not config.HF_TOKEN:
        return None
    try:
        import whisperx
        import torch
        device = "cuda" if torch.cuda.is_available() else "cpu"
        compute = "float16" if device == "cuda" else "int8"

        model = whisperx.load_model(config.ASR_MODEL_SIZE, device, compute_type=compute, download_root=config.WHISPER_CACHE_DIR)
        audio = whisperx.load_audio(audio_path)
        result = model.transcribe(audio, batch_size=8, language="ne")

        model_a, metadata = whisperx.load_align_model(language_code="ne", device=device)
        aligned = whisperx.align(result["segments"], model_a, metadata, audio, device)

        diarize_model = whisperx.DiarizationPipeline(use_auth_token=config.HF_TOKEN, device=device)
        diar = diarize_model(audio)
        merged = whisperx.assign_word_speakers(diar, aligned)

        return merged.get("segments", [])
    except Exception:
        return None

def _map_speakers(segments):
    """Map raw diarization labels (SPEAKER_00/01) to citizen/calltaker."""
    if not segments:
        return []
    totals = {}
    for s in segments:
        spk = s.get("speaker") or "unknown"
        totals[spk] = totals.get(spk, 0.0) + max(0.0, float(s.get("end", 0)) - float(s.get("start", 0)))
    if not totals:
        return segments
    primary = max(totals, key=totals.get)
    mapping = {}
    alt_used = False
    for spk in totals:
        if spk == primary:
            mapping[spk] = "citizen"
        else:
            mapping[spk] = "calltaker"
    out = []
    for s in segments:
        spk = s.get("speaker") or primary
        out.append({
            "start": float(s.get("start", 0)),
            "end": float(s.get("end", 0)),
            "text": (s.get("text") or "").strip(),
            "confidence": float(s.get("confidence", 0.8) or 0.8),
            "speaker": mapping.get(spk, "citizen"),
        })
    return out

def diarize_and_label(audio_path: str, whisper_segments):
    """If WhisperX runs, prefer its labels; otherwise fallback to turn-taking."""
    wx = _try_whisperx(audio_path)
    if wx:
        return _map_speakers(wx)
    return label_speakers(whisper_segments)