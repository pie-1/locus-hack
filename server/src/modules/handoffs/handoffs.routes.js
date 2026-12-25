const express = require("express");
const { requireAuth, requireRole } = require("../../middleware/auth");
const { ackHandoff, assignHandoff } = require("./handoffs.service");

const router = express.Router();

router.post("/:id/ack", requireAuth, requireRole("officer", "supervisor"), async (req, res, next) => {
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
});

router.post("/:id/assign", requireAuth, requireRole("officer", "supervisor"), async (req, res, next) => {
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
});

module.exports = router;