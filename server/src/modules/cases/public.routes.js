const express = require("express");
const Case = require("../../models/Case");

const router = express.Router();

router.get("/track/:token", async (req, res, next) => {
  try {
    const c = await Case.findOne({ trackingToken: req.params.token })
      .select("caseNo status createdAt approvedAt incident.type updatedAt")
      .lean();
    if (!c) return res.status(404).json({ error: "Not found" });
    res.json({
      caseNo: c.caseNo,
      status: c.status,
      filedAt: c.createdAt,
      updatedAt: c.updatedAt,
      incidentType: c.incident && c.incident.type,
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;