from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

class TriageReq(BaseModel):
    text: str
    location: Optional[dict] = None

RULES = [
    ("missing_person", ["बेपत्ता", "हराएको", "missing"], "control_room", "व्यक्ति बेपत्ता — तुरुन्त खबर गर्नुहोस्।"),
    ("cyber_fraud", ["ह्याक", "पैसा", "बैंक", "अनलाइन", "ठगी", "fraud", "cyber"], "cyber_bureau", "अनलाइन ठगी — साइबर ब्युरोमा सम्पर्क गर्नुहोस्।"),
    ("domestic_violence", ["घरेलु", "हिंसा", "कुटपिट"], "women_children", "घरेलु हिंसा — महिला तथा बालबालिका सेवा कक्षमा जानुहोस्।"),
    ("sexual_offence", ["यौन", "दुर्व्यवहार"], "women_children", "यौन दुर्व्यवहार — महिला तथा बालबालिका सेवा कक्षमा जानुहोस्।"),
    ("traffic", ["दुर्घटना", "ट्राफिक", "लाइसेन्स", "सवारी"], "station", "सवारी सम्बन्धी — नजिकको प्रहरी कार्यालय जानुहोस्।"),
    ("theft", ["चोरी", "मोटरसाइकल", "theft", "हरायो"], "station", "चोरी — नजिकको प्रहरी कार्यालय जानुहोस्।"),
]

@router.post("/triage")
def triage(req: TriageReq):
    text = (req.text or "").lower()
    for key, kws, unit_type, reason in RULES:
        if any(k in text for k in kws):
            return {
                "caseType": key,
                "suggestedCardKey": key,
                "suggestedUnitType": unit_type,
                "reason": reason,
            }
    return {
        "caseType": "unclassified",
        "suggestedCardKey": "unclassified",
        "suggestedUnitType": "station",
        "reason": "उपलब्ध विवरणमा घटना का प्रकार निर्धारित गर्न नसकिने छ।",
    }