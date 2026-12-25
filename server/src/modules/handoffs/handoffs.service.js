const Handoff = require("../../models/Handoff");
const Case = require("../../models/Case");
const { STATUS, assertTransition } = require("../../models/statusMachine");
const { writeAudit } = require("../audit/audit.service");
const env = require("../../config/env");

async function createHandoff({ caseDoc, toUnit, fromUnit, suggestedUnit, matchReason, actorId, actorRole }) {
  const dueAt = new Date(Date.now() + env.HANDOFF_DUE_SECONDS * 1000);
  const handoff = await Handoff.create({
    caseId: caseDoc._id,
    fromUnit: fromUnit || null,
    toUnit,
    suggestedUnit: suggestedUnit || toUnit,
    matchReason: matchReason || null,
    sentAt: new Date(),
    dueAt,
    status: "Sent",
    escalationLevel: "station",
  });

  await writeAudit({
    actor: actorId,
    actorRole,
    action: "HANDOFF_CREATED",
    caseId: caseDoc._id,
    payload: { handoffId: handoff._id, toUnit, dueAt: dueAt.toISOString(), matchReason },
  });

  return handoff;
}

async function ackHandoff({ handoffId, actorId, actorRole }) {
  const handoff = await Handoff.findById(handoffId);
  if (!handoff) throw Object.assign(new Error("Handoff not found"), { status: 404 });

  const caseDoc = await Case.findById(handoff.caseId);
  if (!caseDoc) throw Object.assign(new Error("Case not found"), { status: 404 });

  assertTransition(caseDoc.status, STATUS.ACKNOWLEDGED, actorRole);

  handoff.ackAt = new Date();
  handoff.status = "Acknowledged";
  await handoff.save();

  caseDoc.status = STATUS.ACKNOWLEDGED;
  await caseDoc.save();

  await writeAudit({
    actor: actorId,
    actorRole,
    action: "HANDOFF_ACKNOWLEDGED",
    caseId: caseDoc._id,
    payload: { handoffId: handoff._id },
  });

  return { handoff, caseDoc };
}

async function assignHandoff({ handoffId, assignedTo, actorId, actorRole }) {
  const handoff = await Handoff.findById(handoffId);
  if (!handoff) throw Object.assign(new Error("Handoff not found"), { status: 404 });

  const caseDoc = await Case.findById(handoff.caseId);
  assertTransition(caseDoc.status, STATUS.ASSIGNED, actorRole);

  handoff.assignedTo = assignedTo;
  handoff.status = "Assigned";
  await handoff.save();

  caseDoc.status = STATUS.ASSIGNED;
  await caseDoc.save();

  await writeAudit({
    actor: actorId,
    actorRole,
    action: "HANDOFF_ASSIGNED",
    caseId: caseDoc._id,
    payload: { handoffId: handoff._id, assignedTo },
  });

  return { handoff, caseDoc };
}

module.exports = { createHandoff, ackHandoff, assignHandoff };