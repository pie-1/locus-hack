const express = require("express");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const Case = require("../../models/Case");
const AuditEvent = require("../../models/AuditEvent");
const env = require("../../config/env");
const { requireAuth, requireRole } = require("../../middleware/auth");
const {
  createCase,
  getCaseById,
  editField,
  startReview,
  approveCase,
  sendCase,
  registerLocally,
} = require("./cases.service");
const { runFinalAI, runPdfExtraction } = require("./aiFlow.service");
const { upload } = require("./upload.middleware");
const { emitToCase } = require("../../sockets");

const router = express.Router();

const STAFF = ["calltaker", "officer", "supervisor", "department", "admin"];

router.post("/public", async (req, res, next) => {
  try {
    let createdBy = null;
    const token = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.slice(7)
      : null;
    if (token) {
      try {
        const payload = jwt.verify(token, env.JWT_SECRET);
        if (payload.role === "citizen") createdBy = payload.sub;
      } catch {}
    }
    const { complainant, incident, location } = req.body;
    const caseDoc = await createCase({
      source: "online",
      actorRole: "citizen",
      createdBy,
      complainant,
      incident,
      location,
    });
    res.status(201).json({
      caseNo: caseDoc.caseNo,
      status: caseDoc.status,
      trackingToken: caseDoc.trackingToken,
    });
  } catch (e) {
    next(e);
  }
});

router.post("/", requireAuth, requireRole(...STAFF), async (req, res, next) => {
  try {
    const caseDoc = await createCase({
      source: req.body.source || "call",
      createdBy: req.user.id,
      actorRole: req.user.role,
      complainant: req.body.complainant || {},
      incident: req.body.incident || {},
      location: req.body.location || {},
      priority: req.body.priority || "C",
    });
    res.status(201).json(caseDoc);
  } catch (e) {
    next(e);
  }
});

router.get("/mine", requireAuth, requireRole("citizen"), async (req, res, next) => {
  try {
    const cases = await Case.find({ createdBy: req.user.id }).sort({ createdAt: -1 }).lean();
    res.json(cases);
  } catch (e) {
    next(e);
  }
});

router.get("/", requireAuth, async (req, res, next) => {
  try {
    const q = {};
    if (req.query.status) q.status = req.query.status;
    const cases = await Case.find(q).sort({ createdAt: -1 }).limit(200).lean();
    res.json(cases);
  } catch (e) {
    next(e);
  }
});

router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const caseDoc = await getCaseById(req.params.id);
    if (!caseDoc) return res.status(404).json({ error: "Not found" });
    res.json(caseDoc);
  } catch (e) {
    next(e);
  }
});

router.get("/:id/audio-file", requireAuth, async (req, res) => {
  const dir = path.resolve(env.UPLOAD_DIR);
  if (!fs.existsSync(dir)) return res.status(404).end();
  const files = fs.readdirSync(dir).filter((f) => f.startsWith(req.params.id + "-"));
  if (!files.length) return res.status(404).end();
  res.sendFile(path.join(dir, files[0]));
});

router.patch(
  "/:id/fields/:key",
  requireAuth,
  requireRole(...STAFF),
  async (req, res, next) => {
    try {
      const updated = await editField({
        caseId: req.params.id,
        key: req.params.key,
        newValue: req.body.newValue,
        actorId: req.user.id,
        actorRole: req.user.role,
        reason: req.body.reason || null,
      });
      res.json(updated);
    } catch (e) {
      next(e);
    }
  }
);

router.post(
  "/:id/review",
  requireAuth,
  requireRole(...STAFF),
  async (req, res, next) => {
    try {
      const caseDoc = await startReview({
        caseId: req.params.id,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.json({ caseId: caseDoc._id, status: caseDoc.status });
    } catch (e) {
      next(e);
    }
  }
);

router.post(
  "/:id/approve",
  requireAuth,
  requireRole(...STAFF),
  async (req, res, next) => {
    try {
      const caseDoc = await approveCase({
        caseId: req.params.id,
        actorId: req.user.id,
        actorRole: req.user.role,
        faceDescriptor: req.body.faceDescriptor,
        badgeId: req.body.badgeId,
      });
      res.json({
        caseId: caseDoc._id,
        status: caseDoc.status,
        approvalProof: caseDoc.approvalProof,
      });
    } catch (e) {
      next(e);
    }
  }
);

router.post(
  "/:id/register",
  requireAuth,
  requireRole(...STAFF),
  async (req, res, next) => {
    try {
      const caseDoc = await registerLocally({
        caseId: req.params.id,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.json({ caseId: caseDoc._id, status: caseDoc.status, receiptNo: caseDoc.receiptNo });
    } catch (e) {
      next(e);
    }
  }
);

router.post(
  "/:id/send",
  requireAuth,
  requireRole(...STAFF),
  async (req, res, next) => {
    try {
      const { caseDoc, handoff } = await sendCase({
        caseId: req.params.id,
        toUnit: req.body.toUnit,
        matchReason: req.body.matchReason || null,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.json({
        caseId: caseDoc._id,
        status: caseDoc.status,
        handoffId: handoff._id,
        dueAt: handoff.dueAt,
      });
    } catch (e) {
      next(e);
    }
  }
);

router.post(
  "/:id/audio",
  requireAuth,
  requireRole(...STAFF),
  upload.single("audio"),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: "No audio file" });
      const caseDoc = await Case.findById(req.params.id);
      if (!caseDoc) return res.status(404).json({ error: "Case not found" });

      const durationSec = Number(req.body.durationSec || 60);

      runFinalAI({
        caseId: caseDoc._id,
        audioPath: req.file.path,
        durationSec,
        actorId: req.user.id,
        actorRole: req.user.role,
      }).catch((e) => {
        console.error("[aiFlow] error:", e.message);
        emitToCase(String(caseDoc._id), "ai:error", {
          caseId: String(caseDoc._id),
          error: e.message,
        });
      });

      res.status(202).json({
        caseId: String(caseDoc._id),
        storedAs: path.basename(req.file.path),
        status: "processing",
      });
    } catch (e) {
      next(e);
    }
  }
);

router.post(
  "/:id/pdf",
  requireAuth,
  requireRole(...STAFF),
  upload.single("pdf"),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: "No PDF uploaded" });
      const caseDoc = await Case.findById(req.params.id);
      if (!caseDoc) return res.status(404).json({ error: "Case not found" });

      runPdfExtraction({
        caseId: caseDoc._id,
        pdfPath: req.file.path,
        actorId: req.user.id,
        actorRole: req.user.role,
      }).catch((e) => {
        console.error("[aiFlow:pdf] error:", e.message);
        emitToCase(String(caseDoc._id), "ai:error", {
          caseId: String(caseDoc._id),
          error: e.message,
        });
      });

      res.status(202).json({
        caseId: String(caseDoc._id),
        storedAs: path.basename(req.file.path),
        status: "processing",
      });
    } catch (e) {
      next(e);
    }
  }
);

router.get("/:id/timeline", requireAuth, async (req, res, next) => {
  try {
    const events = await AuditEvent.find({ caseId: req.params.id }).sort({ time: 1, _id: 1 }).lean();
    res.json(events);
  } catch (e) {
    next(e);
  }
});

module.exports = router;