const Handoff = require("../../models/Handoff");
const Case = require("../../models/Case");
const { STATUS } = require("../../models/statusMachine");
const { writeAudit } = require("../audit/audit.service");
const env = require("../../config/env");
const { emitToCase } = require("../../sockets");

let timerHandle = null;
let running = false;

const CHECK_MS = 10000;

async function checkEscalations() {
  if (running) return;
  running = true;
  try {
    const now = new Date();

    // Sent -> Overdue
    const overdue = await Handoff.find({ status: "Sent", dueAt: { $lt: now } }).lean();
    for (const h of overdue) {
      await Handoff.updateOne({ _id: h._id, status: "Sent" }, { $set: { status: "Overdue" } });
      await Case.updateOne({ _id: h.caseId, status: STATUS.SENT }, { $set: { status: STATUS.OVERDUE } });
      await writeAudit({
        actor: null,
        actorRole: "system",
        action: "HANDOFF_OVERDUE",
        caseId: h.caseId,
        payload: { handoffId: h._id },
      });
      emitToCase(String(h.caseId), "handoff:escalated", { handoffId: String(h._id), level: "supervisor", status: "Overdue" });
    }

    // Overdue -> Escalated (after grace)
    const graceCutoff = new Date(now.getTime() - env.ESCALATION_GRACE_SECONDS * 1000);
    const overdueTooLong = await Handoff.find({ status: "Overdue", dueAt: { $lt: graceCutoff } }).lean();
    for (const h of overdueTooLong) {
      await Handoff.updateOne({ _id: h._id, status: "Overdue" }, { $set: { status: "Escalated", escalationLevel: "district_control_room" } });
      await Case.updateOne({ _id: h.caseId, status: STATUS.OVERDUE }, { $set: { status: STATUS.ESCALATED } });
      await writeAudit({
        actor: null,
        actorRole: "system",
        action: "HANDOFF_ESCALATED",
        caseId: h.caseId,
        payload: { handoffId: h._id, level: "district_control_room" },
      });
      emitToCase(String(h.caseId), "handoff:escalated", { handoffId: String(h._id), level: "district_control_room", status: "Escalated" });
    }
  } catch (e) {
    console.error("[timer] error:", e.message);
  } finally {
    running = false;
  }
}

function startTimer() {
  if (timerHandle) return;
  timerHandle = setInterval(checkEscalations, CHECK_MS);
  console.log("[timer] started");
}

function stopTimer() {
  if (timerHandle) clearInterval(timerHandle);
  timerHandle = null;
  console.log("[timer] stopped");
}

module.exports = { startTimer, stopTimer, checkEscalations };