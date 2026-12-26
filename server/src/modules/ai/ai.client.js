const env = require("../../config/env");

const FORBIDDEN_KEYS = [
  "status",
  "caseStatus",
  "assignedUnit",
  "approved",
  "confirmedUnit",
];

function baseUrl() {
  if (env.AI_PROVIDER === "mate") return env.AI_BASE_URL_MATE;
  if (env.AI_PROVIDER === "self") return env.AI_BASE_URL_SELF;
  return env.AI_BASE_URL || "http://127.0.0.1:8000";
}

function assertNoForbiddenKeys(obj, ctx) {
  if (!obj || typeof obj !== "object") return;
  for (const k of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.includes(k)) {
      const err = new Error(`AI response has forbidden key "${k}" (${ctx})`);
      err.status = 502;
      throw err;
    }
    if (typeof obj[k] === "object") assertNoForbiddenKeys(obj[k], ctx);
  }
}

async function callAI(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS);
  try {
    const res = await fetch(`${baseUrl()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const err = new Error(`AI ${path} -> ${res.status}: ${text.slice(0, 200)}`);
      err.status = 502;
      throw err;
    }
    const data = await res.json();
    assertNoForbiddenKeys(data, path);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

async function transcribe({ audioPath, partial = false }) {
  return callAI("/transcribe", { audioPath, partial });
}

async function extract({ segments }) {
  return callAI("/extract", { segments });
}

async function classify({ segments }) {
  return callAI("/classify", { segments });
}

async function triage({ text, location = null }) {
  return callAI("/triage", { text, location });
}

async function extractPdf({ pdfPath }) {
  return callAI("/extract-pdf", { pdfPath });
}

async function improve({ text }) {
  try {
    return await callAI("/improve", { text });
  } catch {
    return { original: text, improved: text, changed: false };
  }
}

module.exports = {
  transcribe,
  extract,
  classify,
  triage,
  extractPdf,
  improve,
  assertNoForbiddenKeys,
};