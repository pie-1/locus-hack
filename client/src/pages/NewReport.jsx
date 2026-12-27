import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import { api } from "../lib/api";
import { useLang } from "../lib/i18n";

export default function NewReport() {
  const nav = useNavigate();
  const { t, lang: appLang } = useLang();
  const np = appLang === "np";
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [lang, setLang] = useState("np");
  const recRef = useRef(null);
  const chunksRef = useRef([]);

  async function ensureCase(source = "call") {
    const { data } = await api.post("/cases", { source, complainant: {}, incident: {} });
    return data;
  }

  async function uploadAudio(blobOrFile, filename, caseId) {
    const fd = new FormData();
    fd.append("audio", blobOrFile, filename);
    fd.append("durationSec", "45");
    fd.append("lang", lang);
    await api.post(`/cases/${caseId}/audio`, fd, { headers: { "Content-Type": "multipart/form-data" } });
  }

  async function uploadPdf(file, caseId) {
    const fd = new FormData();
    fd.append("pdf", file);
    await api.post(`/cases/${caseId}/pdf`, fd, { headers: { "Content-Type": "multipart/form-data" } });
  }

  async function startRecord() {
    setErr("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        setRecording(false);
        setBusy(true);
        try {
          const c = await ensureCase("call");
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          await uploadAudio(blob, "call.webm", c._id);
          nav(`/draft/${c._id}`);
        } catch (e) {
          setErr(e.response?.data?.error || t("new_failed"));
        } finally { setBusy(false); }
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch {
      setErr(np ? "माइक अनुमति चाहिन्छ।" : "Microphone permission is required.");
    }
  }

  async function onAudioFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(""); setBusy(true);
    try {
      const c = await ensureCase("call");
      await uploadAudio(file, file.name, c._id);
      nav(`/draft/${c._id}`);
    } catch (e) {
      setErr(e.response?.data?.error || t("new_failed"));
    } finally { setBusy(false); }
  }

  async function onPdfFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(""); setBusy(true);
    try {
      const c = await ensureCase("walkin");
      await uploadPdf(file, c._id);
      nav(`/draft/${c._id}`);
    } catch (e) {
      setErr(e.response?.data?.error || t("new_failed"));
    } finally { setBusy(false); }
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-xl px-6 py-12 md:px-8 md:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{t("nav_my_cases")}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy">{t("new_title")}</h1>
        <p className="mt-2 text-[15px] text-ink-soft/75">{t("new_sub")}</p>

        <div className="mt-6 grid gap-3 rounded-card border border-navy/8 bg-white p-6 shadow-[var(--shadow-card)]">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2 text-sm"
          >
            <option value="np">Nepali</option>
            <option value="en">English</option>
          </select>
          {!recording ? (
            <Button variant="primary" className="w-full" onClick={startRecord} loading={busy}>
              🎙 {t("new_record")}
            </Button>
          ) : (
            <Button variant="danger" className="w-full" onClick={() => recRef.current?.stop()}>
              {t("new_stop")}
            </Button>
          )}

          <label className="block cursor-pointer rounded-lg border-2 border-dashed border-navy/15 p-4 text-center text-sm text-ink-soft/70 hover:border-gold">
            <input type="file" accept="audio/*" className="hidden" onChange={onAudioFile} />
            📎 {t("new_upload")}
          </label>

          <label className="block cursor-pointer rounded-lg border-2 border-dashed border-navy/15 p-4 text-center text-sm text-ink-soft/70 hover:border-gold">
            <input type="file" accept="application/pdf" className="hidden" onChange={onPdfFile} />
            📄 {np ? "PDF अपलोड" : "Upload PDF"}
          </label>

          {err && <p className="rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{err}</p>}
        </div>
      </main>
    </div>
  );
}