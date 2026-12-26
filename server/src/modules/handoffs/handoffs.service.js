const Handoff = require("../../models/Handoff");
const Case = require("../../models/Case");
const { STATUS, assertTransition } = require("../../models/statusMachine");
const { writeAudit } = require("../audit/audit.service");
const env = require("../../config/env");

async function createHandoff({ caseDoc, toUnit, matchReason, actorId, actorRole }) {
  const dueAt = new Date(Date.now() + env.HANDOFF_DUE_SECONDS * 1000);
  const handoff = await Handoff.create({
    caseId: caseDoc._id,
    toUnit,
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

async function listHandoffsForUnit({ unitId }) {
  const handoffs = await Handoff.find({ toUnit: unitId }).sort({ sentAt: -1 }).lean();
  const caseIds = handoffs.map((h) => h.caseId);
  const cases = await Case.find({ _id: { $in: caseIds } })
    .select("caseNo status priority incident.type incident.placeText createdAt approvedAt")
    .lean();
  const byId = new Map(cases.map((c) => [String(c._id), c]));
  return handoffs.map((h) => ({
    handoff: h,
    case: byId.get(String(h.caseId)) || null,
  }));
}

module.exports = { createHandoff, ackHandoff, assignHandoff, listHandoffsForUnit };