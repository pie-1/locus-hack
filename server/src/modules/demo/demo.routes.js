const express = require("express");
const Case = require("../../models/Case");
const Handoff = require("../../models/Handoff");
const AuditEvent = require("../../models/AuditEvent");
const { requireAuth, requireRole } = require("../../middleware/auth");
const { verifyChain } = require("../audit/audit.service");
const { stopTimer, startTimer } = require("../timer/timer.service");
const { seedAll } = require("../../seed/seedAll");

const router = express.Router();

router.get("/audit/verify", requireAuth, async (_req, res, next) => {
  try {
    res.json(await verifyChain());
  } catch (e) {
    next(e);
  }
});

router.post("/reset", requireAuth, requireRole("supervisor", "admin"), async (_req, res, next) => {
  try {
    stopTimer();
    await Promise.all([
      Case.deleteMany({}),
      Handoff.deleteMany({}),
      AuditEvent.deleteMany({}),
    ]);
    const ids = await seedAll();
    startTimer();
    res.json({ ok: true, units: { dpo: ids.dpoId, station: ids.stationId } });
  } catch (e) {
    startTimer();
    next(e);
  }
});

module.exports = router;