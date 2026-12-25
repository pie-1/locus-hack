const express = require("express");
const { register, login } = require("./auth.service");

const router = express.Router();

router.post("/register", async (req, res, next) => {
  try {
    const { user, token } = await register(req.body);
    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, unitId: user.unitId },
    });
  } catch (e) {
    next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { user, token } = await login(req.body);
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, unitId: user.unitId },
    });
  } catch (e) {
    next(e);
  }
});

module.exports = router;