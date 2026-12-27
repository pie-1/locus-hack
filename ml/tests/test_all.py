import asyncio
import os
import tempfile

import pytest
from fastapi.testclient import TestClient

from app.config import config
from app.services import asr, llm
from app.services import nepali_text as nt
from app.services.classifier import classify_segments, triage_text
from app.services.extractor import extract_fields, extract_from_pdf_result
from app.services.paths import AUDIO_EXT, PDF_EXT, resolve_safe
from app.services.pdf_reader import read_pdf
from app.services.speakers import label_speakers

SAMPLE = os.path.join(os.path.dirname(__file__), "data", "police_complaint_sample.pdf")


def seg(t, s=0, e=5, c=0.9, sp="citizen"):
    return {"start": s, "end": e, "text": t, "confidence": c, "speaker": sp}


def F(fields):
    return {f["key"]: f for f in fields}


# ---- nepali text -------------------------------------------------------------

def test_visual_order_fix():
    assert nt.fix_visual_order("िवषय") == "विषय"
    assert nt.fix_visual_order("शमार्") == "शर्मा"
    assert nt.normalize_pdf_text("विषय: चोरी भएको बारे")[0] == "विषय: चोरी भएको बारे"


def test_ascii_digits():
    assert nt.to_ascii_digits("१२३") == "123"


# ---- pdf ---------------------------------------------------------------------

def test_sample_pdf_extracts():
    r = read_pdf(SAMPLE)
    assert r.method in ("text-layer", "ocr")
    assert r.quality >= 0.5
    fields, missing = extract_from_pdf_result(r)
    f = F(fields)
    assert f["complainant.name"]["value"] == "सीता शर्मा"
    assert f["vehicle.number"]["value"] == "लु ३ प ४५६७"
    assert f["incident.type"]["value"] == "चोरी"
    assert f["incident.bsDate"]["value"] == "२०८३/०७/०५"
    assert "accused.address" in {m["key"] for m in missing}


def test_pdf_visual_order_is_fixed():
    r = read_pdf(SAMPLE)
    assert "दर्ता नं." in r.text or "दर्ता" in r.text
    assert "\u093F\u0915" not in r.text  # no leftover i-matra before consonant


# ---- extractor ---------------------------------------------------------------

def test_audio_extraction_from_clean_transcript():
    segs = [
        seg("मेरो नाम सीता शर्मा हो, बुटवल उपमहानगरपालिका-११, मिलनचोक बस्छु।", 0, 6),
        seg("मेरो फोन नम्बर ९८०१२३४५६७ हो।", 6, 9),
        seg("आज बिहान मोटरसाइकल लु ३ प ४५६७ चोरी भयो।", 9, 13),
        seg("घटना राति करिब ९:३० बजे भयो, मिति २०८३/०७/०५।", 13, 17),
        seg("क्षति करिब रु. १,८०,००० छ।", 17, 20),
    ]
    fields, missing = extract_fields(segs)
    f = F(fields)
    assert f["complainant.name"]["value"] == "सीता शर्मा"
    assert f["vehicle.number"]["value"] == "लु ३ प ४५६७"
    assert f["incident.bsDate"]["value"] == "२०८३/०७/०५"
    assert f["incident.type"]["value"] == "चोरी"
    assert f["complainant.phone"]["value"] == "९८०१२३४५६७"
    assert f["incident.timeText"]["value"] == "राति करिब ९:३० बजे"
    assert f["loss.amount"]["value"] == "१,८०,०००"


def test_extracted_fields_have_audio_spans():
    segs = [
        seg("मेरो नाम सीता शर्मा हो।", 0, 3),
        seg("मोटरसाइकल लु ३ प ४५६७ चोरी भयो।", 3, 8),
    ]
    fields, _ = extract_fields(segs)
    for f in fields:
        assert f["audioStart"] is not None
        assert f["audioEnd"] is not None
        assert f["audioEnd"] >= f["audioStart"]
        assert 0.0 <= f["confidence"] <= 1.0


def test_missing_fields_reported():
    _, missing = extract_fields([seg("मेरो मोटरसाइकल चोरी भयो")])
    keys = {m["key"] for m in missing}
    # Now complainant.name is always asked when absent
    assert "complainant.name" in keys
    assert "accused.name" in keys
    assert "incident.bsDate" in keys


def test_speaker_filter_citizen_only():
    segs = [
        seg("कहाँबाट चोरी भयो?", 0, 2, sp="calltaker"),
        seg("मेरो नाम सीता शर्मा, बुटवलबाट।", 2, 6, sp="citizen"),
    ]
    fields, _ = extract_fields(segs)
    keys = {f["key"] for f in fields}
    assert "complainant.name" in keys
    assert "narrative" in keys


# ---- speakers ----------------------------------------------------------------

def test_speaker_question_marks_calltaker():
    segs = [
        seg("कहाँबाट चोरी भयो?", 0, 2),
        seg("मेरो मोटरसाइकल चोरी भयो।", 2, 5),
    ]
    out = label_speakers(segs)
    assert out[0]["speaker"] == "calltaker"
    assert out[1]["speaker"] == "citizen"


def test_speaker_short_segment_inherits():
    segs = [
        seg("मेरो नाम सीता शर्मा।", 0, 3),
        seg("हो।", 3, 3.5),
    ]
    out = label_speakers(segs)
    assert out[0]["speaker"] == "citizen"
    assert out[1]["speaker"] == "citizen"


# ---- classifier & triage -----------------------------------------------------

def test_classify_emergency():
    r = classify_segments([seg("मेरो छोरी बेपत्ता भयो", 0, 2)])
    assert r["label"] == "EMERGENCY"
    assert r["evidenceSpans"]


def test_classify_followup():
    r = classify_segments([seg("मेरो मोबाइल हराएको छ", 0, 2)])
    assert r["label"] in ("INTERMEDIATE", "SCAM")


def test_triage_cyber():
    r = triage_text("मेरो फेसबुक ह्याक भयो र बैंकबाट पैसा काटियो")
    assert r["caseType"] == "cyber_fraud"
    assert r["suggestedUnitType"] == "cyber_bureau"


def test_triage_theft():
    r = triage_text("मेरो मोटरसाइकल चोरी भयो")
    assert r["caseType"] == "theft"
    assert r["suggestedUnitType"] == "station"


# ---- llm guard ---------------------------------------------------------------

def test_llm_accept_keeps_digits():
    assert llm.accept("नम्बर ९८०१२३४५६७ हो", "नम्बर ९८०१२३४५६७ हो।") is True
    assert llm.accept("नम्बर ९८०१२३४५६७ हो", "नम्बर ९८०१२३४५६८ हो।") is False
    assert llm.accept("मेरो नाम सीता", "http://evil.example") is False


# ---- paths -------------------------------------------------------------------

def test_paths(tmp_path, monkeypatch):
    good = tmp_path / "a.mp3"
    good.write_bytes(b"x")
    bad = tmp_path / "a.sh"
    bad.write_text("x")
    monkeypatch.setattr(config, "FILE_ROOTS", [tmp_path.resolve()])
    assert resolve_safe(str(good), AUDIO_EXT)
    with pytest.raises(PermissionError):
        resolve_safe(str(bad), AUDIO_EXT)
    with pytest.raises(PermissionError):
        resolve_safe("/etc/passwd", PDF_EXT)