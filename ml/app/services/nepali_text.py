"""Helpers for Devanagari text coming out of PDFs and speech recognition."""
import re
from typing import Tuple

_DEV = "०१२३४५६७८९"
_TO_ASCII = str.maketrans(_DEV, "0123456789")
_TO_DEV = str.maketrans("0123456789", _DEV)


def to_ascii_digits(s: str) -> str:
    return (s or "").translate(_TO_ASCII)


def to_dev_digits(s: str) -> str:
    return (s or "").translate(_TO_DEV)


_C = "\u0915-\u0939\u0958-\u095F"
_CLUSTER = rf"(?:[{_C}]\u094D)*[{_C}]"
_MATRAS = "\u093E\u0940\u0941\u0942\u0943\u0944\u0947\u0948\u094B\u094C\u0901\u0902\u0903"

_I_BEFORE = re.compile(rf"\u093F({_CLUSTER})")
_REPH_AFTER = re.compile(rf"({_CLUSTER})([{_MATRAS}]*)\u0930\u094D")
_REPH_END = re.compile(rf"({_CLUSTER})([{_MATRAS}]*)\u0930\u094D(?![{_C}])")
_II_QUIRK = re.compile(rf"\u0907\u0930\u094D(?![{_C}])")

STOPWORDS = frozenset(
    "को मा लाई ले बाट छ छु हो हुँ थियो थिए भयो भएको गरेको गरी गर्न गर्ने र पनि यो त्यो उक्त मेरो मलाई उहाँ "
    "हामी तपाईं तथा वा तर भने पछि अगाडि बेला बजे मिति स्थान नाम ठेगाना नम्बर प्रहरी कार्यालय जिल्ला कानून "
    "बमोजिम व्यक्ति विवरण घटना सहित एक जना छन् हुन्छ हुनेछु हुनेछ".split()
)

_TOKEN = re.compile(r"[\u0900-\u097F]+")
_BAD_START = re.compile(r"^[\u093E-\u094D\u0901-\u0903]")


def fix_visual_order(text: str) -> str:
    if not text:
        return text
    text = _II_QUIRK.sub("\u0908", text)
    text = _I_BEFORE.sub(lambda m: m.group(1) + "\u093F", text)
    text = _REPH_AFTER.sub(lambda m: "\u0930\u094D" + m.group(1) + m.group(2), text)
    text = _REPH_END.sub(lambda m: "\u0930\u094D" + m.group(1) + m.group(2), text)
    return text


def bad_ratio(text: str) -> float:
    toks = _TOKEN.findall(text or "")
    if not toks:
        return 0.0
    bad = sum(1 for t in toks if _BAD_START.match(t) or t.endswith("\u0930\u094D"))
    return bad / len(toks)


def text_quality(text: str) -> float:
    toks = _TOKEN.findall(text or "")
    if not toks:
        return 0.0
    bad = sum(1 for t in toks if _BAD_START.match(t) or t.endswith("\u0930\u094D"))
    good_words = sum(1 for t in toks if t in STOPWORDS)
    bad_share = bad / len(toks)
    good_share = good_words / len(toks)
    score = 1.0 - min(1.0, bad_share * 3.0)
    if len(toks) >= 8:
        score = score * 0.7 + min(1.0, good_share * 6.0) * 0.3
    return max(0.0, min(1.0, round(score, 2)))


def normalize_pdf_text(text: str) -> Tuple[str, bool]:
    if not text:
        return text, False
    before = bad_ratio(text)
    fixed = fix_visual_order(text)
    after = bad_ratio(fixed)
    if after < before:
        return fixed, True
    return text, False