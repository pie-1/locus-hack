from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import re
import os

app = FastAPI(title="Hello Police AI Service")

class AudioRequest(BaseModel):
    audioPath: str
    partial: bool = False

class Segment(BaseModel):
    start: float
    end: float
    text: str
    confidence: float

class TranscribeResponse(BaseModel):
    text: str
    isPartial: bool
    segments: List[Segment]

class ExtractRequest(BaseModel):
    segments: List[Segment]

class Field(BaseModel):
    key: str
    value: str
    audioStart: float
    audioEnd: float
    confidence: float

class MissingField(BaseModel):
    key: str
    question: str

class ExtractResponse(BaseModel):
    fields: List[Field]
    missingFields: List[MissingField]
    suggestedFormType: str

class ClassifyResponse(BaseModel):
    label: str
    confidence: float
    evidenceSpans: List[dict]

class TriageRequest(BaseModel):
    text: str
    location: Optional[dict] = None

class TriageResponse(BaseModel):
    caseType: str
    suggestedCardKey: str
    suggestedUnitType: str
    reason: str

@app.get("/health")
async def health():
    return {"ok": True}

@app.post("/transcribe", response_model=TranscribeResponse)
async def transcribe(req: AudioRequest):
    from app.audio.asr import get_asr_service
    asr = get_asr_service()
    try:
        text, segments = asr.transcribe(req.audioPath, language="ne")
        return {
            "text": text,
            "isPartial": False,
            "segments": segments
        }
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/extract", response_model=ExtractResponse)
async def extract(req: ExtractRequest):
    # Extract structured fields from Nepali segments using pattern matching
    all_text = " ".join([s.text for s in req.segments])

    fields = []
    missing_fields = []

    # Extract complainant name patterns
    name_match = re.search(r'(सीता|राम|हरि|श्याम|कमल)\s+(शर्मा|सिंह|कुमार|गुरुङ|रावत)', all_text)
    if name_match:
        fields.append({
            "key": "complainant.name",
            "value": name_match.group(0),
            "audioStart": 0.0,
            "audioEnd": 0.0,
            "confidence": 0.85
        })

    # Extract vehicle number patterns (Nepali format: लु ३ प ४५६७)
    vehicle_match = re.search(r'[क-ह][्?]\s*\d+\s*[प]\s*\d+', all_text)
    if vehicle_match:
        fields.append({
            "key": "vehicle.number",
            "value": vehicle_match.group(0).replace('्', ''),
            "audioStart": 0.0,
            "audioEnd": 0.0,
            "confidence": 0.8
        })
    else:
        missing_fields.append({
            "key": "vehicle.number",
            "question": "यदि सवारी सम्बन्धी छ भने गाडीको नम्बर के हो?"
        })

    # Extract accusation description
    acc_match = re.search(r'(थाहा नभएको|कसूर गर्ने व्यक्ति|अग्लो कदको|कालो ज्याकेट)', all_text)
    if acc_match:
        fields.append({
            "key": "accused.description",
            "value": acc_match.group(0),
            "audioStart": 0.0,
            "audioEnd": 0.0,
            "confidence": 0.8
        })

    missing_fields.append({
        "key": "accused.name",
        "question": "कसूर गर्ने व्यक्तिको नाम के हो?"
    })

    missing_fields.append({
        "key": "accused.address",
        "question": "कसूर गर्ने व्यक्तिको ठेगाना के हो?"
    })

    return {
        "fields": fields,
        "missingFields": missing_fields,
        "suggestedFormType": "Schedule5"
    }

@app.post("/classify", response_model=ClassifyResponse)
async def classify(req: ExtractRequest):
    # Emergency classification based on keyword matching
    all_text = " ".join([s.text for s in req.segments])
    text_lower = all_text.lower()

    emergency_keywords = ["बेपत्ता", "मरेको", "हत्या", "हत्या", "छोरी", "बालिका", "हत्या", "हत्या गरेको", "मारेको", "गुस्सा"]
    intermediate_keywords = ["चोरी", "theft", "गँदा", "हावा", "दुर्घटना"]

    evidence_spans = []

    for i, seg in enumerate(req.segments):
        for kw in emergency_keywords:
            if kw in seg.text:
                evidence_spans.append({
                    "start": seg.start,
                    "end": seg.end,
                    "text": seg.text
                })

    if evidence_spans:
        return {
            "label": "EMERGENCY",
            "confidence": 0.85,
            "evidenceSpans": evidence_spans[:3]
        }

    for seg in req.segments:
        for kw in intermediate_keywords:
            if kw in seg.text:
                evidence_spans.append({
                    "start": seg.start,
                    "end": seg.end,
                    "text": seg.text
                })

    if evidence_spans:
        return {
            "label": "INTERMEDIATE",
            "confidence": 0.75,
            "evidenceSpans": evidence_spans[:3]
        }

    return {
        "label": "SCAM",
        "confidence": 0.5,
        "evidenceSpans": []
    }

@app.post("/triage", response_model=TriageResponse)
async def triage(req: TriageRequest):
    # Deterministic triage based on keyword matching
    text = req.text.lower()

    # Emergency keywords
    if "बेपत्ता" in text or "মরেন" in text or "হত্যা" in text:
        return {
            "caseType": "missing_person",
            "suggestedCardKey": "missing_person",
            "suggestedUnitType": "control_room",
            "reason": "तुरुन्त आपतकालीन अवस्था। १०० मा कल संपर्क गर्नुहोस्।"
        }

    # Cyber fraud keywords
    if "पैसा" in text or "ह्याक" in text or "fraud" in text or "ब्यांक" in text:
        return {
            "caseType": "cyber_fraud",
            "suggestedCardKey": "cyber_fraud",
            "suggestedUnitType": "cyber_bureau",
            "reason": "संभावित अनलाइन ठगी। कृपया साइबर ब्यूरोमा सम्पर्क गर्नुहोस्।"
        }

    # Theft keywords
    if "चोरी" in text or "theft" in text or "मोटरसाइकल" in text:
        return {
            "caseType": "theft",
            "suggestedCardKey": "theft",
            "suggestedUnitType": "station",
            "reason": "चोरी सम्बन्धी उजुरी। नजिकैको प्रहरी चौकीमा जानुहोस्।"
        }

    # Domestic violence
    if "घरेलु" in text or "हिंसा" in text or "भिड़भिड़ा" in text:
        return {
            "caseType": "domestic_violence",
            "suggestedCardKey": "domestic_violence",
            "suggestedUnitType": "women_children",
            "reason": "घरेलु हिंसा सम्बन्धी। महिला तथा बालबालिका सेवा कक्षमा सम्पर्क गर्नुहोस्।"
        }

    # Sexual offence
    if "यौन" in text or "sexual" in text or "अपराध" in text:
        return {
            "caseType": "sexual_offence",
            "suggestedCardKey": "sexual_offence",
            "suggestedUnitType": "women_children",
            "reason": "यौन दुर्व्यवहार सम्बन्धी। महिला तथा बालबालिका सेवा कक्षमा सम्पर्क गर्नुहोस्।"
        }

    # Traffic
    if "दुर्घटना" in text or "ट्राफिक" in text or "सवारी" in text:
        return {
            "caseType": "traffic",
            "suggestedCardKey": "traffic",
            "suggestedUnitType": "station",
            "reason": "ट्राफिक जाँच वा दुर्घटना सम्बन्धी। नजिकैको ट्राफिक प्रहरीले जाँच गर्नुहोस्।"
        }

    # Default
    return {
        "caseType": "theft",
        "suggestedCardKey": "theft",
        "suggestedUnitType": "station",
        "reason": "कृपया थप विवरण दिनुहोस्।"
    }