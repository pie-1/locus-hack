const express = require("express");
const fs = require("fs");
const path = require("path");
const Handoff = require("../../models/Handoff");
const Unit = require("../../models/Unit");
const Case = require("../../models/Case");
const { upload } = require("./upload.middleware");
const ai = require("../ai/ai.client");
const { triage } = require("../triage/triage.service");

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

router.post("/parse-pdf", upload.single("pdf"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No PDF uploaded" });
    const out = await ai.extractPdf({ pdfPath: req.file.path });
    const text = (out.text || "").slice(0, 4000);

    let tri = null;
    try {
      tri = await triage({ text, location: req.body.location ? JSON.parse(req.body.location) : null });
    } catch {
      tri = null;
    }

    try { fs.unlinkSync(req.file.path); } catch {}

    res.json({
      text,
      fields: out.fields || [],
      missingFields: out.missingFields || [],
      triage: tri,
    });
  } catch (e) {
    next(e);
  }
});

router.post("/parse-audio", upload.single("audio"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No audio uploaded" });
    const durationSec = Number(req.body.durationSec || 60);

    let transcript = null;
    try {
      transcript = await ai.transcribe({ audioPath: req.file.path, partial: false });
    } catch (e) {
      try { fs.unlinkSync(req.file.path); } catch {}
      return res.status(502).json({ error: e.message });
    }

    const text = (transcript.text || "").slice(0, 4000);

    let tri = null;
    try {
      tri = await triage({ text, location: req.body.location ? JSON.parse(req.body.location) : null });
    } catch {
      tri = null;
    }

    try { fs.unlinkSync(req.file.path); } catch {}

    res.json({
      text,
      segments: transcript.segments || [],
      triage: tri,
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;