import os
import torch
from faster_whisper import WhisperModel

class ASRService:
    def __init__(self, model_size="small"):
        # Explicit device handling for limited GPU memory
        device = "cuda" if torch.cuda.is_available() else "cpu"
        compute_type = "float16" if device == "cuda" else "int8"

        # Use a persistent cache directory
        cache_dir = "/home/ronnin/Projects/LCTEST/locus-hack/data/models/whisper"
        os.makedirs(cache_dir, exist_ok=True)

        self.model = WhisperModel(
            model_size,
            device=device,
            compute_type=compute_type,
            download_root=cache_dir
        )

    def transcribe(self, audio_path, language="ne"):
        if not os.path.exists(audio_path):
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        # Task 'transcribe' handles both Nepali and English
        segments, info = self.model.transcribe(
            audio_path,
            language=language,
            task="transcribe",
            vad_filter=True
        )

        result_segments = []
        full_text = []
        for s in segments:
            # Map logprob to a more readable confidence 0-1
            # logprob is usually negative, -1.0 to 0.0 is high, -10 is low
            confidence = max(0.0, min(1.0, 1.0 + (s.avg_logprob / 10.0)))

            result_segments.append({
                "start": s.start,
                "end": s.end,
                "text": s.text.strip(),
                "confidence": confidence
            })
            full_text.append(s.text.strip())

        return " ".join(full_text), result_segments

# Singleton
asr_service = None

def get_asr_service():
    global asr_service
    if asr_service is None:
        asr_service = ASRService()
    return asr_service
