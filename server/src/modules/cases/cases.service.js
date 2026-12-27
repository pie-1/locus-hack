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

  // Track previous state for recalculation
  const prevValue = field ? field.value : null;
  const prevConfirmedBy = field ? field.confirmedBy : null;
  const prevConfirmedAt = field ? field.confirmedAt : null;
  const prevNeedsConfirmation = field ? field.needsConfirmation : true;

  if (!field) {
    // New field being added
    caseDoc.fields.push({ key, value: newValue, corrections: [] });
    field = caseDoc.fields[caseDoc.fields.length - 1];
    // New field is initially unconfirmed unless it has a value
    field.confirmedBy = null;
    field.confirmedAt = null;
    field.needsConfirmation = !newValue || newValue === "Not stated";
  } else {
    // Existing field being edited
    field.corrections.push({ oldValue: field.value, newValue, editedBy: actorId, editedAt: new Date(), reason });
    field.value = newValue;
    field.editedBy = actorId;
    field.editedAt = new Date();
    if (reason) field.reason = reason;

    // Update confirmation status based on new value
    // Empty/null values cannot be complete or verified
    // 'Not stated' cannot be verified
    if (!newValue || newValue === "Not stated" || newValue === null) {
      field.confirmedBy = null;
      field.confirmedAt = null;
      field.needsConfirmation = true;
    } else {
      // Has a value - marked as needing confirmation only if not already confirmed by an officer
      if (!field.confirmedBy || field.confirmedBy.toString() !== actorId.toString()) {
        field.confirmedBy = actorId;
        field.confirmedAt = new Date();
      }
      field.needsConfirmation = false;
    }
  }

  await caseDoc.save();

  // Recalculate missing-field flags and overall case status
  await recalculateCaseStatus(caseDoc._id);

  await writeAudit({ actor: actorId, actorRole, action: "FIELD_EDITED", caseId: caseDoc._id, payload: { key, newValue } });
  return caseDoc;
}

// Recalculate missing-field flags and case status after field changes
async function recalculateCaseStatus(caseId) {
  const Case = require("../../models/Case");
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) return;

  // Recalculate missingFields based on current fields
  const missing = [];
  const present = new Set();

  caseDoc.fields.forEach((field) => {
    if (field.value && field.value !== null && field.value !== "Not stated") {
      present.add(field.key);
    }
  });

  // Required Schedule 5 fields that should be tracked
  const requiredFields = [
    "complainant.name",
    "complainant.phone",
    "accused.name",
    "accused.address",
    "incident.type",
    "incident.placeText",
    "incident.bsDate",
    "incident.timeText"
  ];

  requiredFields.forEach((key) => {
    if (!present.has(key)) {
      missing.push({ key, question: getMissingFieldQuestion(key) });
    }
  });

  caseDoc.missingFields = missing;
  await caseDoc.save();
}

function getMissingFieldQuestion(key) {
  const questions = {
    "complainant.name": "कसूर गर्ने व्यक्तिको नाम वा हुलिया के हो?",
    "complainant.phone": "नागरिकको फोन नम्बर के हो?",
    "accused.name": "कसूर गर्ने व्यक्तिको नाम वा हुलिया के हो?",
    "accused.address": "कसूर गर्ने व्यक्तिको ठेगाना के हो?",
    "incident.type": "घटना को प्रकार के हो?",
    "incident.placeText": "घनना को ठिकाना के हो?",
    "incident.bsDate": "घटनाको भगत वा दिनांक के हो?",
    "incident.timeText": "घटनाको समय के हो?"
  };
  return questions[key] || "सुचारु जानकारी के हो?";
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

  const user = await User.findById(actorId);
  if (!user) throw Object.assign(new Error("Officer not found"), { status: 401 });

  if (badgeId && user.badgeId && badgeId !== user.badgeId) {
    throw Object.assign(new Error("Police ID does not match your account"), { status: 401, code: "BADGE_MISMATCH" });
  }

  if (Array.isArray(faceDescriptor) && faceDescriptor.length === 128 && user.faceDescriptor) {
    const dist = euclidean(faceDescriptor, user.faceDescriptor);
    if (dist >= env.FACE_MATCH_THRESHOLD) {
      await writeAudit({
        actor: actorId, actorRole, action: "APPROVAL_DENIED_FACE_MISMATCH",
        caseId: caseDoc._id, payload: { distance: dist },
      });
      throw Object.assign(new Error(`Face does not match (distance ${dist.toFixed(3)})`), { status: 401, code: "FACE_MISMATCH" });
    }
    caseDoc.approvalProof = {
      method: "face",
      faceMatch: true,
      faceDistance: dist,
      badgeId: badgeId || user.badgeId,
      officerName: user.name,
      officerRank: user.rank,
      verifiedAt: new Date(),
    };
  } else {
    // fallback: badge + logged-in account only
    caseDoc.approvalProof = {
      method: "badge",
      faceMatch: null,
      faceDistance: null,
      badgeId: badgeId || user.badgeId,
      officerName: user.name,
      officerRank: user.rank,
      verifiedAt: new Date(),
    };
  }

  caseDoc.status = STATUS.APPROVED;
  caseDoc.approvedBy = actorId;
  caseDoc.approvedAt = new Date();
  await caseDoc.save();

  await writeAudit({
    actor: actorId, actorRole, action: "CASE_APPROVED", caseId: caseDoc._id,
    payload: { approvedAt: caseDoc.approvedAt.toISOString(), method: caseDoc.approvalProof.method },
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

async function registerLocally({ caseId, actorId, actorRole }) {
  const caseDoc = await Case.findById(caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });
  assertTransition(caseDoc.status, STATUS.APPROVED, actorRole);

  if (caseDoc.status !== STATUS.APPROVED) {
    throw Object.assign(new Error("Case must be approved before local registration"), { status: 400 });
  }
  const receiptNo = `RC-${new Date().getFullYear()}-${Math.floor(Math.random() * 90000 + 10000)}`;
  caseDoc.receiptNo = receiptNo;
  caseDoc.status = STATUS.CLOSED;
  await caseDoc.save();

  await writeAudit({
    actor: actorId,
    actorRole,
    action: "CASE_REGISTERED_LOCALLY",
    caseId: caseDoc._id,
    payload: { receiptNo },
  });
  return caseDoc;
}

module.exports = { createCase, getCaseById, editField, nextCaseNo, startReview, approveCase, sendCase, registerLocally };