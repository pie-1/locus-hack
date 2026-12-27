const Case = require("../../models/Case");
const env = require("../../config/env");
const ai = require("../ai/ai.client");
const { writeAudit } = require("../audit/audit.service");
const { emitToCase } = require("../../sockets");
const { transcribeWithWhisper, classifyComplaint, extractComplaintFields, detectLanguageFromText } = require("../ai/ai.extras");
const { heuristicCaseType } = require("../triage/triage.service");

function sanitizeFields(fields, durationSec) {
  const allowed = new Set([
    "complainant.name", "complainant.address", "complainant.phone", "incident.type",
    "accused.name", "accused.address", "accused.parentName", "accused.description",
    "incident.placeText", "incident.bsDate", "incident.timeText", "narrative", "incident.description",
    "loss.amount", "evidence.list", "vehicle.number", "witness.name", "witness.phone",
  ]);
  const out = [];
  for (const f of fields || []) {
    if (!f?.key || !allowed.has(f.key)) continue;
    const key = f.key === "incident.description" ? "narrative" : f.key;
    const start = f.audioStart == null ? null : Number(f.audioStart);
    const end = f.audioEnd == null ? null : Number(f.audioEnd);
    const conf = f.confidence == null ? null : Number(f.confidence);
    const validSpan = Number.isFinite(start) && Number.isFinite(end) && end >= start && !(durationSec > 0 && end > durationSec + 0.5);
    out.push({
      key,
      value: f.value == null || f.value === "" ? null : f.value,
      audioStart: validSpan ? start : null,
      audioEnd: validSpan ? end : null,
      confidence: Number.isFinite(conf) ? Math.max(0, Math.min(1, conf)) : null,
      needsConfirmation: !Number.isFinite(conf) || conf < env.FIELD_CONFIDENCE_FLOOR || f.value == null || f.value === "",
    });
  }
  return out;
}

const DRAFT_FIELD_KEYS = [
  "complainant.name", "complainant.address", "complainant.phone", "incident.type",
  "accused.name", "accused.address", "accused.parentName", "accused.description",
  "incident.placeText", "incident.bsDate", "incident.timeText", "narrative",
  "loss.amount", "evidence.list", "vehicle.number", "witness.name", "witness.phone",
];

function completeMissingFields(fields, supplied = []) {
  const suppliedByKey = new Map((supplied || []).map((item) => [item.key, item]));
  const values = new Map((fields || []).map((field) => [field.key, field.value]));
  return DRAFT_FIELD_KEYS
    .filter((key) => values.get(key) == null || values.get(key) === "")
    .map((key) => suppliedByKey.get(key) || ({ key, question: `Please provide: ${key.replaceAll(".", " ")}` }));
}

async function runFinalAI({ caseId, audioPath, durationSec, lang = "auto", actorId, actorRole }) {
  let transcript = null;
  try {
    transcript = await transcribeWithWhisper({ audioPath, lang });
  } catch (e) {
    console.warn("[aiFlow] Groq transcription failed:", e.message);
  }
  if (!transcript) transcript = await ai.transcribe({ audioPath, partial: false });
  if (!transcript?.text?.trim()) throw Object.assign(new Error("No speech could be transcribed from this audio file."), { status: 422 });

  const segments = Array.isArray(transcript.segments) && transcript.segments.length
    ? transcript.segments
    : [{ start: 0, end: Number(durationSec || 0), text: transcript.text, confidence: null }];

  let extracted = null;
  try { extracted = await ai.extract({ segments }); } catch (e) {
    console.warn("[aiFlow] configured extraction failed; using language model fallback:", e.message);
  }
  if (!extracted?.fields?.length) extracted = await extractComplaintFields({ text: transcript.text });
  if (!extracted) throw Object.assign(new Error("Audio was transcribed, but complaint-field extraction is unavailable."), { status: 502 });

  let complaintClass = null;
  try { complaintClass = await classifyComplaint({ text: transcript.text }); } catch (e) {
    console.warn("[aiFlow] semantic classification unavailable:", e.message);
  }

  if (!complaintClass) {
    const fallbackType = heuristicCaseType(transcript.text);
    complaintClass = {
      caseType: fallbackType === "unclassified" ? "other" : fallbackType,
      confidence: fallbackType === "unclassified" ? 0.1 : 0.5,
      summary: "",
      reason: "Conservative fallback only; an officer must verify the category.",
      reviewRequired: true,
    };
  }

  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });

  caseDoc.fields = sanitizeFields(extracted.fields, durationSec);
  caseDoc.missingFields = completeMissingFields(caseDoc.fields, extracted.missingFields || []);

  if (complaintClass) {
    caseDoc.incident.type = complaintClass.caseType;
    caseDoc.classification = {
      caseType: complaintClass.caseType,
      confidence: complaintClass.confidence,
      summary: complaintClass.summary || "",
      reason: complaintClass.reason,
      reviewRequired: complaintClass.reviewRequired,
    };
  } else {
    caseDoc.classification = { caseType: "other", confidence: null, reason: "Automatic classification unavailable; officer review required.", reviewRequired: true };
  }

  await caseDoc.save();

  await writeAudit({
    actor: actorId, actorRole, action: "AI_EXTRACTED", caseId: caseDoc._id,
    payload: { fieldCount: caseDoc.fields.length, missingCount: caseDoc.missingFields.length, caseType: caseDoc.classification.caseType },
  });

  emitToCase(String(caseDoc._id), "form:final", {
    caseId: String(caseDoc._id),
    fields: caseDoc.fields,
    missingFields: caseDoc.missingFields,
    classification: caseDoc.classification,
  });

  return { caseDoc, transcript };
}

async function runPdfExtraction({ caseId, pdfPath, actorId, actorRole }) {
  const out = await ai.extractPdf({ pdfPath });
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });

  caseDoc.fields = sanitizeFields(out.fields || [], 0);
  caseDoc.missingFields = completeMissingFields(caseDoc.fields, out.missingFields || []);

  if (out.caseType) caseDoc.incident.type = out.caseType;

  await caseDoc.save();

  await writeAudit({
    actor: actorId,
    actorRole,
    action: "AI_EXTRACTED_PDF",
    caseId: caseDoc._id,
    payload: {
      fieldCount: caseDoc.fields.length,
      missingCount: caseDoc.missingFields.length,
    },
  });

  emitToCase(String(caseDoc._id), "form:final", {
    caseId: String(caseDoc._id),
    fields: caseDoc.fields,
    missingFields: caseDoc.missingFields,
    classification: caseDoc.classification,
  });

  return { caseDoc, out };
}

module.exports = { sanitizeFields, runFinalAI, runPdfExtraction };