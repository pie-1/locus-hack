const multer = require("multer");
const path = require("path");
const fs = require("fs");
const env = require("../../config/env");

const uploadDir = path.resolve(env.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || ".webm");
    cb(null, `${req.params.id || "tmp"}-${Date.now()}${ext}`);
  },
});

module.exports = { upload: multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } }) };