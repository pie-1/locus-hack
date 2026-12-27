import re
import logging
from typing import List, Tuple

from app.services.nepali_numbers import normalize_for_extraction

logger = logging.getLogger("hp.extract")

# ---------- Devanagari patterns ----------
NAME_RE = re.compile(
    r'(सीता|सिता|राम|हरि|हरी|श्याम|कमल|गीता|अनिता|सुनिता|राजु|विष्णु|नारायण|पुष्प|मोहन|रमेश|सुरेश|दीपक|विकास|राजन|सुजन|मनिष|प्रकाश|बिनोद)\s+'
    r'(शर्मा|सिंह|कुमार|गुरुङ|रावत|थापा|अधिकारी|राई|कार्की|श्रेष्ठ|मगर|तामाङ|लिम्बु|राजभण्डारी|पौडेल|अर्याल|भट्टराई|खड्का|भण्डारी)'
)

VEHICLE_RE = re.compile(
    r'(?:लु|लू|प्र|वा|भे|के|गा|ना|सी|बा|रो|झा|जु|सं|बी|धे)\s*([0-9]{1,2})\s*([पचथजकखगघ])\s*([0-9]{3,5})'
)

PHONE_RE = re.compile(r'(9[5678]\d{8})')
BS_DATE_RE = re.compile(r'\b(20\d{2})[/\-](\d{1,2})[/\-](\d{1,2})\b')
TIME_RE = re.compile(
    r'(?:राति|बिहान|दिउँसो|साँझ)?\s*(?:करिब\s*)?([0-9]{1,2})\s*(?:[:：]\s*([0-9]{2})|बजे\s*([0-9]{1,2})\s*मिनेट)'
)
AMOUNT_RE = re.compile(r'(?:रु\.?|रुपैयाँ|रुपया|रुपयाँ|rs\.?)\s*([0-9][0-9,]*)')

PLACE_WORDS = (
    "काठमाडौं|काठमाडौँ|ललितपुर|भक्तपुर|बुटवल|पोखरा|विराटनगर|धरान|नेपालगन्ज|हेटौँडा|चितवन|दाङ|सुर्खेत|कास्की|रुपन्देही|बारा|पर्सा|मकवानपुर|धनुषा|सुनसरी|मोरङ"
)
ADDRESS_RE = re.compile(rf'({PLACE_WORDS})')
FULL_ADDRESS_RE = re.compile(
    rf'((?:{PLACE_WORDS})[^।\n]{{0,70}}?(?:नगरपालिका|पालिका|वडा\s*(?:नं\.?\s*)?[0-9]{{1,2}}|मिलनचोक|चोक|टोल)[^।\n]{{0,25}})'
)

WITNESS_RE = re.compile(
    r'साक्षी\s*[:\-]?\s*([\u0900-\u097F]{2,20}(?:\s+[\u0900-\u097F]{2,20})?)'
)
EVIDENCE_KEYS = ["ब्लुबुक", "सीसीटीभी", "फोटो", "भिडियो", "कागज", "रसिद", "स्क्रिनसट"]

ACCUSED_DESC_RE = re.compile(
    r'((?:करिब\s*)?[0-9]{1,2}\s*वर्षको[^।\n]{0,90})'
)


def _find_span(segments, start_idx, end_idx):
    cursor = 0
    start_t = end_t = None
    for seg in segments:
        text = seg.get("text", "")
        seg_start = cursor
        seg_end = cursor + len(text) + 1
        if start_t is None and seg_start <= start_idx < seg_end:
            start_t = seg.get("start", 0.0)
        if seg_start <= end_idx <= seg_end:
            end_t = seg.get("end", seg_start)
            break
        cursor = seg_end
    return (start_t, end_t)


def _collect_citizen_segments(segments):
    cit = [s for s in segments if s.get("speaker", "citizen") == "citizen"]
    long_cit = [s for s in cit if len(s.get("text", "")) > 25]
    if len(long_cit) >= max(2, len(segments) // 3):
        return cit
    return segments


def _add(fields, key, value, span, conf):
    if value is None:
        return
    if any(f["key"] == key for f in fields):
        return
    a, b = span
    fields.append({
        "key": key,
        "value": value.strip() if isinstance(value, str) else value,
        "audioStart": float(a if a is not None else 0.0),
        "audioEnd": float(b if b is not None else 0.0),
        "confidence": float(conf),
    })


def extract_fields(segments):
    cleaned = []
    for s in segments:
        s2 = dict(s)
        s2["text"] = normalize_for_extraction(s.get("text", ""))
        cleaned.append(s2)

    src = _collect_citizen_segments(cleaned)
    joined = " ".join(s.get("text", "") for s in src)
    logger.info(f"[extract] src={len(src)} chars={len(joined)}")
    fields = []

    m = NAME_RE.search(joined)
    if m:
        _add(fields, "complainant.name", m.group(0), _find_span(src, m.start(), m.end()), 0.88)

    m = FULL_ADDRESS_RE.search(joined)
    if m:
        _add(fields, "complainant.address", m.group(1), _find_span(src, m.start(1), m.end(1)), 0.82)

    m = ADDRESS_RE.search(joined)
    if m:
        _add(fields, "incident.placeText", m.group(0), _find_span(src, m.start(), m.end()), 0.85)

    m = PHONE_RE.search(joined)
    if m:
        _add(fields, "complainant.phone", m.group(1), _find_span(src, m.start(1), m.end(1)), 0.9)
    else:
        digits = re.sub(r"[^0-9]", "", joined)
        m = re.search(r"(9[5678][0-9]{8})", digits)
        if m:
            _add(fields, "complainant.phone", m.group(1), _find_span(src, 0, len(joined)), 0.85)

    m = VEHICLE_RE.search(joined)
    if m:
        _add(fields, "vehicle.number", f"लु {m.group(1)} {m.group(2)} {m.group(3)}",
             _find_span(src, m.start(), m.end()), 0.82)

    m = BS_DATE_RE.search(joined)
    if m:
        _add(fields, "incident.bsDate", f"{m.group(1)}/{m.group(2).zfill(2)}/{m.group(3).zfill(2)}",
             _find_span(src, m.start(), m.end()), 0.85)

    m = TIME_RE.search(joined)
    if m:
        h = m.group(1).zfill(2)
        mm = m.group(2) or m.group(3) or "00"
        _add(fields, "incident.timeText", f"{h}:{mm} बजे", _find_span(src, m.start(), m.end()), 0.8)

    m = AMOUNT_RE.search(joined)
    if m:
        _add(fields, "loss.amount", m.group(1), _find_span(src, m.start(1), m.end(1)), 0.78)
    else:
        digits = re.sub(r"[^0-9]", "", joined)
        m = re.search(r"(1[0-9]{4,6}|[1-9][0-9]{3,5})", digits)
        if m and len(m.group(1)) >= 4:
            _add(fields, "loss.amount", m.group(1), _find_span(src, 0, len(joined)), 0.6)

    m = WITNESS_RE.search(joined)
    if m:
        witness = m.group(1).strip()
        _add(fields, "witness.name", witness, _find_span(src, m.start(1), m.end(1)), 0.78)
        tail = joined[m.end(): m.end() + 80]
        pm = PHONE_RE.search(tail)
        if pm:
            _add(fields, "witness.phone", pm.group(1),
                 _find_span(src, m.end() + pm.start(1), m.end() + pm.end(1)), 0.72)

    ev_found = [kw for kw in EVIDENCE_KEYS if kw in joined]
    if ev_found:
        idx = joined.find(ev_found[0])
        _add(fields, "evidence.list", "; ".join(ev_found),
             _find_span(src, idx, idx + len(ev_found[0])), 0.75)

    m = ACCUSED_DESC_RE.search(joined)
    if m:
        _add(fields, "accused.description", m.group(1).strip(),
             _find_span(src, m.start(1), m.end(1)), 0.78)

    incident = None
    if "चोरी" in joined:
        incident = "चोरी"
    elif "ठगी" in joined or "ह्याक" in joined or "पैसा" in joined:
        incident = "साइबर ठगी"
    elif "हिंसा" in joined or "कुटपिट" in joined:
        incident = "घरेलु हिंसा"
    elif "दुर्घटना" in joined:
        incident = "सवारी दुर्घटना"
    elif "बेपत्ता" in joined:
        incident = "बेपत्ता व्यक्ति"
    if incident:
        _add(fields, "incident.type", incident, _find_span(src, 0, len(joined)), 0.88)

    if src:
        longest = max(src, key=lambda s: len(s.get("text", "")))
        _add(fields, "narrative", longest.get("text", ""),
             (longest.get("start", 0.0), longest.get("end", 0.0)), 0.8)

    missing = []
    present = {f["key"] for f in fields}
    for key, q in [
        ("complainant.name", "जाहेरी दिने व्यक्तिको नाम के हो?"),
        ("complainant.address", "तपाईंको ठेगाना (टोल सहित) के हो?"),
        ("complainant.phone", "सम्पर्क फोन नम्बर के हो?"),
        ("accused.name", "कसूर गर्ने व्यक्तिको नाम वा हुलिया के हो?"),
        ("accused.address", "कसूर गर्ने व्यक्तिको ठेगाना के हो?"),
        ("incident.placeText", "घटना कहाँ भयो?"),
        ("incident.bsDate", "कहिले भयो (मिति)?"),
        ("incident.timeText", "कति बजे भयो?"),
        ("evidence.list", "के-के प्रमाण छन्?"),
    ]:
        if key not in present:
            missing.append({"key": key, "question": q})

    logger.info(f"[extract] fields={len(fields)} missing={len(missing)}")
    return fields, missing


def extract_from_text(text: str):
    segs = [{"start": 0.0, "end": 0.0, "text": text, "confidence": 0.85, "speaker": "citizen"}]
    return extract_fields(segs)


def extract_from_pdf_result(pdf_result) -> Tuple[List[dict], List[dict]]:
    text = getattr(pdf_result, "text", "") or ""
    segs = [{"start": 0.0, "end": 0.0, "text": text, "confidence": 0.9, "speaker": "citizen"}]
    fields, missing = extract_fields(segs)
    for f in fields:
        f.setdefault("audioStart", 0.0)
        f.setdefault("audioEnd", 0.0)
        f.setdefault("source", "pdf")
    return fields, missing