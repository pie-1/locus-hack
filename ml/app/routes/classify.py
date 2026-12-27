from fastapi import APIRouter
from pydantic import BaseModel
from typing import List

router = APIRouter()

class Segment(BaseModel):
    start: float
    end: float
    text: str
    confidence: float = 0.8

class ClassifyReq(BaseModel):
    segments: List[Segment]

EMERGENCY = ["बेपत्ता", "हत्या", "मारेको", "छोरी", "बालिका", "आगो", "दुर्घटना भयो", "missing", "murder", "kidnap", "fire", "emergency"]
INTERMEDIATE = ["चोरी", "ठगी", "दुर्घटना", "जबरजस्ती", "theft", "fraud", "scam", "accident", "chori", "vayo", "chori vayo"]

@router.post("/classify")
def classify(req: ClassifyReq):
    text = " ".join(s.text for s in req.segments).lower()
    spans = []

    # Check for vehicle theft / theft explicitly
    if any(k in text for k in ["चोरी", "theft", "हरायो", "chori", "chori vayo"]):
        for s in req.segments:
            if any(k in s.text.lower() for k in ["चोरी", "theft", "हरायो", "chori"]):
                spans.append({"start": s.start, "end": s.end, "text": s.text})
        return {"label": "INTERMEDIATE", "confidence": 0.88, "evidenceSpans": spans[:3] if spans else [{"start": 0, "end": 1, "text": text}]}

    for kw in EMERGENCY:
        if kw in text:
            for s in req.segments:
                if kw in s.text.lower():
                    spans.append({"start": s.start, "end": s.end, "text": s.text})
            if spans:
                return {"label": "EMERGENCY", "confidence": 0.85, "evidenceSpans": spans[:3]}

    for kw in INTERMEDIATE:
        if kw in text:
            for s in req.segments:
                if kw in s.text.lower():
                    spans.append({"start": s.start, "end": s.end, "text": s.text})
            if spans:
                return {"label": "INTERMEDIATE", "confidence": 0.78, "evidenceSpans": spans[:3]}

    return {"label": "INTERMEDIATE", "confidence": 0.70, "evidenceSpans": []}