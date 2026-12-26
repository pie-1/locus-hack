from fastapi import APIRouter, HTTPException
import os
from pydantic import BaseModel
from app.services.pdf_reader import read_pdf_text
from app.services.extractor import extract_from_text

router = APIRouter()

class PdfReq(BaseModel):
    pdfPath: str

@router.post("/extract-pdf")
def extract_pdf(req: PdfReq):
    if not os.path.exists(req.pdfPath):
        raise HTTPException(status_code=404, detail="PDF not found")
    try:
        text = read_pdf_text(req.pdfPath)
        fields, missing = extract_from_text(text)
        return {"text": text, "fields": fields, "missingFields": missing}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))