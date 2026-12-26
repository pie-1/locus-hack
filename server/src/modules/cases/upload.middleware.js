const multer = require("multer");
const path = require("path");
const fs = require("fs");
const env = require("../../config/env");

const uploadDir = path.resolve(env.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || ".bin").toLowerCase();
    const id = req.params.id || req.params.caseId || "tmp";
    cb(null, `${id}-${Date.now()}${ext}`);
  },
});

const allowed = new Set([
  "audio/webm",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/ogg",
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

function fileFilter(_req, file, cb) {
  if (allowed.has(file.mimetype)) return cb(null, true);
  if (file.mimetype.startsWith("audio/")) return cb(null, true);
  cb(Object.assign(new Error(`Unsupported file type: ${file.mimetype}`), { status: 400 }));
}

module.exports = {
  upload: multer({
    storage,
    fileFilter,
    limits: { fileSize: 60 * 1024 * 1024 },
  }),
};