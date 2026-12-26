import { useEffect, useRef, useState } from "react";
import Button from "../ui/Button";
import { api } from "../../lib/api";
import { loadFaceModels, getDescriptorFromVideo, getDescriptorFromFile, faceDistance } from "../../lib/face";

const THRESHOLD = 0.55;

export default function FaceVerifyModal({ caseId, badgeId = "", onCancel, onDone }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [idDesc, setIdDesc] = useState(null);
  const [liveDesc, setLiveDesc] = useState(null);
  const [distance, setDistance] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadFaceModels().catch(() => setErr("Face models failed to load."));
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360 } });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        setErr("Camera unavailable. ID card upload still works.");
      }
    })();
    return () => streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  async function onIdFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr("");
    const d = await getDescriptorFromFile(file);
    if (!d) return setErr("No face detected in ID card.");
    setIdDesc(d);
    if (liveDesc) setDistance(faceDistance(d, liveDesc));
  }

  async function captureLive() {
    if (!videoRef.current) return;
    setErr("");
    const d = await getDescriptorFromVideo(videoRef.current);
    if (!d) return setErr("No face detected in camera.");
    setLiveDesc(d);
    if (idDesc) setDistance(faceDistance(idDesc, d));
  }

  async function submit() {
    if (!liveDesc) return setErr("Capture your live face first.");
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.post(`/cases/${caseId}/approve`, {
        faceDescriptor: liveDesc,
        badgeId: badgeId || undefined,
      });
      onDone(data);
    } catch (e) {
      setErr(e.response?.data?.error || "Approval failed.");
    } finally {
      setBusy(false);
    }
  }

  const matched = distance != null && distance < THRESHOLD;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/50 p-4 animate-rise">
      <div className="w-full max-w-2xl overflow-hidden rounded-card bg-white shadow-[var(--shadow-lift)]">
        <header className="flex items-center justify-between border-b border-ink/6 px-6 py-4">
          <div>
            <h3 className="text-lg font-semibold text-ink">Approve with face verification</h3>
            <p className="text-xs text-ink-soft/60">Live face is matched against your ID on file. Only the template is stored, never the photo.</p>
          </div>
          <button onClick={onCancel} className="text-xl leading-none text-ink-soft/40 hover:text-ink">×</button>
        </header>

        <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft/50">Police ID card</p>
            <label className="block cursor-pointer rounded-xl border-2 border-dashed border-ink/15 p-4 text-center hover:border-gold transition">
              <input type="file" accept="image/*" className="hidden" onChange={onIdFile} />
              <span className="text-sm text-ink-soft/65">
                {idDesc ? "ID face extracted ✓" : "Upload ID card photo"}
              </span>
            </label>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft/50">Live camera</p>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-ink/10">
              <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
            </div>
            <Button type="button" variant="outline" className="mt-2 w-full" onClick={captureLive}>
              {liveDesc ? "Live face captured ✓" : "Capture face"}
            </Button>
          </div>
        </div>

        <div className="border-t border-ink/6 px-6 py-4">
          {distance != null && (
            <div className={`rounded-lg px-3 py-2 text-sm ${matched ? "bg-gold-soft text-ink" : "bg-crimson-soft text-crimson"}`}>
              {matched
                ? `Match · confidence ${Math.round((1 - distance) * 100)}% · distance ${distance.toFixed(3)}`
                : `No match · distance ${distance.toFixed(3)}`}
            </div>
          )}
          {err && <p className="mt-3 rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{err}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
            <Button type="button" variant="gold" loading={busy} onClick={submit} disabled={!liveDesc || (idDesc && !matched)}>
              Approve & sign
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}