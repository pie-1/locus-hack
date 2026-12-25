const multer = require("multer");
const path = require("path");
const fs = require("fs");
const env = require("../../config/env");

const uploadDir = path.resolve(env.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${req.params.id}-${Date.now()}${path.extname(file.originalname || ".webm")}`),
});

const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

module.exports = { upload };