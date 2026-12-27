"""Severity (A/B/C/S) and routing suggestions. Pure functions, no I/O, easy to test."""
import re
from typing import Dict, List

from app.config import config

A_STRONG = [
    "हत्या", "मारेको", "मार्न खोज", "मार्ने धम्की", "बन्दुक", "चक्कु", "हतियार", "आगलागी", "आगो लागे",
    "आगो लागेको", "बलात्कार", "जबरजस्ती करणी", "अपहरण", "बन्धक", "बेहोस", "रगत", "ज्यान", "मृत्यु",
    "सास फेर्न", "आत्महत्या", "दुर्घटना भयो", "बेपत्ता",
]
ONGOING = re.compile(r"(?:दै\s*छ|दै\s*छन्|दैछ|गर्दै|हुँदै|भइरहेको|भैरहेको|अहिले|भर्खरै|तुरुन्त|छिटो आउनुहोस्)")
B_WORDS = [
    "चोरी", "ठगी", "ठग्", "दुर्घटना", "जबरजस्ती", "लुट", "कुटपिट", "मारपिट", "धम्की",
    "ह्याक", "अनलाइन", "घरेलु", "हिंसा",
]
S_WORDS = ["ठट्टा", "प्र्याङ्क", "prank", "टेस्ट गर्दै", "परीक्षण गर्दै", "फेक", "झुटो खबर", "रमाइलो गर्न"]

LEGACY = {"A": "EMERGENCY", "B": "INTERMEDIATE", "C": "INTERMEDIATE", "S": "SCAM"}

TRIAGE_RULES = [
    ("missing_person", ["बेपत्ता", "हराएको", "missing"], "control_room",
     "व्यक्ति बेपत्ता — तुरुन्त खबर गर्नुहोस्।"),
    ("cyber_fraud", ["ह्याक", "पैसा", "बैंक", "अनलाइन", "ठगी", "fraud", "cyber"], "cyber_bureau",
     "अनलाइन ठगी — साइबर ब्युरोमा सम्पर्क गर्नुहोस्।"),
    ("domestic_violence", ["घरेलु", "हिंसा", "कुटपिट"], "women_children",
     "घरेलु हिंसा — महिला तथा बालबालिका सेवा कक्षमा जानुहोस्।"),
    ("sexual_offence", ["यौन", "दुर्व्यवहार"], "women_children",
     "यौन दुर्व्यवहार — महिला तथा बालबालिका सेवा कक्षमा जानुहोस्।"),
    ("traffic", ["दुर्घटना", "ट्राफिक", "लाइसेन्स", "सवारी"], "station",
     "सवारी सम्बन्धी — नजिकको प्रहरी कार्यालय जानुहोस्।"),
    ("theft", ["चोरी", "मोटरसाइकल", "theft", "हरायो"], "station",
     "चोरी — नजिकको प्रहरी कार्यालय जानुहोस्।"),
]


def _spans(segments: List[dict], kws: List[str]) -> List[dict]:
    out, seen = [], set()
    for s in segments:
        text = s.get("text", "")
        low = text.lower()
        if any(k in low for k in kws):
            key = (s.get("start", 0.0), s.get("end", 0.0))
            if key not in seen:
                seen.add(key)
                out.append({"start": s.get("start", 0.0), "end": s.get("end", 0.0), "text": text})
    return out[:3]


def _result(code: str, conf: float, spans: List[dict], reasons: List[str], needs_review: bool = False) -> Dict:
    return {
        "label": LEGACY[code] if getattr(config, "CLASSIFY_LEGACY_LABELS", True) else code,
        "severity": code,
        "confidence": round(conf, 2),
        "evidenceSpans": spans,
        "reasons": reasons,
        "needsReview": needs_review or code in ("C", "S"),
    }


def classify_segments(segments: List[dict]) -> Dict:
    text = " ".join(s.get("text", "") for s in segments)
    low = text.lower()

    a_hits = [k for k in A_STRONG if k in low]
    if a_hits:
        ongoing = bool(ONGOING.search(text))
        return _result(
            "A",
            0.9 if ongoing else 0.85,
            _spans(segments, a_hits),
            ["आपतकालीन शब्द: " + ", ".join(a_hits[:3])]
            + (["अहिले भइरहेको जस्तो देखिन्छ"] if ongoing else []),
        )

    s_hits = [k for k in S_WORDS if k in low]
    if s_hits:
        return _result("S", 0.6, _spans(segments, s_hits),
                       ["शंकास्पद/प्र्याङ्क शब्द: " + ", ".join(s_hits[:3])], needs_review=True)

    b_hits = [k for k in B_WORDS if k in low]
    if b_hits:
        return _result("B", 0.78, _spans(segments, b_hits),
                       ["सामान्य घटना शब्द: " + ", ".join(b_hits[:3])])

    return _result("C", 0.5, [], ["कुनै स्पष्ट आपतकालीन शब्द भेटिएन — मान्छेले हेर्नुपर्छ"], needs_review=True)


def triage_text(text: str) -> Dict:
    t = (text or "").lower()
    for key, kws, unit, reason in TRIAGE_RULES:
        if any(k in t for k in kws):
            return {
                "caseType": key,
                "suggestedCardKey": key,
                "suggestedUnitType": unit,
                "reason": reason,
            }
    return {
        "caseType": "theft",
        "suggestedCardKey": "theft",
        "suggestedUnitType": "station",
        "reason": "थप विवरण आवश्यक छ।",
    }