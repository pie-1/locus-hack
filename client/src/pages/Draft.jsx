import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import StatusPill from "../components/ui/StatusPill";
import { api, currentUser } from "../lib/api";
import { joinCase, connectSocket } from "../lib/socket";
import { useLang } from "../lib/i18n";
import { loadFaceModels, getDescriptorFromVideo, getDescriptorFromFile, faceDistance } from "../lib/face";

const ID_TEXT_HINT = /(?:serial|badge|ID\s*No\.?|नं\.?)\s*[:\-]?\s*([A-Z0-9\-/]+)/i;

export default function Draft() {
  const { caseId } = useParams();
  const nav = useNavigate();
  const { t, lang } = useLang();
  const np = lang === "np";
  const user = currentUser();

  const [caseDoc, setCaseDoc] = useState(null);
  const [editing, setEditing] = useState(null);
  const [draftVal, setDraftVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [activeRange, setActiveRange] = useState(null);
  const audioRef = useRef(null);

  const [units, setUnits] = useState([]);
  const [unitId, setUnitId] = useState("");

  const [showIdentity, setShowIdentity] = useState(false);
  const [idDesc, setIdDesc] = useState(null);
  const [liveDesc, setLiveDesc] = useState(null);
  const [idText, setIdText] = useState("");
  const [serial, setSerial] = useState(user?.badgeId || "");
  const [dist, setDist] = useState(null);
  const [idErr, setIdErr] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    api.get(`/cases/${caseId}`).then(({ data }) => setCaseDoc(data)).catch(() => nav("/my-cases"));
    api.get("/units").then(({ data }) => setUnits(data)).catch(() => {});
    joinCase(caseId);
    const s = connectSocket();
    const onFinal = (p) => p.caseId === caseId && setCaseDoc((c) => (c ? { ...c, fields: p.fields } : c));
    s.on("form:final", onFinal);
    return () => s.off("form:final", onFinal);
  }, [caseId, nav]);

  useEffect(() => {
    if (!showIdentity) return;
    loadFaceModels().catch(() => setIdErr("Face models failed to load."));
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 480, height: 360 } });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch {
        setIdErr(np ? "क्यामेरा उपलब्ध छैन।" : "Camera unavailable.");
      }
    })();
    return () => streamRef.current?.getTracks().forEach((x) => x.stop());
  }, [showIdentity]);

  function seek(f) {
    if (!f || f.audioStart == null) return;
    setActiveRange({ start: f.audioStart, end: f.audioEnd });
    if (audioRef.current) {
      audioRef.current.currentTime = f.audioStart;
      audioRef.current.play().catch(() => {});
    }
  }

  function onTimeUpdate() {
    if (!audioRef.current || !activeRange) return;
    if (audioRef.current.currentTime > activeRange.end + 0.25) audioRef.current.pause();
  }

  async function saveEdit() {
    setBusy(true);
    try {
      const { data } = await api.patch(`/cases/${caseId}/fields/${encodeURIComponent(editing)}`, {
        newValue: draftVal, reason: "officer correction",
      });
      setCaseDoc(data);
      setEditing(null);
    } finally { setBusy(false); }
  }

  async function startReview() {
    const { data } = await api.post(`/cases/${caseId}/review`);
    setCaseDoc((c) => ({ ...c, status: data.status }));
  }

  async function onIdCard(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setIdErr("");
    const d = await getDescriptorFromFile(file);
    if (!d) return setIdErr(t("draft_id_failed"));
    setIdDesc(d);

    if (file.type.startsWith("text/")) {
      const txt = await file.text();
      const m = txt.match(ID_TEXT_HINT);
      if (m) setSerial(m[1]);
    } else if (file.type.startsWith("image/")) {
      const text = await api.post("/ai/summarize", {
        text: np ? "यो प्रहरी परिचयपत्रबाट नाम र सिरियल निकाल्नुहोस्।" : "Extract name and serial number from this police ID card.",
        caseType: "id_card", lang,
      }).then((r) => r.data?.summary || "").catch(() => "");
      const m = text.match(ID_TEXT_HINT);
      if (m) setSerial(m[1]);
    }
  }

  async function captureLive() {
    if (!videoRef.current) return;
    setIdErr("");
    const d = await getDescriptorFromVideo(videoRef.current);
    if (!d) return setIdErr(np ? "फेस देखिएन।" : "No face detected.");
    setLiveDesc(d);
    if (idDesc) setDist(faceDistance(idDesc, d));
  }

  async function approve() {
    if (!liveDesc) return setIdErr(t("draft_id_failed"));
    setBusy(true);
    try {
      const { data } = await api.post(`/cases/${caseId}/approve`, {
        faceDescriptor: liveDesc,
        badgeId: serial || undefined,
      });
      setCaseDoc((c) => ({ ...c, status: data.status, approvalProof: data.approvalProof }));
      setShowIdentity(false);
      setToast(t("draft_match"));
    } catch (e) {
      setIdErr(e.response?.data?.error || t("draft_no_match"));
    } finally { setBusy(false); }
  }

  async function registerLocal() {
    setBusy(true);
    try {
      const { data } = await api.post(`/cases/${caseId}/register`);
      setCaseDoc((c) => ({ ...c, status: data.status, receiptNo: data.receiptNo }));
      setToast(`${t("draft_registered")} ${data.receiptNo}`);
    } catch (e) {
      setToast(e.response?.data?.error || t("new_failed"));
    } finally { setBusy(false); }
  }

  async function sendToUnit() {
    if (!unitId) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/cases/${caseId}/send`, { toUnit: unitId, matchReason: "officer confirmed" });
      setCaseDoc((c) => ({ ...c, status: data.status }));
      setToast(t("draft_sent"));
    } catch (e) {
      setToast(e.response?.data?.error || t("new_failed"));
    } finally { setBusy(false); }
  }

  if (!caseDoc) return <div className="grid min-h-screen place-items-center bg-paper text-ink-soft/60">…</div>;

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <div className="mx-auto max-w-[1240px] px-6 py-8 md:px-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-leaf">{t("draft_title")}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-navy">{caseDoc.caseNo}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <StatusPill status={caseDoc.status} />
              {caseDoc.priority && (
                <span className="rounded-full bg-sky-soft px-2.5 py-0.5 text-xs font-semibold text-navy">
                  {caseDoc.priority === "A" ? t("triage_a") : caseDoc.priority === "B" ? t("triage_b") : caseDoc.priority === "S" ? t("triage_s") : t("triage_c")}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {caseDoc.status === "Draft" && (
              <Button variant="outline" onClick={startReview}>{np ? "समीक्षा सुरु" : "Start review"}</Button>
            )}
            {caseDoc.status === "InReview" && (
              <Button variant="gold" onClick={() => setShowIdentity(true)}>{t("draft_approve")}</Button>
            )}
            {caseDoc.status === "Approved" && (
              <>
                <Button variant="outline" loading={busy} onClick={registerLocal}>{t("draft_register_local")}</Button>
                <Button variant="primary" loading={busy} onClick={sendToUnit} disabled={!unitId}>{t("draft_send")}</Button>
              </>
            )}
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <Card title={t("draft_title")} caption={t("draft_sub")}>
              <ul className="divide-y divide-navy/5">
                {(caseDoc.fields || []).map((f) => {
                  const isEditing = editing === f.key;
                  return (
                    <li key={f.key} className="py-3">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          onClick={() => seek(f)}
                          className={`-mx-3 flex-1 rounded-lg px-3 py-1.5 text-left transition ${
                            f.needsConfirmation ? "bg-amber-soft/70 hover:bg-amber-soft" : "hover:bg-paper-2"
                          }`}
                        >
                          <div className="text-[11px] uppercase tracking-wider text-ink-soft/45">{f.key}</div>
                          {isEditing ? (
                            <input
                              autoFocus value={draftVal} onChange={(e) => setDraftVal(e.target.value)}
                              className="np mt-1.5 w-full rounded-md border border-navy/15 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold/35"
                            />
                          ) : (
                            <div className="np mt-0.5 break-words text-[16px] font-medium text-navy">{String(f.value ?? "—")}</div>
                          )}
                        </button>
                        <div className="flex shrink-0 gap-2 pt-1">
                          {isEditing ? (
                            <>
                              <Button size="sm" loading={busy} onClick={saveEdit}>{t("draft_save")}</Button>
                              <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>{t("draft_cancel")}</Button>
                            </>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => { setEditing(f.key); setDraftVal(f.value ?? ""); }}>
                              {t("draft_edit")}
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[11px] text-ink-soft/50">
                        {f.audioStart != null && <span className="font-mono">{f.audioStart.toFixed(1)}s–{f.audioEnd.toFixed(1)}s</span>}
                        {f.confidence != null && <span>conf {(f.confidence * 100).toFixed(0)}%</span>}
                        {f.needsConfirmation && <span className="font-semibold text-amber">{np ? "पुष्टि चाहिन्छ" : "needs confirmation"}</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>

            {caseDoc.missingFields?.length > 0 && (
              <Card title={t("draft_missing")}>
                <ul className="space-y-2.5 text-sm">
                  {caseDoc.missingFields.map((m) => (
                    <li key={m.key} className="flex items-start gap-2">
                      <span className="mt-0.5 font-bold text-amber">?</span>
                      <span className="np text-navy">{m.question}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>

          <aside className="space-y-5 lg:col-span-5">
            <Card title={np ? "स्रोत अडियो" : "Source audio"}>
              <audio ref={audioRef} controls onTimeUpdate={onTimeUpdate} className="w-full" src={`/api/cases/${caseId}/audio-file`} />
              {activeRange && (
                <p className="mt-3 font-mono text-xs text-ink-soft/70">
                  {activeRange.start.toFixed(1)}s – {activeRange.end.toFixed(1)}s
                </p>
              )}
            </Card>

            {caseDoc.status === "Approved" && (
              <Card title={t("draft_unit")}>
                <select value={unitId} onChange={(e) => setUnitId(e.target.value)}
                  className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm">
                  <option value="">{t("draft_unit_pick")}</option>
                  {units.map((u) => <option key={u._id} value={u._id}>{u.name} ({u.type})</option>)}
                </select>
                <p className="mt-2 text-xs text-ink-soft/55">{t("draft_sent")}</p>
              </Card>
            )}

            {toast && <div className="rounded-xl bg-gold-soft px-4 py-3 text-sm text-navy">{toast}</div>}
          </aside>
        </div>
      </div>

      {showIdentity && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-navy/50 p-4">
          <div className="w-full max-w-2xl overflow-hidden rounded-card bg-white shadow-[var(--shadow-lift)]">
            <header className="flex items-center justify-between border-b border-navy/6 px-6 py-4">
              <div>
                <h3 className="text-lg font-semibold text-navy">{t("draft_identity")}</h3>
                <p className="text-xs text-ink-soft/60">{t("draft_identity_sub")}</p>
              </div>
              <button onClick={() => setShowIdentity(false)} className="text-xl leading-none text-ink-soft/40 hover:text-navy">×</button>
            </header>

            <div className="grid grid-cols-1 gap-5 p-6 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft/50">{t("draft_id_upload")}</p>
                <label className="block cursor-pointer rounded-xl border-2 border-dashed border-navy/15 p-4 text-center text-sm text-ink-soft/70 hover:border-gold">
                  <input type="file" accept="image/*,text/*" className="hidden" onChange={onIdCard} />
                  {idDesc ? (np ? "परिचयपत्र पढियो ✓" : "ID card read ✓") : t("draft_id_upload")}
                </label>
                <div className="mt-3">
                  <label className="mb-1 block text-xs font-medium text-ink-soft">{t("draft_serial")}</label>
                  <input value={serial} onChange={(e) => setSerial(e.target.value)}
                    className="w-full rounded-lg border border-navy/15 px-3 py-2 font-mono text-sm" />
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-soft/50">{t("draft_capture")}</p>
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-navy/10">
                  <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
                </div>
                <Button type="button" variant="outline" className="mt-2 w-full" onClick={captureLive}>
                  {liveDesc ? t("draft_capture_done") : t("draft_capture")}
                </Button>
              </div>
            </div>

            <div className="border-t border-navy/6 px-6 py-4">
              {dist != null && (
                <div className={`rounded-lg px-3 py-2 text-sm ${dist < 0.55 ? "bg-leaf-soft text-leaf" : "bg-crimson-soft text-crimson"}`}>
                  {dist < 0.55 ? `${t("draft_match")} · ${Math.round((1 - dist) * 100)}%` : `${t("draft_no_match")} · ${dist.toFixed(3)}`}
                </div>
              )}
              {idErr && <p className="mt-3 rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{idErr}</p>}
              <div className="mt-4 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowIdentity(false)}>{t("draft_cancel")}</Button>
                <Button type="button" variant="gold" loading={busy} onClick={approve} disabled={!liveDesc}>
                  {t("draft_confirm_btn")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}