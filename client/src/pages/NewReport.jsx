import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import { api } from "../lib/api";
import { useLang } from "../lib/i18n";

export default function NewReport() {
  const nav = useNavigate();
  const { t } = useLang();
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const recRef = useRef(null);
  const chunksRef = useRef([]);

  async function ensureCase() {
    const { data } = await api.post("/cases", { source: "call", complainant: {}, incident: {} });
    return data;
  }

  async function uploadBlob(blob, filename, caseId) {
    const fd = new FormData();
    fd.append("audio", blob, filename);
    fd.append("durationSec", "45");
    await api.post(`/cases/${caseId}/audio`, fd, { headers: { "Content-Type": "multipart/form-data" } });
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
          const caseDoc = await ensureCase();
          const blob = new Blob(chunksRef.current, { type: "audio/webm" });
          await uploadBlob(blob, "call.webm", caseDoc._id);
          nav(`/draft/${caseDoc._id}`);
        } catch (e) {
          setErr(e.response?.data?.error || t("new_failed"));
        } finally {
          setBusy(false);
        }
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch {
      setErr(t("new_failed"));
    }
  }

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    setBusy(true);
    try {
      const caseDoc = await ensureCase();
      await uploadBlob(file, file.name, caseDoc._id);
      nav(`/draft/${caseDoc._id}`);
    } catch (e) {
      setErr(e.response?.data?.error || t("new_failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-xl px-6 py-12 md:px-8 md:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{t("nav_my_cases")}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy">{t("new_title")}</h1>
        <p className="mt-2 text-[15px] text-ink-soft/75">{t("new_sub")}</p>

        <div className="mt-6 space-y-4 rounded-card border border-navy/8 bg-white p-6 shadow-[var(--shadow-card)]">
          {!recording ? (
            <Button variant="primary" className="w-full" onClick={startRecord} loading={busy}>
              {t("new_record")}
            </Button>
          ) : (
            <Button variant="danger" className="w-full" onClick={() => recRef.current?.stop()}>
              {t("new_stop")}
            </Button>
          )}
          <label className="block cursor-pointer rounded-lg border-2 border-dashed border-navy/15 p-4 text-center text-sm text-ink-soft/70 hover:border-gold">
            <input type="file" accept="audio/*" className="hidden" onChange={onFile} />
            {t("new_upload")}
          </label>
          {err && <p className="rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{err}</p>}
        </div>
      </main>
    </div>
  );
}