# Hello Police — ML Service (self)

Run:
  python -m venv .venv && source .venv/bin/activate
  pip install -r requirements.txt
  cp .env.example .env
  uvicorn app.main:app --host 0.0.0.0 --port 8001

Optional:
- HF_TOKEN for WhisperX + pyannote diarization. Without it, turn-taking fallback runs.
- GROQ_API_KEY for /improve. Without it, /improve returns unchanged text.

Endpoints: /health, /transcribe, /extract, /classify, /triage, /extract-pdf, /improve