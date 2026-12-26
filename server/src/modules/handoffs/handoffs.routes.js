const express = require("express");
const { requireAuth, requireRole } = require("../../middleware/auth");
const { ackHandoff, assignHandoff, listHandoffsForUnit } = require("./handoffs.service");
const Handoff = require("../../models/Handoff");

const router = express.Router();

// Department / officer inbox: handoffs routed to a specific unit
router.get("/for-unit/:unitId", requireAuth, async (req, res, next) => {
  try {
    const items = await listHandoffsForUnit({ unitId: req.params.unitId });
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

// My unit (for department role) — uses the authenticated user's unitId
router.get("/my-inbox", requireAuth, async (req, res, next) => {
  try {
    if (!req.user.unitId) return res.json({ items: [] });
    const items = await listHandoffsForUnit({ unitId: req.user.unitId });
    res.json({ items });
  } catch (e) {
    next(e);
  }
});

router.post(
  "/:id/ack",
  requireAuth,
  requireRole("officer", "supervisor", "admin", "department"),
  async (req, res, next) => {
    try {
      const { handoff, caseDoc } = await ackHandoff({
        handoffId: req.params.id,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.json({ handoff, caseStatus: caseDoc.status });
    } catch (e) {
      next(e);
    }
  }
);

router.post(
  "/:id/assign",
  requireAuth,
  requireRole("officer", "supervisor", "admin", "department"),
  async (req, res, next) => {
    try {
      const { handoff, caseDoc } = await assignHandoff({
        handoffId: req.params.id,
        assignedTo: req.body.assignedTo,
        actorId: req.user.id,
        actorRole: req.user.role,
      });
      res.json({ handoff, caseStatus: caseDoc.status });
    } catch (e) {
      next(e);
    }
  }
);

router.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const h = await Handoff.findById(req.params.id).lean();
    if (!h) return res.status(404).json({ error: "Not found" });
    res.json(h);
  } catch (e) {
    next(e);
  }
});

module.exports = router;