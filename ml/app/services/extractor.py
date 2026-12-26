import re

NAME_RE = re.compile(r'(सीता|राम|हरि|श्याम|कमल|गीता|अनिता|सुनिता|राजु|विष्णु|नारायण)\s+(शर्मा|सिंह|कुमार|गुरुङ|रावत|थापा|अधिकारी)')
VEHICLE_RE = re.compile(r'([\u0900-\u097F]{1,3})\s*([०-९\d]{1,3})\s*([\u0900-\u097F]{1,2})\s*([०-९\d]{3,5})')
PHONE_RE = re.compile(r'(9[678]\d{8})')
BS_DATE_RE = re.compile(r'([०-९]{4})[/\-]([०-९]{1,2})[/\-]([०-९]{1,2})')
TIME_RE = re.compile(r'(?:राति|बिहान|दिउँसो|साँझ)?\s*(?:करिब\s*)?([०-९\d]{1,2})[:：]([०-९\d]{2})')
AMOUNT_RE = re.compile(r'(?:रु\.?|रुपैयाँ)\s*([०-९\d,]+)')

def _find_span(segments, start_idx, end_idx):
    """Map character span back to first and last segment timestamps."""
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

    if "चोरी" in joined:
        idx = joined.find("चोरी")
        add("incident.type", "चोरी", _find_span(src, idx, idx + 4), 0.9)
    elif "ठगी" in joined:
        idx = joined.find("ठगी")
        add("incident.type", "ठगी", _find_span(src, idx, idx + 4), 0.9)

    if "बुटवल" in joined:
        idx = joined.find("बुटवल")
        add("incident.placeText", "बुटवल", _find_span(src, idx, idx + 5), 0.82)

    missing = []
    present = {f["key"] for f in fields}
    if "accused.name" not in present:
        missing.append({"key": "accused.name", "question": "कसूर गर्ने व्यक्तिको नाम के हो?"})
    if "accused.address" not in present:
        missing.append({"key": "accused.address", "question": "कसूर गर्ने व्यक्तिको ठेगाना के हो?"})
    if "vehicle.number" not in present and "चोरी" in joined:
        missing.append({"key": "vehicle.number", "question": "गाडीको नम्बर के हो?"})

    return fields, missing

def extract_from_text(text: str):
    segs = [{"start": 0.0, "end": 0.0, "text": text, "confidence": 0.85, "speaker": "citizen"}]
    return extract_fields(segs)