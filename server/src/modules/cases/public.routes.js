const express = require("express");
const Case = require("../../models/Case");
const Unit = require("../../models/Unit");

const router = express.Router();

router.get("/track/:token", async (req, res, next) => {
  try {
    const c = await Case.findOne({ trackingToken: req.params.token })
      .select("caseNo receiptNo status createdAt approvedAt incident.type updatedAt")
      .lean();
    if (!c) return res.status(404).json({ error: "Not found" });
    res.json({
      caseNo: c.caseNo,
      receiptNo: c.receiptNo,
      status: c.status,
      filedAt: c.createdAt,
      updatedAt: c.updatedAt,
      incidentType: c.incident?.type || null,
    });
  } catch (e) {
    next(e);
  }
});

router.get("/units", async (_req, res, next) => {
  try {
    res.json(await Unit.find().lean());
  } catch (e) {
    next(e);
  }
});

module.exports = router;