const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function required(name) {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing env: ${name}. Create server/.env (see .env.example).`);
  }
  return v;
}

module.exports = {
  PORT: Number(process.env.PORT || 4000),
  MONGO_URI: required("MONGO_URI"),
  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  AI_BASE_URL: process.env.AI_BASE_URL || "http://127.0.0.1:8000",
  AI_TIMEOUT_MS: Number(process.env.AI_TIMEOUT_MS || 30000),
  UPLOAD_DIR: process.env.UPLOAD_DIR || "./uploads",
  HANDOFF_DUE_SECONDS: Number(process.env.HANDOFF_DUE_SECONDS || 120),
  ESCALATION_GRACE_SECONDS: Number(process.env.ESCALATION_GRACE_SECONDS || 120),
  CLASSIFIER_CONFIDENCE_FLOOR: Number(process.env.CLASSIFIER_CONFIDENCE_FLOOR || 0.6),
  FIELD_CONFIDENCE_FLOOR: Number(process.env.FIELD_CONFIDENCE_FLOOR || 0.7),
};