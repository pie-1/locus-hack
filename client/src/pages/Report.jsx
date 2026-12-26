import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import { api } from "../lib/api";
import { useLang } from "../lib/i18n";

export default function Report() {
  const nav = useNavigate();
  const { t, lang } = useLang();
  const np = lang === "np";
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const recRef = useRef(null);
  const chunksRef = useRef([]);

  async function startRecord() {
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
        fd.append("lang", lang);
        try {
          const { data } = await api.post("/ai/transcribe-whisper", fd, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          if (data?.text) setText(data.text);
        } catch {
          setErr(np ? "आवाज पढ्न सकिएन — टाइप गर्नुहोस्।" : "Could not read the audio — please type.");
        }
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch {
      setErr(np ? "माइक अनुमति चाहिन्छ।" : "Microphone permission is required.");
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
      nav("/report/where", { state: { result: data, text: q } });
    } catch (e) {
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
          <div className="flex flex-wrap gap-3">
            {!recording ? (
              <Button type="button" variant="outline" onClick={startRecord}>{t("report_speak")}</Button>
            ) : (
              <Button type="button" variant="danger" onClick={() => recRef.current?.stop()}>{t("report_stop")}</Button>
            )}
            <Button type="submit" variant="primary" loading={busy}>{t("report_next")} →</Button>
          </div>
          {err && <p className="rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{err}</p>}
        </form>
      </main>
    </div>
  );
}