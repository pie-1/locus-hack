import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/ui/Button";
import { api, currentUser } from "../lib/api";
import { useLang } from "../lib/i18n";

export default function Report() {
  const nav = useNavigate();
  const { t, lang } = useLang();
  const np = lang === "np";
  const user = currentUser();

  // Police should never land here
  if (user && user.role !== "citizen") {
    nav("/my-cases", { replace: true });
  }

  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const recRef = useRef(null);
  const chunksRef = useRef([]);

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
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const fd = new FormData();
        fd.append("audio", blob, "citizen.webm");
        fd.append("durationSec", "45");
        fd.append("lang", lang);
        setBusy(true);
        try {
          const { data } = await api.post("/public/parse-audio", fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          const triage = data.triage;
          nav("/report/where", { state: { result: triage, text: data.text || "", source: "audio" } });
        } catch (e) {
          setErr(np ? "अडियो पढ्न सकिएन।" : "Could not read the audio.");
        } finally {
          setBusy(false);
        }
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
    setErr("");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("audio", file);
      fd.append("durationSec", "45");
      fd.append("lang", lang);
      const { data } = await api.post("/public/parse-audio", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      nav("/report/where", { state: { result: data.triage, text: data.text || "", source: "audio" } });
    } catch (e) {
      setErr(np ? "अडियो पढ्न सकिएन।" : "Could not read the audio file.");
    } finally {
      setBusy(false);
    }
  }

  async function onPdfFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("pdf", file);
      const { data } = await api.post("/public/parse-pdf", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      nav("/report/where", { state: { result: data.triage, text: data.text || "", source: "pdf" } });
    } catch (e) {
      setErr(np ? "PDF पढ्न सकिएन।" : "Could not read the PDF.");
    } finally {
      setBusy(false);
    }
  }

  async function next(e) {
    e.preventDefault();
    const q = text.trim();
    if (!q) {
      setErr(np ? "केही लेख्नुहोस् वा बोल्नुहोस्।" : "Please type or speak what happened.");
      return;
    }
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.post("/triage", { text: q, location: null });
      nav("/report/where", { state: { result: data, text: q, source: "text" } });
    } catch {
      setErr(np ? "अहिले सम्भव भएन। फेरि प्रयास गर्नुहोस्।" : "Could not process right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-2xl px-6 py-12 md:px-8 md:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{t("nav_report")}</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-navy">{t("report_title")}</h1>
        <p className="mt-2 text-[15px] text-ink-soft/75">{t("report_sub")}</p>

        <form onSubmit={next} className="mt-6 space-y-4">
          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("report_placeholder")}
            className="np w-full rounded-xl border border-navy/15 bg-white px-4 py-3 text-[16px] focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20"
          />

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" loading={busy}>{t("report_next")} →</Button>

            {!recording ? (
              <Button type="button" variant="outline" onClick={startRecord}>{t("report_speak")}</Button>
            ) : (
              <Button type="button" variant="danger" onClick={() => recRef.current?.stop()}>{t("report_stop")}</Button>
            )}

            <label className="cursor-pointer rounded-full border border-navy/15 px-4 py-2 text-xs font-semibold text-navy hover:bg-sky-soft">
              {np ? "अडियो अपलोड" : "Upload audio"}
              <input type="file" accept="audio/*" className="hidden" onChange={onAudioFile} />
            </label>

            <label className="cursor-pointer rounded-full border border-navy/15 px-4 py-2 text-xs font-semibold text-navy hover:bg-sky-soft">
              {np ? "PDF अपलोड" : "Upload PDF"}
              <input type="file" accept="application/pdf" className="hidden" onChange={onPdfFile} />
            </label>
          </div>

          {err && <p className="rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{err}</p>}
        </form>
      </main>
      <Footer />
    </div>
  );
}