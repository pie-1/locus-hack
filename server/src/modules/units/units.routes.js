const express = require("express");
const Unit = require("../../models/Unit");
const { requireAuth } = require("../../middleware/auth");

const router = express.Router();

router.get("/", requireAuth, async (_req, res, next) => {
  try {
    const units = await Unit.find().lean();
    res.json(units);
  } catch (e) {
    next(e);
  }
});

module.exports = router;