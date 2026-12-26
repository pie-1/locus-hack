const express = require("express");
const { triage } = require("./triage.service");

const router = express.Router();

router.post("/", async (req, res, next) => {
  try {
    const result = await triage({ text: req.body.text || "", location: req.body.location || null });
    res.json(result);
  } catch (e) { next(e); }
});

module.exports = router;