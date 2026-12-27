const express = require("express");
const fs = require("fs");
const { requireAuth } = require("../../middleware/auth");
const { upload } = require("../cases/upload.middleware");
const { summarizeForCitizen, transcribeWithWhisper, translateText } = require("./ai.extras");
const ai = require("./ai.client");

const router = express.Router();

router.post("/summarize", async (req, res, next) => {
  try {
    const { text, caseType, lang } = req.body || {};
    if (!text) return res.status(400).json({ error: "text is required" });
    let summary = await summarizeForCitizen({ text, caseType: caseType || "other", lang: lang || "en" });
    if (!summary) {
      const fallback = await ai.summarize({ text, caseType: caseType || "other", lang: lang || "en" });
      summary = fallback?.summary || null;
    }
    res.json({ summary: summary || null });
  } catch (e) {
    next(e);
  }
});

router.post("/translate", async (req, res, next) => {
  try {
    const { text, targetLanguage } = req.body || {};
    if (!text || !targetLanguage) return res.status(400).json({ error: "text and targetLanguage are required" });
    let translatedText;
    try { translatedText = await translateText({ text, targetLanguage }); }
    catch {
      const fallback = await ai.translate({ text, targetLanguage });
      translatedText = fallback?.translatedText;
    }
    if (!translatedText) return res.status(502).json({ error: "Translation service unavailable" });
    res.json({ translatedText, targetLanguage });
  } catch (e) {
    next(e);
  }
});

router.post("/transcribe-whisper", requireAuth, upload.single("audio"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "audio file required" });
    const out = await transcribeWithWhisper({ audioPath: req.file.path, lang: req.body.lang || "np" });
    if (!out) return res.status(502).json({ error: "whisper unavailable" });
    res.json(out);
  } catch (e) {
    next(e);
  } finally {
    try { req.file && fs.unlinkSync(req.file.path); } catch {}
  }
});

module.exports = router;