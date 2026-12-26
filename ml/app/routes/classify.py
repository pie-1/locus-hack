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

EMERGENCY = ["बेपत्ता", "हत्या", "मारेको", "छोरी", "बालिका", "आगो", "दुर्घटना भयो"]
INTERMEDIATE = ["चोरी", "ठगी", "दुर्घटना", "जबरजस्ती"]

@router.post("/classify")
def classify(req: ClassifyReq):
    text = " ".join(s.text for s in req.segments)
    spans = []
    for kw in EMERGENCY:
        if kw in text:
            for s in req.segments:
                if kw in s.text:
                    spans.append({"start": s.start, "end": s.end, "text": s.text})
            if spans:
                return {"label": "EMERGENCY", "confidence": 0.85, "evidenceSpans": spans[:3]}

    for kw in INTERMEDIATE:
        if kw in text:
            for s in req.segments:
                if kw in s.text:
                    spans.append({"start": s.start, "end": s.end, "text": s.text})
            if spans:
                return {"label": "INTERMEDIATE", "confidence": 0.78, "evidenceSpans": spans[:3]}

    return {"label": "SCAM", "confidence": 0.4, "evidenceSpans": []}