const crypto = require("crypto");
const Case = require("../../models/Case");
const { STATUS,assertTransition } = require("../../models/statusMachine");
const { createHandoff } = require("../handoffs/handoffs.service");
const { writeAudit } = require("../audit/audit.service");
const env = require("../../config/env");

function nextCaseNo() {
  const y = new Date().getFullYear();
  const rnd = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `HP-${y}-${rnd}`;
}

async function createCase({ source, createdBy, actorRole, complainant = {}, incident = {}, priority = "normal" }) {
  const caseDoc = await Case.create({
    caseNo: nextCaseNo(),
    source,
    status: source === "online" ? STATUS.WAITING_FOR_OFFICER : STATUS.DRAFT,
    priority,
    complainant,
    incident,
    trackingToken: crypto.randomBytes(16).toString("hex"),
    createdBy: createdBy || null,
    firstResponseDueAt: new Date(Date.now() + env.HANDOFF_DUE_SECONDS * 1000),
  });

  await writeAudit({
    actor: createdBy || null,
    actorRole: actorRole || "system",
    action: "CASE_CREATED",
    caseId: caseDoc._id,
    payload: { source, status: caseDoc.status },
  });

  return caseDoc;
}

async function getCaseById(id) {
  return Case.findById(id).lean();
}

async function editField({ caseId, key, newValue, actorId, actorRole, reason = null }) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) {
    const err = new Error("Case not found");
    err.status = 404;
    throw err;
  }
  let field = caseDoc.fields.find((f) => f.key === key);
  if (!field) {
    caseDoc.fields.push({
      key,
      value: newValue,
      needsConfirmation: false,
      confirmedBy: actorId,
      confirmedAt: new Date(),
    });
    field = caseDoc.fields[caseDoc.fields.length - 1];
  } else {
    field.corrections.push({
      oldValue: field.value,
      newValue,
      editedBy: actorId,
      editedAt: new Date(),
      reason,
    });
    field.value = newValue;
    field.confirmedBy = actorId;
    field.confirmedAt = new Date();
    field.needsConfirmation = false;
  }
  await caseDoc.save();

  await writeAudit({
    actor: actorId,
    actorRole,
    action: "FIELD_EDITED",
    caseId: caseDoc._id,
    payload: { key, newValue },
  });

  return caseDoc;
}

async function startReview({ caseId, actorId, actorRole }) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });
  assertTransition(caseDoc.status, STATUS.IN_REVIEW, actorRole);
  caseDoc.status = STATUS.IN_REVIEW;
  await caseDoc.save();
  await writeAudit({
    actor: actorId, actorRole, action: "CASE_REVIEW_STARTED",
    caseId: caseDoc._id, payload: {},
  });
  return caseDoc;
}

async function approveCase({ caseId, actorId, actorRole }) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });

  assertTransition(caseDoc.status, STATUS.APPROVED, actorRole);

  caseDoc.status = STATUS.APPROVED;
  caseDoc.approvedBy = actorId;
  caseDoc.approvedAt = new Date();
  await caseDoc.save();

  await writeAudit({
    actor: actorId,
    actorRole,
    action: "CASE_APPROVED",
    caseId: caseDoc._id,
    payload: { approvedAt: caseDoc.approvedAt.toISOString() },
  });

  return caseDoc;
}

async function sendCase({ caseId, toUnit, matchReason, actorId, actorRole }) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });

  assertTransition(caseDoc.status, STATUS.SENT, actorRole);

  caseDoc.status = STATUS.SENT;
  await caseDoc.save();

  const handoff = await createHandoff({
    caseDoc,
    toUnit,
    fromUnit: actorId ? null : null, // officer's unit not in token here; wired later
    suggestedUnit: toUnit,
    matchReason,
    actorId,
    actorRole,
  });

  await writeAudit({
    actor: actorId,
    actorRole,
    action: "CASE_SENT",
    caseId: caseDoc._id,
    payload: { handoffId: handoff._id, toUnit },
  });

  return { caseDoc, handoff };
}

module.exports = { createCase, getCaseById, editField, nextCaseNo, startReview, approveCase, sendCase };