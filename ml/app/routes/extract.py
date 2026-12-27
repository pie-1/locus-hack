from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
from app.services.extractor import extract_fields

router = APIRouter()


class Segment(BaseModel):
    start: float = 0.0
    end: float = 0.0
    text: str = ""
    confidence: float = 0.8
    speaker: str | None = None


class ExtractReq(BaseModel):
    segments: List[Segment]


@router.post("/extract")
def extract(req: ExtractReq):
    segs = [s.model_dump() for s in req.segments]
    fields, missing = extract_fields(segs)

    out = []
    for f in fields:
        out.append({
            "key": f["key"],
            "value": f["value"],
            "confidence": f.get("confidence", 0.8),
            "audioStart": float(f.get("audioStart", f.get("start", 0.0)) or 0.0),
            "audioEnd": float(f.get("audioEnd", f.get("end", 0.0)) or 0.0),
            "needsConfirmation": bool(f.get("weak", False)) or (f.get("confidence", 0.8) < 0.7),
        })

    return {
        "fields": out,
        "missingFields": missing,
        "suggestedFormType": "Schedule5",
    }