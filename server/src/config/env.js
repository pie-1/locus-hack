const path = require("path");
const dotenv = require("dotenv");

// Try to load .env from different locations
const potentialPaths = [
  path.resolve(process.cwd(), ".env"),
  path.resolve(__dirname, "../../../.env"),
  path.resolve(__dirname, "../../.env")
];

for (const p of potentialPaths) {
  dotenv.config({ path: p });
}

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env: ${name}`);
  return v;
}

module.exports = {
  PORT: Number(process.env.PORT || 4000),
  MONGO_URI: required("MONGO_URI"),
  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "12h",
  AI_BASE_URL: process.env.AI_BASE_URL || "http://127.0.0.1:8000",
  AI_TIMEOUT_MS: Number(process.env.AI_TIMEOUT_MS || 30000),
  UPLOAD_DIR: process.env.UPLOAD_DIR || "./uploads",
  HANDOFF_DUE_SECONDS: Number(process.env.HANDOFF_DUE_SECONDS || 60),
  ESCALATION_GRACE_SECONDS: Number(process.env.ESCALATION_GRACE_SECONDS || 60),
  FIELD_CONFIDENCE_FLOOR: Number(process.env.FIELD_CONFIDENCE_FLOOR || 0.7),
  FACE_MATCH_THRESHOLD: Number(process.env.FACE_MATCH_THRESHOLD || 0.55),
  GROQ_API_KEY: process.env.GROQ_API_KEY || "",
  GROQ_MODEL: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
  GROQ_WHISPER_MODEL: process.env.GROQ_WHISPER_MODEL || "whisper-large-v3-turbo",
  AI_PROVIDER: process.env.AI_PROVIDER || "self",
  AI_BASE_URL_SELF: process.env.AI_BASE_URL_SELF || "http://127.0.0.1:8001",
  AI_BASE_URL_MATE: process.env.AI_BASE_URL_MATE || "http://127.0.0.1:8000",
};
