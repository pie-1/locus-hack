# Hello Police — AI Service Contract

Node backend calls your FastAPI service at `AI_BASE_URL` (default `http://127.0.0.1:8000`).

## Hard rules (Node rejects violations with 502)

1. Response JSON must NOT contain any of these keys anywhere in the tree:
   `status`, `caseStatus`, `assignedUnit`, `approved`, `confirmedUnit`
2. All strings are UTF-8 Devanagari. Use `Content-Type: application/json; charset=utf-8`.
3. Never write to MongoDB. Node is the only writer.
4. `audioPath` is an absolute path on the same machine.
5. Inference must finish under 30s per request (Node aborts at 30s).
6. Never generate legal text, section numbers, rights, or constitution references.
   Node attaches hand-written legal cards and rights bullets. You only pick a key.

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
- `segments` required, array. Each item: `start` (float seconds), `end` (float seconds),
  `text` (string), `confidence` (0–1).
- `partial: true` → return whatever is decoded so far. If unsupported, return
  `{ "text": "", "isPartial": true, "segments": [] }` — Node degrades gracefully.
- Input audio: webm/opus (browser MediaRecorder) or wav/mp3. Convert with ffmpeg if needed.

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
- Canonical keys (use exactly):
  complainant.name, complainant.address, complainant.phone,
  incident.type, incident.placeText, incident.ward, incident.bsDate, incident.timeText,
  accused.name, accused.address, accused.description, accused.parentName,
  loss.amount, evidence.list, witness.name, witness.phone,
  vehicle.number, narrative
- `missingFields` are questions in Nepali, not empty strings.
- `suggestedFormType`: `"Schedule5"` for this demo.
- Use regex post-processing for phone (98XXXXXXXXX), vehicle plate, BS date (२०८३/०७/०६).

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
- `label` ∈ {"EMERGENCY", "INTERMEDIATE", "SCAM"}.
  Node maps them to A / B / S priorities; low-confidence EMERGENCY (< 0.6) downgrades to INTERMEDIATE (B).
- `evidenceSpans` required, at least one span inside the transcript.

---

## POST /triage

Request:
{ "text": "मेरो फेसबुक ह्याक भयो र पैसा काटियो", "location": { "lat": 27.70, "lng": 83.45 } | null }

Response:
{
  "caseType": "cyber_fraud",
  "suggestedCardKey": "cyber_fraud",
  "suggestedUnitType": "cyber_bureau",
  "reason": "Online fraud mentioned; Nepal Police policy routes cyber complaints to Cyber Bureau."
}

Rules:
- `caseType` and `suggestedCardKey` ∈ {
    "cyber_fraud", "theft", "domestic_violence",
    "missing_person", "sexual_offence", "traffic"
  }
- `suggestedUnitType` ∈ {
    "cyber_bureau", "women_children", "mpo", "dpo", "station", "control_room"
  }
- NEVER generate rights, section numbers, constitution articles, or legal advice.
  Node attaches the hand-written legal card and rights bullets.
- `reason` is a short plain English/Nepali sentence for the UI.

---

## Digit format decision

Store exactly what the citizen said (Devanagari if spoken that way, ASCII if typed).
Convert at print/display time only.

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

If `/extract` returns these with valid spans, integration passes.