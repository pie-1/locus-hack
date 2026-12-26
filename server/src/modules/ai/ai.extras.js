const env = require("../../config/env");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_WHISPER_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

async function summarizeForCitizen({ text, caseType, lang = "en" }) {
  if (!env.GROQ_API_KEY) return null;
  const sys =
    lang === "np"
      ? "तपाईं एक सहयोगी हुनुहुन्छ। ३ बुँदामा मात्र लेख्नुहोस्। कानूनी धारा नलेख्नुहोस्।"
      : "You are a helpful assistant. Reply in 3 short bullet points only. Do not cite legal sections.";
  const user =
    lang === "np"
      ? `केस प्रकार: ${caseType}\nविवरण: ${text}\n\nनागरिकलाई के गर्नुपर्छ भनी ३ बुँदामा भन्नुहोस्।`
      : `Case type: ${caseType}\nDescription: ${text}\n\nGive 3 short bullets telling the citizen what to do next.`;

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.GROQ_MODEL || "openai/gpt-oss-20b",
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user },
      ],
      temperature: 0.2,
      max_tokens: 220,
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || "";
  return content.trim();
}

async function transcribeWithWhisper({ audioPath, lang = "ne" }) {
  if (!env.GROQ_API_KEY) return null;
  const fs = require("fs");
  const path = require("path");
  const buf = fs.readFileSync(audioPath);
  const form = new FormData();
  const blob = new Blob([buf], { type: "audio/webm" });
  form.append("file", blob, path.basename(audioPath));
  form.append("model", env.GROQ_WHISPER_MODEL || "whisper-large-v3-turbo");
  form.append("language", lang === "np" ? "ne" : "en");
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
    confidence: s.avg_logprob != null ? Math.max(0, Math.min(1, 1 + s.avg_logprob / 5)) : null,
  }));
  return {
    text: data.text || "",
    isPartial: false,
    segments,
  };
}

module.exports = { summarizeForCitizen, transcribeWithWhisper };