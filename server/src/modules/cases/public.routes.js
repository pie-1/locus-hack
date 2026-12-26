const express = require("express");
const Case = require("../../models/Case");
const Unit = require("../../models/Unit");
const Handoff = require("../../models/Handoff");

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
router.get("/response-times", async (_req, res, next) => {
  try {
    const units = await Unit.find().lean();
    const unitMap = new Map(units.map((u) => [String(u._id), u]));
    const handoffs = await Handoff.find({ ackAt: { $ne: null } }).lean();
    const byDistrict = new Map();
    for (const h of handoffs) {
      const u = unitMap.get(String(h.toUnit));
      if (!u) continue;
      const d = u.district || "Unknown";
      const ms = new Date(h.ackAt).getTime() - new Date(h.sentAt).getTime();
      const row = byDistrict.get(d) || { district: d, totalMs: 0, cases: 0 };
      row.totalMs += ms;
      row.cases += 1;
      byDistrict.set(d, row);
    }
    const out = Array.from(byDistrict.values()).map((r) => ({
      district: r.district,
      avgSeconds: Math.round(r.totalMs / r.cases / 1000),
      cases: r.cases,
    }));
    res.json(out);
  } catch (e) {
    next(e);
  }
});

module.exports = router;