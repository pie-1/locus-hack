import re

NAME_RE = re.compile(r'(सीता|सिता|राम|हरि|श्याम|कमल|गीता|अनिता|सुनिता|राजु|विष्णु|नारायण|पुष्प|मोहन)\s+(शर्मा|सिंह|कुमार|गुरुङ|रावत|थापा|अधिकारी|राई|कार्की|श्रेष्ठ)')
VEHICLE_RE = re.compile(r'\b(?:लु|प्र|वा|भे|के|गा|ना|सी|बा|रो|झा|जु|सं|बी|धे)\s*[०-९]{1,2}\s*[पचथज][०-९]{3,5}\b')
PHONE_RE = re.compile(r'(9[5678]\d{8}|\d{10})')
BS_DATE_RE = re.compile(r'([०-९\d]{4}[/\-][०-९\d]{1,2}[/\-][०-९\d]{1,2})')
TIME_RE = re.compile(r'(?:राति|बिहान|दिउँसो|साँझ)?\s*(?:करिब\s*)?([०-९\d]{1,2}[:：][०-९\d]{2})')
AMOUNT_RE = re.compile(r'(?:रु\.?|रुपैयाँ|rs\.?)\s*([०-९\d,]+)')
ADDRESS_RE = re.compile(r'(काठमाडौं|ललितपुर|भक्तपुर|बुटवल|पोखरा|विराटनगर|धरान|नेपालगन्ज|हेटौँडा|चितवन|र्का)\s*(?:[-–,\s]\s*वडा\s*नम्बर?\s*[०-९\d]+)?')

def _find_span(segments, start_idx, end_idx):
    cursor = 0
    start_t = None
    end_t = None
    for seg in segments:
        text = seg["text"]
        seg_start = cursor
        seg_end = cursor + len(text) + 1
        if start_t is None and seg_start <= start_idx < seg_end:
            start_t = seg["start"]
        if seg_start <= end_idx <= seg_end:
            end_t = seg["end"]
            break
        cursor = seg_end
    return (start_t, end_t)

def _collect_citizen_segments(segments):
    cit = [s for s in segments if s.get("speaker", "citizen") == "citizen"]
    return cit if cit else segments

def extract_fields(segments):
    src = _collect_citizen_segments(segments)
    joined = " ".join(s["text"] for s in src)

    fields = []
    def add(key, value, span, conf):
        if value is None:
            return
        a, b = span
        # avoid duplicate keys
        if any(f["key"] == key for f in fields):
            return
        fields.append({
            "key": key,
            "value": value.strip() if isinstance(value, str) else value,
            "audioStart": float(a if a is not None else 0.0),
            "audioEnd": float(b if b is not None else 0.0),
            "confidence": conf,
        })

    m = NAME_RE.search(joined)
    if m:
        add("complainant.name", m.group(0), _find_span(src, m.start(), m.end()), 0.88)
    else:
        # Fallback generic name extraction if intro present
        intro_m = re.search(r'(?:मेरो\s*नाम|नाम)\s+([अ-होष्र्]+)\s+([अ-होष्र्]+)', joined)
        if intro_m:
            add("complainant.name", f"{intro_m.group(1)} {intro_m.group(2)}", _find_span(src, intro_m.start(), intro_m.end()), 0.75)

    m = VEHICLE_RE.search(joined)
    if m:
        add("vehicle.number", m.group(0), _find_span(src, m.start(), m.end()), 0.82)

    m = PHONE_RE.search(joined)
    if m:
        add("complainant.phone", m.group(1), _find_span(src, m.start(1), m.end(1)), 0.9)

    m = BS_DATE_RE.search(joined)
    if m:
        add("incident.bsDate", m.group(0), _find_span(src, m.start(), m.end()), 0.85)

    m = TIME_RE.search(joined)
    if m:
        add("incident.timeText", m.group(0), _find_span(src, m.start(), m.end()), 0.8)

    m = AMOUNT_RE.search(joined)
    if m:
        add("loss.amount", m.group(1), _find_span(src, m.start(1), m.end(1)), 0.78)

    m = ADDRESS_RE.search(joined)
    if m:
        add("incident.placeText", m.group(0), _find_span(src, m.start(), m.end()), 0.85)

    if "चोरी" in joined or "theft" in joined:
        idx = max(joined.find("चोरी"), joined.find("theft"))
        add("incident.type", "चोरी", _find_span(src, idx, idx + 4), 0.9)
    elif "ठगी" in joined or "fraud" in joined or "पैसा" in joined:
        idx = max(joined.find("ठगी"), joined.find("fraud"), joined.find("पैसा"))
        add("incident.type", "साइबर ठगी", _find_span(src, idx, idx + 4), 0.9)
    elif "हिंसा" in joined or "कुटपिट" in joined:
        idx = max(joined.find("हिंसा"), joined.find("कुटपिट"))
        add("incident.type", "घरेलु हिंसा", _find_span(src, idx, idx + 4), 0.9)
    elif "दुर्घटना" in joined or "ट्राफिक" in joined:
        idx = max(joined.find("दुर्घटना"), joined.find("ट्राफिक"))
        add("incident.type", "सवारी दुर्घटना", _find_span(src, idx, idx + 4), 0.9)

    missing = []
    present = {f["key"] for f in fields}
    if "accused.name" not in present:
        missing.append({"key": "accused.name", "question": "कसूर गर्ने व्यक्तिको नाम वा हुलिया के हो?"})
    if "accused.address" not in present:
        missing.append({"key": "accused.address", "question": "कसूर गर्ने व्यक्तिको ठेगाना के हो?"})

    return fields, missing

def extract_from_text(text: str):
    segs = [{"start": 0.0, "end": 0.0, "text": text, "confidence": 0.85, "speaker": "citizen"}]
    return extract_fields(segs)
