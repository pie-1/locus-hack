const express = require("express");
const User = require("../../models/User");
const { requireAuth } = require("../../middleware/auth");
const { register, login, enrollFace, publicUser } = require("./auth.service");

const router = express.Router();

router.post("/register", async (req, res, next) => {
  try {
    const { user, token } = await register(req.body);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { user, token } = await login(req.body);
    res.json({ token, user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select("-passwordHash").lean();
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(publicUser(user));
  } catch (e) {
    next(e);
  }
});

router.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const patch = {};
    if (req.body.name !== undefined) patch.name = req.body.name;
    if (req.body.phone !== undefined) patch.phone = req.body.phone;
    if (req.body.location !== undefined) patch.location = req.body.location;
    if (req.body.district !== undefined) patch.district = req.body.district;

    const user = await User.findByIdAndUpdate(req.user.id, { $set: patch }, { new: true })
      .select("-passwordHash")
      .lean();
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(publicUser(user));
  } catch (e) {
    next(e);
  }
});

router.post("/enroll-face", requireAuth, async (req, res, next) => {
  try {
    await enrollFace({ userId: req.user.id, faceDescriptor: req.body.faceDescriptor });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;