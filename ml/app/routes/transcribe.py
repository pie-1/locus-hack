import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.asr import transcribe_file
from app.services.diarize import diarize_and_label

logger = logging.getLogger("hp.transcribe")
router = APIRouter()


class TranscribeReq(BaseModel):
    audioPath: str
    partial: bool = False


@router.post("/transcribe")
def transcribe(req: TranscribeReq):
    try:
        logger.info(f"[transcribe] file={req.audioPath}")
        text, segs = transcribe_file(req.audioPath, language="ne")
        segs = diarize_and_label(req.audioPath, segs)
        logger.info(f"[transcribe] segments={len(segs)} text_chars={len(text)}")
        return {
            "text": text,
            "isPartial": False,
            "speakers": sorted({s["speaker"] for s in segs}),
            "segments": segs,
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=f"Audio not found: {e}")
    except Exception as e:
        logger.exception("[transcribe] failed")
        raise HTTPException(status_code=500, detail=str(e))