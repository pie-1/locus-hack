const express = require("express");
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

const Case = require("../../models/Case");
const Handoff = require("../../models/Handoff");
const Unit = require("../../models/Unit");
const User = require("../../models/User");
const AuditEvent = require("../../models/AuditEvent");
const env = require("../../config/env");

const { requireAuth, requireRole } = require("../../middleware/auth");
const { createCase } = require("../cases/cases.service");
const { runFinalAI } = require("../cases/aiFlow.service");
const { verifyChain } = require("../audit/audit.service");
const { stopTimer, startTimer } = require("../timer/timer.service");

const router = express.Router();

// Option B: simulate a call from an existing audio file in uploads/
router.post(
  "/simulate-call",
  requireAuth,
  requireRole("calltaker", "officer", "supervisor"),
  async (req, res, next) => {
    try {
      const { audioPath, durationSec = 60, complainant = {}, incident = {} } = req.body;

      const caseDoc = await createCase({
        source: "call",
        createdBy: req.user.id,
        actorRole: req.user.role,
        complainant,
        incident,
      });

      const abs = path.resolve(env.UPLOAD_DIR, audioPath);
      if (!fs.existsSync(abs)) {
        return res.status(400).json({ error: `Audio not found: ${abs}` });
      }

      runFinalAI({
        caseId: caseDoc._id,
        audioPath: abs,
        durationSec,
        actorId: req.user.id,
        actorRole: req.user.role,
      }).catch((e) => console.error("[aiFlow] error:", e.message));

      res.status(201).json({
        caseId: String(caseDoc._id),
        caseNo: caseDoc.caseNo,
        status: caseDoc.status,
        socketEvent: "form:final",
      });
    } catch (e) {
      next(e);
    }
  }
);

// Verify audit hash chain
router.get("/audit/verify", requireAuth, async (_req, res, next) => {
  try {
    res.json(await verifyChain());
  } catch (e) {
    next(e);
  }
});

// Reset demo data: stop timer, wipe, reseed, restart timer
router.post("/reset", requireAuth, requireRole("supervisor"), async (_req, res, next) => {
  try {
    stopTimer();

    await Promise.all([
      Case.deleteMany({}),
      Handoff.deleteMany({}),
      AuditEvent.deleteMany({}),
      Unit.deleteMany({}),
      User.deleteMany({}),
    ]);

    const dpo = await Unit.create({
      name: "DPO Rupandehi",
      type: "dpo",
      district: "Rupandehi",
      municipality: "Butwal",
      wards: [1, 2, 3, 10, 11],
      phone: "071-000001",
    });
    const station = await Unit.create({
      name: "Butwal Area Police Office",
      type: "station",
      district: "Rupandehi",
      municipality: "Butwal",
      wards: [11],
      parentUnit: dpo._id,
    });
    await Unit.create({
      name: "MPO Kathmandu",
      type: "mpo",
      district: "Kathmandu",
      municipality: "Kathmandu",
      wards: [1, 2, 3],
    });
    await Unit.create({
      name: "Cyber Bureau, Bhotahity",
      type: "cyber_bureau",
      district: "Kathmandu",
      municipality: "Kathmandu",
    });
    await Unit.create({
      name: "District Control Room, Rupandehi",
      type: "control_room",
      district: "Rupandehi",
      parentUnit: dpo._id,
    });

    const passwordHash = await bcrypt.hash("pass1234", 10);
    await User.create({ name: "Call Taker", email: "calltaker@hp.local", passwordHash, role: "calltaker", unitId: dpo._id });
    await User.create({ name: "Officer", email: "officer@hp.local", passwordHash, role: "officer", unitId: station._id });
    await User.create({ name: "Supervisor", email: "supervisor@hp.local", passwordHash, role: "supervisor", unitId: dpo._id });

    startTimer();
    res.json({ ok: true, units: { dpo: dpo._id, station: station._id } });
  } catch (e) {
    startTimer();
    next(e);
  }
});

module.exports = router;