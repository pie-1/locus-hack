const express = require("express");
const Unit = require("../../models/Unit");
const { requireAuth } = require("../../middleware/auth");

const router = express.Router();

router.get("/", requireAuth, async (_req, res, next) => {
  try {
    res.json(await Unit.find().lean());
  } catch (e) { next(e); }
});

module.exports = router;