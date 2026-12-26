import httpx
from app.config import config

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"

async def improve_text(text: str) -> dict:
    if not config.GROQ_API_KEY or not text.strip():
        return {"original": text, "improved": text, "changed": False}

    prompt = (
        "Rewrite the following complaint transcription in clear Nepali. "
        "Fix spelling and punctuation only. Do not add facts, do not remove facts, do not cite laws. "
        "Return only the improved text.\n\n"
        f"TEXT:\n{text}"
    )
    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            res = await client.post(
                GROQ_URL,
                headers={
                    "Authorization": f"Bearer {config.GROQ_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": config.GROQ_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.1,
                    "max_tokens": 400,
                },
            )
        if res.status_code != 200:
            return {"original": text, "improved": text, "changed": False}
        data = res.json()
        out = (data.get("choices", [{}])[0].get("message", {}).get("content") or "").strip()
        if not out:
            return {"original": text, "improved": text, "changed": False}
        return {"original": text, "improved": out, "changed": out != text}
    except Exception:
        return {"original": text, "improved": text, "changed": False}