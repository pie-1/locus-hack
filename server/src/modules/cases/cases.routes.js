const express = require("express");
const path = require("path");
const Case = require("../../models/Case");
const AuditEvent = require("../../models/AuditEvent");
const { requireAuth, requireRole } = require("../../middleware/auth");
const { createCase, getCaseById, editField, approveCase, sendCase,startReview } = require("./cases.service");
const { runFinalAI, sanitizeFields } = require("./aiFlow.service");
const { transcribe, extract } = require("../ai/ai.client");
const { emitToCase } = require("../../sockets");
const { upload } = require("./upload.middleware");

const router = express.Router();

// Public: anonymous citizen online submission
router.post("/public", async (req, res, next) => {
  try {
    const { complainant, incident } = req.body;
    const caseDoc = await createCase({ source: "online", actorRole: "citizen", complainant, incident });
    res.status(201).json({
      caseNo: caseDoc.caseNo,
      status: caseDoc.status,
      trackingToken: caseDoc.trackingToken,
    });
  } catch (e) {
    next(e);
  }
});

// Authenticated: call-taker creates call case
router.post("/", requireAuth, requireRole("calltaker", "officer", "supervisor"), async (req, res, next) => {
  try {
    const caseDoc = await createCase({
      source: req.body.source || "call",
      createdBy: req.user.id,
      actorRole: req.user.role,
      complainant: req.body.complainant || {},
      incident: req.body.incident || {},
    });
    res.status(201).json(caseDoc);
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

router.patch("/:id/fields/:key", requireAuth, requireRole("officer", "supervisor"), async (req, res, next) => {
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
});

router.post("/:id/review", requireAuth, requireRole("officer"), async (req, res, next) => {
  try {
    const caseDoc = await startReview({
      caseId: req.params.id,
      actorId: req.user.id,
      actorRole: req.user.role,
    });
    res.json({ caseId: caseDoc._id, status: caseDoc.status });
  } catch (e) { next(e); }
});

router.post("/:id/approve", requireAuth, requireRole("officer"), async (req, res, next) => {
  try {
    const caseDoc = await approveCase({
      caseId: req.params.id,
      actorId: req.user.id,
      actorRole: req.user.role,
    });
    res.json({ caseId: caseDoc._id, status: caseDoc.status, approvedAt: caseDoc.approvedAt });
  } catch (e) {
    next(e);
  }
});

router.post("/:id/send", requireAuth, requireRole("officer"), async (req, res, next) => {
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
});

// Audio upload (multipart) — browser-recorded or uploaded file
router.post(
  "/:id/audio",
  requireAuth,
  requireRole("calltaker", "officer", "supervisor"),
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
      }).catch((e) => console.error("[aiFlow] error:", e.message));

      res.status(202).json({
        caseId: String(caseDoc._id),
        storedAs: path.basename(req.file.path),
        status: "processing",
        socketEvent: "form:final",
      });
    } catch (e) {
      next(e);
    }
  }
);

// Option A seam: partial chunk upload for live streaming (graceful if AI partial unsupported)
router.post(
  "/:id/audio-chunk",
  requireAuth,
  requireRole("calltaker", "officer"),
  upload.single("chunk"),
  async (req, res, next) => {
    try {
      if (!req.file) return res.status(400).json({ error: "No chunk" });
      const partial = req.body.partial === "true";
      if (!partial) return res.json({ ok: true, stored: true, partial: false });

      try {
        const transcript = await transcribe({ audioPath: req.file.path, partial: true });
        emitToCase(String(req.params.id), "transcript:partial", {
          caseId: String(req.params.id),
          segments: transcript.segments,
        });

        const ex = await extract({ segments: transcript.segments });
        const safe = sanitizeFields(ex.fields, Number(req.body.durationSec || 600))
          .filter((f) => f.confidence !== null && f.confidence >= 0.85);
        if (safe.length) {
          emitToCase(String(req.params.id), "form:partial", {
            caseId: String(req.params.id),
            fields: safe,
          });
        }
        return res.status(202).json({ ok: true, partial: true, segments: transcript.segments.length });
      } catch (aiErr) {
        console.warn("[audio-chunk] partial AI failed, degrading:", aiErr.message);
        return res.status(202).json({ ok: true, partial: false });
      }
    } catch (e) {
      next(e);
    }
  }
);

// Case timeline from audit events
router.get("/:id/timeline", requireAuth, async (req, res, next) => {
  try {
    const events = await AuditEvent.find({ caseId: req.params.id }).sort({ time: 1, _id: 1 }).lean();
    res.json(events);
  } catch (e) {
    next(e);
  }
});

module.exports = router;