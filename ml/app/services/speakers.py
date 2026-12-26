"""
Speaker separation for 2-speaker police call recordings.

Strategy (in priority order):
1. Explicit cue words in the text: "नागरिक" → citizen, "प्रहरी" / "अधिकारी" → calltaker.
2. Question-like text ends with '?' or common Nepali question endings → calltaker.
3. First long statement (>= 20 chars) → citizen.
4. Otherwise: alternate when the gap > 0.8s or when the previous speaker just finished a question.
5. Very short segments (< 8 chars) inherit the previous speaker instead of flipping.
"""

import re

QUESTION_ENDINGS = (
    "के हो", "के हो?", "कहाँ", "कसरी", "कहिले", "कति", "को हो", "हो?",
)

CITIZEN_CUES = ("नागरिक",)
CALLTAKER_CUES = ("प्रहरी", "अधिकारी", "प्रहरी अधिकारी")

QUESTION_RE = re.compile(r"[?？]\s*$")


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", (text or "").strip())


def _is_short(text: str) -> bool:
    return len(_norm(text)) < 8


def _has_cue(text: str, cues) -> bool:
    t = _norm(text)
    return any(c in t for c in cues)


def _looks_like_question(text: str) -> bool:
    t = _norm(text)
    if QUESTION_RE.search(t):
        return True
    return any(t.endswith(x) for x in QUESTION_ENDINGS)


def label_speakers(segments):
    if not segments:
        return segments

    out = []
    prev_speaker = None
    prev_end = None
    forced_next = None

    for i, raw in enumerate(segments):
        seg = dict(raw)
        text = _norm(seg.get("text", ""))
        start = float(seg.get("start", 0.0) or 0.0)
        end = float(seg.get("end", start) or start)

        # 1. Explicit cue overrides everything
        if _has_cue(text, CITIZEN_CUES) and len(text) <= 20:
            seg["speaker"] = "citizen"
            forced_next = "citizen"
            out.append(seg)
            prev_speaker = "citizen"
            prev_end = end
            continue

        if _has_cue(text, CALLTAKER_CUES) and len(text) <= 25:
            seg["speaker"] = "calltaker"
            forced_next = "calltaker"
            out.append(seg)
            prev_speaker = "calltaker"
            prev_end = end
            continue

        # 2. If the previous segment was a short cue, use the forced speaker
        if forced_next is not None and not _is_short(text):
            seg["speaker"] = forced_next
            forced_next = None
            out.append(seg)
            prev_speaker = seg["speaker"]
            prev_end = end
            continue

        # 3. Very short segments inherit previous speaker (do not flip)
        if _is_short(text) and prev_speaker is not None:
            seg["speaker"] = prev_speaker
            out.append(seg)
            prev_end = end
            continue

        # 4. Question-like → calltaker
        if _looks_like_question(text):
            speaker = "calltaker"
        else:
            # 5. First long segment → citizen
            if prev_speaker is None:
                speaker = "citizen"
            else:
                gap = start - (prev_end if prev_end is not None else start)
                if gap > 0.8:
                    speaker = "calltaker" if prev_speaker == "citizen" else "citizen"
                else:
                    speaker = "calltaker" if prev_speaker == "citizen" else "citizen"

        seg["speaker"] = speaker
        out.append(seg)
        prev_speaker = speaker
        prev_end = end

    return out