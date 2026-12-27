const env = require("../../config/env");
const fs = require("fs");
const path = require("path");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_WHISPER_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

const COMPLAINT_TYPES = [
  "cyber_fraud",
  "theft",
  "domestic_violence",
  "missing_person",
  "sexual_offence",
  "traffic",
  "burglary",
  "robbery",
  "physical_assault",
  "threat",
  "property_damage",
  "lost_property",
  "traffic_accident",
  "unclassified",
  "other",
];

function clamp01(value, fallback = null) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
}

function parseJson(content) {
  const cleaned = String(content || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return JSON.parse(cleaned); } catch {
    const first = cleaned.indexOf("{");
    const last = cleaned.lastIndexOf("}");
    if (first >= 0 && last > first) return JSON.parse(cleaned.slice(first, last + 1));
    throw new Error("AI returned invalid JSON");
  }
}

async function groqChat({ messages, temperature = 0.1, maxTokens = 700, json = false }) {
  if (!env.GROQ_API_KEY) return null;
  const body = {
    model: env.GROQ_MODEL || "openai/gpt-oss-20b",
    messages,
    temperature,
    max_tokens: maxTokens,
  };
  if (json) body.response_format = { type: "json_object" };

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.GROQ_API_KEY}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(env.AI_TIMEOUT_MS || 30000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Groq chat error ${res.status}: ${detail.slice(0, 240)}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || "";
}

async function summarizeForCitizen({ text, caseType, lang = "en" }) {
  const isNepali = lang === "np" || lang === "ne";
  const sys = isNepali
    ? "तपाईं नागरिक सहायता सहायक हुनुहुन्छ। दिएको विवरणमा आधारित तीन छोटा बुँदा दिनुहोस्। तथ्य नथप्नुहोस्, कानुनी निष्कर्ष वा धारा नबनाउनुहोस्। तत्काल जोखिम देखिए प्रहरीको आपतकालीन नम्बर १०० मा सम्पर्क गर्न भन्नुहोस्।"
    : "You are a citizen-support assistant. Give three concise next-step bullets grounded only in the supplied description. Do not invent facts, legal conclusions, or statutory sections. If immediate danger is described, advise contacting Nepal Police emergency number 100.";
  const user = isNepali
    ? `सम्भावित मुद्दा प्रकार: ${caseType || "अनिश्चित"}\nनागरिकको विवरण:\n${text}\n\nतीन छोटा बुँदामा व्यावहारिक अर्को कदम दिनुहोस्।`
    : `Suggested complaint category: ${caseType || "uncertain"}\nCitizen description:\n${text}\n\nGive three concise practical next steps.`;
  const content = await groqChat({ messages: [{ role: "system", content: sys }, { role: "user", content: user }], temperature: 0.2, maxTokens: 240 });
  return content || null;
}

async function translateText({ text, targetLanguage }) {
  if (!text || !String(text).trim()) return "";
  const target = ["ne", "np", "nepali"].includes(String(targetLanguage).toLowerCase()) ? "Nepali" : "English";
  const content = await groqChat({
    messages: [
      { role: "system", content: `Translate the supplied text faithfully into ${target}. Preserve names, numbers, dates, places, uncertainty, and meaning. Do not summarize, embellish, or add explanations. Return only the translation.` },
      { role: "user", content: String(text).slice(0, 12000) },
    ],
    temperature: 0,
    maxTokens: 1800,
  });
  if (!content) throw new Error("Translation service returned an empty result");
  return content;
}

async function classifyComplaint({ text }) {
  if (!text || !String(text).trim()) return { caseType: "other", confidence: 0, reason: "No incident description was provided.", reviewRequired: true };
  const prompt = `Classify the incident described below for an intake assistant. The description may be in Nepali, English, or mixed language. Understand the meaning, not just keywords.\n\nAllowed category values: ${COMPLAINT_TYPES.join(", ")}.\n\nRules:\n- Choose cyber_fraud only when the described incident actually involves deception, unauthorized digital access, impersonation, or a fraudulent online/digital transaction. Merely mentioning a bank, phone, internet, or money is NOT enough.\n- Choose theft only when property is described as taken without consent. Distinguish theft from a person being followed, chased, threatened, or harassed.\n- Choose missing_person only when a person is missing/unreachable and their whereabouts are unknown; do not use it for lost objects.\n- Choose domestic_violence only when the described conduct is domestic/family violence.\n- Choose sexual_offence only when the description indicates a sexual offence.\n- Choose traffic_accident for road traffic incidents or traffic-related offences.
- Choose threat for a credible threat or intimidation; physical_assault for physical attack; robbery for force/threat used to take property; burglary for unlawful entry to a building; lost_property when an item was misplaced without evidence it was stolen; property_damage for intentional damage.\n- Use unclassified when the evidence is insufficient; use other when the event is clear but outside the categories. Never force a category.\n- Treat negation and context carefully (e.g. “I am being chased” is not online fraud).\n- Confidence must reflect evidence in the text, not model certainty. If uncertain, set reviewRequired=true and lower confidence.\n- Do not infer a perpetrator, motive, or legal finding.\n\nReturn JSON only: {"caseType":"one allowed value","confidence":0.0,"summary":"one short neutral summary of the described event","reason":"one short evidence-based sentence","reviewRequired":true|false}.\n\nIncident description:\n${String(text).slice(0, 8000)}`;
  const content = await groqChat({
    messages: [
      { role: "system", content: "You are a careful multilingual incident-intake classifier. Do not make legal determinations. Output valid JSON only." },
      { role: "user", content: prompt },
    ],
    temperature: 0,
    maxTokens: 260,
    json: true,
  });
  if (!content) return null;
  const parsed = parseJson(content);
  const caseType = COMPLAINT_TYPES.includes(parsed.caseType) ? parsed.caseType : "other";
  const confidence = clamp01(parsed.confidence, 0);
  return {
    caseType,
    confidence,
    summary: String(parsed.summary || "").slice(0, 700),
    reason: String(parsed.reason || "AI classification requires officer verification.").slice(0, 500),
    reviewRequired: Boolean(parsed.reviewRequired) || confidence < 0.72 || caseType === "other",
  };
}

async function extractComplaintFields({ text }) {
  const keys = [
    "complainant.name", "complainant.address", "complainant.phone", "incident.type",
    "accused.name", "accused.address", "accused.parentName", "accused.description",
    "incident.placeText", "incident.bsDate", "incident.timeText", "narrative",
    "loss.amount", "evidence.list", "vehicle.number", "witness.name", "witness.phone",
  ];
  const content = await groqChat({
    messages: [
      { role: "system", content: "You extract facts from complaint statements. Never guess or fill gaps. Keep original-language wording where possible. Use null for information not stated. Return JSON only." },
      { role: "user", content: `Extract only explicitly stated facts from this statement. Return JSON with fields array, missingFields array, and suggestedFormType. Each fields item must contain key, value, confidence, audioStart, audioEnd. Use only these keys: ${keys.join(", ")}. audioStart/audioEnd may be null when exact timing is unavailable. confidence is 0..1 and must be low when ambiguous. missingFields items contain key and question.\n\nStatement:\n${String(text || "").slice(0, 10000)}` },
    ],
    temperature: 0,
    maxTokens: 1500,
    json: true,
  });
  if (!content) return null;
  const parsed = parseJson(content);
  const allowed = new Set(keys);
  const fields = (Array.isArray(parsed.fields) ? parsed.fields : []).filter((f) => allowed.has(f.key)).map((f) => ({
    key: f.key,
    value: f.value == null || f.value === "" ? null : String(f.value),
    confidence: clamp01(f.confidence, null),
    audioStart: f.audioStart != null && Number.isFinite(Number(f.audioStart)) ? Number(f.audioStart) : null,
    audioEnd: f.audioEnd != null && Number.isFinite(Number(f.audioEnd)) ? Number(f.audioEnd) : null,
  }));
  const present = new Set(fields.filter((f) => f.value).map((f) => f.key));
  const missingFields = keys.filter((key) => !present.has(key)).map((key) => ({ key, question: `Please provide: ${key.replaceAll(".", " ")}` }));
  return { fields, missingFields, suggestedFormType: parsed.suggestedFormType || "Schedule5" };
}

function normalizeLanguage(rawLanguage) {
  const value = String(rawLanguage || "").toLowerCase();
  if (value === "ne" || value.includes("nepali")) return "ne";
  if (value === "en" || value.includes("english")) return "en";
  return value || null;
}

function detectLanguageFromText(text = "") {
  const sample = String(text);
  const devanagari = (sample.match(/[\u0900-\u097F]/g) || []).length;
  const latin = (sample.match(/[A-Za-z]/g) || []).length;
  if (devanagari > 0 && devanagari >= latin * 0.25) return "ne";
  if (latin > 0) return "en";
  return null;
}

async function transcribeWithWhisper({ audioPath, lang = "auto" }) {
  if (!env.GROQ_API_KEY) return null;
  const buf = fs.readFileSync(audioPath);
  const form = new FormData();
  const blob = new Blob([buf], { type: "audio/webm" });
  form.append("file", blob, path.basename(audioPath));
  form.append("model", env.GROQ_WHISPER_MODEL || "whisper-large-v3-turbo");
  if (lang === "np" || lang === "ne") form.append("language", "ne");
  else if (lang === "en") form.append("language", "en");
  form.append("response_format", "verbose_json");

  const res = await fetch(GROQ_WHISPER_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.GROQ_API_KEY}` },
    body: form,
  });
  if (!res.ok) return null;
  const data = await res.json();
  const segments = (data.segments || []).map((s) => ({
    start: Number(s.start || 0),
    end: Number(s.end || 0),
    text: s.text || "",
    confidence: s.avg_logprob != null ? Math.max(0, Math.min(1, 1 + Number(s.avg_logprob) / 5)) : null,
  }));
  return {
    text: data.text || "",
    detectedLanguage: normalizeLanguage(data.language),
    isPartial: false,
    segments,
  };
}

module.exports = {
  summarizeForCitizen,
  transcribeWithWhisper,
  translateText,
  classifyComplaint,
  extractComplaintFields,
  normalizeLanguage,
  detectLanguageFromText,
};
