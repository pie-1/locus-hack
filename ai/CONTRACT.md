# Hello Police — AI Service Contract

The Node backend calls your FastAPI service at `AI_BASE_URL` (default `http://127.0.0.1:8000`).

## Hard rules (enforced by Node, violations return 502)

1. Response JSON must NOT contain any of these keys anywhere in the tree:
   `status`, `caseStatus`, `assignedUnit`, `approved`, `confirmedUnit`
2. All strings are UTF-8 Devanagari. Send `Content-Type: application/json; charset=utf-8`.
3. Never write to MongoDB. Node is the only writer.
4. `audioPath` is an absolute path on the same machine.
5. Inference must finish under 30s per request (Node aborts at 30s).

---

## GET /health

Response: `{ "ok": true }`

---

## POST /transcribe

Request:
{ "audioPath": "/abs/path/file.webm", "partial": false }

Response:
{
  "text": "full transcript",
  "isPartial": false,
  "segments": [
    { "start": 0.0, "end": 2.4, "text": "मेरो मोटरसाइकल चोरी भयो", "confidence": 0.91 }
  ]
}

Rules:
- `segments` is required, array. Each: `start` seconds float, `end` float, `text` string, `confidence` 0–1.
- `partial: true` → return whatever is decoded so far. If unsupported, return
  `{ "text": "", "isPartial": true, "segments": [] }` — Node degrades gracefully.
- Input audio: webm/opus (browser MediaRecorder) or wav/mp3. Use ffmpeg to convert if needed.

---

## POST /extract

Request:
{ "segments": [ { "start": 0.0, "end": 2.4, "text": "...", "confidence": 0.91 } ] }

Response:
{
  "fields": [
    { "key": "complainant.name", "value": "सीता शर्मा", "audioStart": 0.0, "audioEnd": 1.8, "confidence": 0.88 },
    { "key": "vehicle.number", "value": "लु ३ प ४५६७", "audioStart": 12.3, "audioEnd": 14.1, "confidence": 0.62 }
  ],
  "missingFields": [
    { "key": "accused.address", "question": "कसूर गर्ने व्यक्तिको ठेगाना के हो?" }
  ],
  "suggestedFormType": "Schedule5"
}

Rules:
- Every field MUST have `audioStart`, `audioEnd`, `confidence`.
- A field without a matching transcript span MUST be omitted — never guess.
- Canonical keys (use exactly these):
  complainant.name, complainant.address, complainant.phone,
  incident.type, incident.placeText, incident.ward, incident.bsDate, incident.timeText,
  accused.name, accused.address, accused.description, accused.parentName,
  loss.amount, evidence.list, witness.name, witness.phone,
  vehicle.number, narrative
- `missingFields` are questions in Nepali, not empty strings.
- `suggestedFormType`: `"Schedule5"` for this demo.
- Use regex post-processing for phone (98XXXXXXXXX), vehicle plate, BS date (२०८३/०७/०६) — more reliable than LLM.

---

## POST /classify

Request:
{ "segments": [ { "start": 0.0, "end": 2.4, "text": "...", "confidence": 0.91 } ] }

Response:
{
  "label": "EMERGENCY",
  "confidence": 0.82,
  "evidenceSpans": [
    { "start": 1.2, "end": 2.4, "text": "मेरो छोरी बेपत्ता भयो" }
  ]
}

Rules:
- `label` ∈ {"EMERGENCY", "INTERMEDIATE", "SCAM"} (Nepal Police A/B/C classes).
- Node downgrades EMERGENCY with confidence < 0.6 to INTERMEDIATE.
- `evidenceSpans` is required, at least one span inside the transcript.

---

## Test with the Sita Sharma sample

Expected fields from the sample PDF:
- complainant.name = "सीता शर्मा"
- complainant.address = "बुटवल उपमहानगरपालिका-११, मिलनचोक"
- complainant.phone = "98XXXXXXXXX"
- incident.type = "चोरी"
- incident.placeText = "बुटवल-११, मिलनचोक"
- incident.bsDate = "२०८३/०७/०५"
- accused.name = "थाहा नभएको"
- accused.description = "करिब ३० वर्षको, कालो ज्याकेट लगाएको, अग्लो कदको"
- vehicle.number = "लु ३ प ४५६७"
- loss.amount = "1,80,000"
- witness.name = "हरि भण्डारी"
- witness.phone = "98XXXXXXXXX"

If /extract returns these with valid spans, integration passes.

## use any format from below

Digit format for `vehicle.number` and phone numbers: Devanagari (लु ३ प ४५६७) or ASCII (Lu 3 Pa 4567)?
Recommendation: store exactly what the citizen said; convert only at print/display time.