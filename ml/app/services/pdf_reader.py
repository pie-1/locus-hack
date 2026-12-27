"""Read the text of a PDF: text layer first, OCR only for scanned pages."""
import logging
from dataclasses import dataclass, field
from typing import List

from app.services.nepali_text import normalize_pdf_text, text_quality

logger = logging.getLogger("hp.pdf")


@dataclass
class PdfResult:
    text: str
    method: str
    quality: float
    pages: int = 0
    visual_order_fixed: bool = False
    warnings: List[str] = field(default_factory=list)


def _pages_pymupdf(path: str) -> List[str]:
    try:
        import pymupdf
    except ImportError:
        import fitz as pymupdf
    with pymupdf.open(path) as doc:
        if doc.needs_pass:
            raise ValueError("PDF is password protected")
        return [p.get_text("text") for p in doc]


def _pages_pypdf(path: str) -> List[str]:
    from pypdf import PdfReader

    reader = PdfReader(path)
    if reader.is_encrypted:
        raise ValueError("PDF is password protected")
    out = []
    for page in reader.pages:
        try:
            out.append(page.extract_text() or "")
        except Exception:
            out.append("")
    return out


def _ocr(path: str, warnings: List[str]) -> str:
    try:
        import pymupdf
        import pytesseract
        from PIL import Image
    except ImportError as e:
        warnings.append(f"OCR is not available ({e.name} is not installed)")
        return ""
    try:
        langs = set(pytesseract.get_languages())
    except Exception:
        warnings.append("OCR is not available (tesseract is not installed)")
        return ""
    lang = next((l for l in ("nep+eng", "hin+eng") if all(p in langs for p in l.split("+"))), None)
    if not lang:
        warnings.append("OCR needs the tesseract language pack 'nep' (or 'hin'); none is installed")
        return ""
    parts = []
    with pymupdf.open(path) as doc:
        for page in doc:
            pix = page.get_pixmap(dpi=200)
            img = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
            parts.append(pytesseract.image_to_string(img, lang=lang))
    return "\n".join(parts)


def read_pdf(path: str) -> PdfResult:
    warnings: List[str] = []
    try:
        pages = _pages_pymupdf(path)
    except ImportError:
        pages = _pages_pypdf(path)
    except ValueError:
        raise
    except Exception as e:
        logger.warning("pymupdf failed (%s); trying pypdf", e)
        pages = _pages_pypdf(path)

    raw = "\n".join(pages).strip()
    raw = raw.replace("\x00", "")            # strip null bytes from broken PDF fonts

    text, fixed = normalize_pdf_text(raw)
    quality = text_quality(text)
    method = "text-layer" if text.strip() else "empty"

    if len(text.strip()) < 40 or quality < 0.3:
        ocr_text = _ocr(path, warnings)
        if ocr_text.strip():
            text, fixed = ocr_text.strip(), False
            quality = text_quality(text)
            method = "ocr"

    return PdfResult(
        text=text,
        method=method,
        quality=round(quality, 2),
        pages=len(pages),
        visual_order_fixed=fixed,
        warnings=warnings,
    )
def read_pdf_text(path: str) -> str:
    """Compatibility helper: return the extracted text only."""
    return read_pdf(path).text