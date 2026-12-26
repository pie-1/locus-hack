const env = require("../../config/env");

const FORBIDDEN_KEYS = ["status", "caseStatus", "assignedUnit", "approved", "confirmedUnit"];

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
    const res = await fetch(`${env.AI_BASE_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      const err = new Error(`AI ${path} -> ${res.status}`);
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
async function triage({ text, location }) {
  return callAI("/triage", { text, location });
}

module.exports = { transcribe, extract, classify, triage };