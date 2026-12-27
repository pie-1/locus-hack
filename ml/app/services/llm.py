"""LLM clean-up of a transcript. Fix spelling and punctuation only — never facts."""
import logging
import re

import httpx

from app.config import config
from app.services.nepali_text import to_ascii_digits

logger = logging.getLogger("hp.llm")
GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

SYSTEM = (
    "You correct Nepali speech-to-text output. Fix spelling, spacing and punctuation only. "
    "Do not add, remove, translate or reorder facts. Keep every name, number, date and amount exactly as written. "
    "Do not mention laws. Reply with the corrected text only, no quotes, no explanation."
)


def _digits(s: str):
    return sorted(re.findall(r"[0-9]+", to_ascii_digits(s)))


def _latin(s: str) -> int:
    return len(re.findall(r"[A-Za-z]", s))


def accept(original: str, improved: str) -> bool:
    if not improved or not improved.strip():
        return False
    ratio = len(improved) / max(1, len(original))
    if not 0.6 <= ratio <= 1.5:
        return False
    if _digits(original) != _digits(improved):
        return False
    if re.search(r"https?://|www\.", improved):
        return False
    if _latin(improved) > _latin(original):
        return False
    return True


async def improve_text(text: str) -> dict:
    unchanged = {"original": text, "improved": text, "changed": False}
    if not config.GROQ_API_KEY or not (text or "").strip():
        return unchanged
    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            res = await client.post(
                GROQ_URL,
                headers={"Authorization": f"Bearer {config.GROQ_API_KEY}", "Content-Type": "application/json"},
                json={
                    "model": config.GROQ_CHAT_MODEL,
                    "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": text}],
                    "temperature": 0.0,
                    "max_tokens": 1200,
                },
            )
        if res.status_code != 200:
            logger.warning("improve: groq returned %s", res.status_code)
            return unchanged
        out = (res.json().get("choices", [{}])[0].get("message", {}).get("content") or "").strip()
    except Exception as e:
        logger.warning("improve failed: %s", e)
        return unchanged
    if not accept(text, out):
        logger.info("improve: rejected by safety check")
        return unchanged
    return {"original": text, "improved": out, "changed": out != text}