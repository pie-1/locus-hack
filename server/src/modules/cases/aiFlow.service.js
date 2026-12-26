const Case = require("../../models/Case");
const env = require("../../config/env");
const ai = require("../ai/ai.client");
const { writeAudit } = require("../audit/audit.service");
const { emitToCase } = require("../../sockets");

function sanitizeFields(fields, durationSec) {
  const out = [];
  for (const f of fields || []) {
    const start = Number(f.audioStart);
    const end = Number(f.audioEnd);
    const conf = Number(f.confidence);
    if (!Number.isFinite(start) || !Number.isFinite(end)) continue;
    if (durationSec > 0 && end > durationSec + 0.5) continue;
    if (end < start) continue;
    out.push({
      key: f.key,
      value: f.value,
      audioStart: start,
      audioEnd: end,
      confidence: Number.isFinite(conf) ? conf : null,
      needsConfirmation: !Number.isFinite(conf) || conf < env.FIELD_CONFIDENCE_FLOOR,
    });
  }
  return out;
}

const CLASS_MAP = { EMERGENCY: "A", INTERMEDIATE: "B", SCAM: "S" };

async function runFinalAI({ caseId, audioPath, durationSec, actorId, actorRole }) {
  const transcript = await ai.transcribe({ audioPath, partial: false });
  const extracted = await ai.extract({ segments: transcript.segments });
  const callClass = await ai.classify({ segments: transcript.segments });

  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });

  caseDoc.fields = sanitizeFields(extracted.fields, durationSec);
  caseDoc.missingFields = extracted.missingFields || [];
  if (extracted.suggestedFormType) caseDoc.formType = extracted.suggestedFormType;

  if (callClass?.label) {
    const mapped = CLASS_MAP[callClass.label] || "C";
    caseDoc.priority = mapped;
    caseDoc.callClass = callClass.label;
  }

  await caseDoc.save();

  await writeAudit({
    actor: actorId, actorRole, action: "AI_EXTRACTED", caseId: caseDoc._id,
    payload: { fieldCount: caseDoc.fields.length, missingCount: caseDoc.missingFields.length, priority: caseDoc.priority },
  });

  emitToCase(String(caseDoc._id), "form:final", {
    caseId: String(caseDoc._id),
    fields: caseDoc.fields,
    missingFields: caseDoc.missingFields,
    priority: caseDoc.priority,
  });
  if (callClass?.label) {
    emitToCase(String(caseDoc._id), "call:classified", {
      caseId: String(caseDoc._id),
      label: caseDoc.callClass,
      severity: caseDoc.priority,
      confidence: callClass.confidence,
      evidenceSpans: callClass.evidenceSpans || [],
    });
  }
  return { caseDoc, transcript, callClass };
}

async function runPdfExtraction({ caseId, pdfPath, actorId, actorRole }) {
  const out = await ai.extractPdf({ pdfPath });
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });

  caseDoc.fields = sanitizeFields(out.fields || [], 0);
  caseDoc.missingFields = out.missingFields || [];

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
    priority: caseDoc.priority,
  });

  return { caseDoc, out };
}

module.exports = { sanitizeFields, runFinalAI, runPdfExtraction };