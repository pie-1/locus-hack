from fastapi import APIRouter
from pydantic import BaseModel
from typing import List
from app.services.extractor import extract_fields

router = APIRouter()

class Segment(BaseModel):
    start: float
    end: float
    text: str
    confidence: float = 0.8
    speaker: str = "citizen"

class ExtractReq(BaseModel):
    segments: List[Segment]

@router.post("/extract")
def extract(req: ExtractReq):
    segs = [s.dict() for s in req.segments]
    fields, missing = extract_fields(segs)
    return {
        "fields": fields,
        "missingFields": missing,
        "suggestedFormType": "Schedule5",
    }