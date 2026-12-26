const crypto = require("crypto");
const Case = require("../../models/Case");
const User = require("../../models/User");
const { STATUS, assertTransition } = require("../../models/statusMachine");
const { writeAudit } = require("../audit/audit.service");
const { createHandoff } = require("../handoffs/handoffs.service");
const { euclidean } = require("../../utils/geo");
const env = require("../../config/env");

function nextCaseNo() {
  const y = new Date().getFullYear();
  const rnd = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `HP-${y}-${rnd}`;
}

async function createCase({ source, createdBy, actorRole, complainant = {}, incident = {}, location = {}, priority = "C", sensitive = false }) {
  const caseDoc = await Case.create({
    caseNo: nextCaseNo(),
    source,
    status: source === "online" ? STATUS.WAITING_FOR_OFFICER : STATUS.DRAFT,
    priority,
    sensitive,
    complainant,
    incident,
    location,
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
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });
  let field = caseDoc.fields.find((f) => f.key === key);
  if (!field) {
    caseDoc.fields.push({ key, value: newValue, confirmedBy: actorId, confirmedAt: new Date() });
  } else {
    field.corrections.push({ oldValue: field.value, newValue, editedBy: actorId, editedAt: new Date(), reason });
    field.value = newValue;
    field.confirmedBy = actorId;
    field.confirmedAt = new Date();
    field.needsConfirmation = false;
  }
  await caseDoc.save();
  await writeAudit({ actor: actorId, actorRole, action: "FIELD_EDITED", caseId: caseDoc._id, payload: { key, newValue } });
  return caseDoc;
}

async function startReview({ caseId, actorId, actorRole }) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });
  assertTransition(caseDoc.status, STATUS.IN_REVIEW, actorRole);
  caseDoc.status = STATUS.IN_REVIEW;
  await caseDoc.save();
  await writeAudit({ actor: actorId, actorRole, action: "CASE_REVIEW_STARTED", caseId: caseDoc._id, payload: {} });
  return caseDoc;
}

async function approveCase({ caseId, actorId, actorRole, faceDescriptor, badgeId }) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });
  assertTransition(caseDoc.status, STATUS.APPROVED, actorRole);

  if (badgeId) {
    const exists = await User.findOne({ badgeId });
    if (!exists) throw Object.assign(new Error("Police ID not found in officer table"), { status: 401, code: "INVALID_BADGE" });
  }
  if (!Array.isArray(faceDescriptor) || faceDescriptor.length !== 128) {
    throw Object.assign(new Error("Face descriptor required"), { status: 400, code: "FACE_REQUIRED" });
  }
  const user = await User.findById(actorId);
  if (!user || !user.faceDescriptor) throw Object.assign(new Error("No face template on file"), { status: 401 });

  const distance = euclidean(faceDescriptor, user.faceDescriptor);
  if (distance >= env.FACE_MATCH_THRESHOLD) {
    await writeAudit({
      actor: actorId, actorRole, action: "APPROVAL_DENIED_FACE_MISMATCH",
      caseId: caseDoc._id, payload: { distance, threshold: env.FACE_MATCH_THRESHOLD },
    });
    throw Object.assign(new Error(`Face mismatch (distance ${distance.toFixed(3)})`), { status: 401, code: "FACE_MISMATCH" });
  }

  caseDoc.status = STATUS.APPROVED;
  caseDoc.approvedBy = actorId;
  caseDoc.approvedAt = new Date();
  caseDoc.approvalProof = {
    method: "face",
    faceMatch: true,
    faceDistance: distance,
    badgeId: user.badgeId,
    officerName: user.name,
    officerRank: user.rank,
    verifiedAt: new Date(),
  };
  await caseDoc.save();

  await writeAudit({
    actor: actorId, actorRole, action: "CASE_APPROVED", caseId: caseDoc._id,
    payload: { approvedAt: caseDoc.approvedAt.toISOString(), faceDistance: distance, badgeId: user.badgeId },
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
    caseDoc, toUnit, matchReason, actorId, actorRole,
  });

  await writeAudit({
    actor: actorId, actorRole, action: "CASE_SENT", caseId: caseDoc._id,
    payload: { handoffId: handoff._id, toUnit },
  });
  return { caseDoc, handoff };
}

module.exports = { createCase, getCaseById, editField, nextCaseNo, startReview, approveCase, sendCase };