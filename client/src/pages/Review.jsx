import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Nav from "../components/layout/Navbar";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import StatusPill from "../components/ui/StatusPill";
import SeverityBadge from "../components/ui/SeverityBadge";
import ClockRing from "../components/ui/ClockRing";
import ProvenanceForm from "../components/review/ProvenanceForm";
import FaceVerifyModal from "../components/review/FaceVerifyModal";
import { api, currentUser } from "../lib/api";
import { joinCase, connectSocket } from "../lib/socket";

export default function Review() {
  const { caseId } = useParams();
  const nav = useNavigate();
  const user = currentUser();
  const [caseDoc, setCaseDoc] = useState(null);
  const [editing, setEditing] = useState(null);
  const [draftVal, setDraftVal] = useState("");
  const [showApprove, setShowApprove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [activeRange, setActiveRange] = useState(null);
  const audioRef = useRef(null);

  useEffect(() => {
    api.get(`/cases/${caseId}`).then(({ data }) => setCaseDoc(data)).catch(() => nav("/control"));
    joinCase(caseId);
    const s = connectSocket();
    const onFinal = (p) => p.caseId === caseId && setCaseDoc((c) => (c ? { ...c, fields: p.fields } : c));
    s.on("form:final", onFinal);
    return () => s.off("form:final", onFinal);
  }, [caseId, nav]);

  const weakCount = useMemo(() => (caseDoc?.fields || []).filter((f) => f.needsConfirmation).length, [caseDoc]);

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
        newValue: draftVal,
        reason: "officer correction",
      });
      setCaseDoc(data);
      setEditing(null);
    } finally {
      setBusy(false);
    }
  }

  async function startReview() {
    const { data } = await api.post(`/cases/${caseId}/review`);
    setCaseDoc((c) => ({ ...c, status: data.status }));
  }

  async function send() {
    const unit = prompt("Destination unit ID (from seed)");
    if (!unit) return;
    const { data } = await api.post(`/cases/${caseId}/send`, { toUnit: unit, matchReason: "officer confirmed" });
    setCaseDoc((c) => ({ ...c, status: data.status }));
    setToast(`Sent · handoff ${data.handoffId}`);
  }

  if (!caseDoc) {
    return <div className="grid min-h-screen place-items-center bg-paper text-ink-soft/60">Loading case…</div>;
  }

  return (
    <div className="min-h-screen bg-paper">
      <Nav />
      <div className="mx-auto max-w-7xl px-5 py-8">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gold">Review</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">{caseDoc.caseNo}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
              <StatusPill status={caseDoc.status} />
              {caseDoc.priority && <SeverityBadge level={caseDoc.priority} />}
              {weakCount > 0 && <span className="text-amber font-medium">{weakCount} field(s) need confirmation</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {caseDoc.status === "Draft" && <Button variant="outline" onClick={startReview}>Start review</Button>}
            {caseDoc.status === "InReview" && <Button variant="gold" onClick={() => setShowApprove(true)}>Approve with face</Button>}
            {caseDoc.status === "Approved" && <Button variant="primary" onClick={send}>Send to unit</Button>}
            {caseDoc.firstResponseDueAt && <ClockRing dueAt={caseDoc.firstResponseDueAt} size={56} />}
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <Card title="Schedule 5 draft" caption="click a field to hear its audio">
              <ProvenanceForm
                fields={caseDoc.fields}
                editing={editing}
                draftVal={draftVal}
                setDraftVal={setDraftVal}
                onEditStart={(f) => { setEditing(f.key); setDraftVal(f.value ?? ""); }}
                onEditCancel={() => setEditing(null)}
                onEditSave={saveEdit}
                onSeek={seek}
                busy={busy}
              />
            </Card>

            {caseDoc.missingFields?.length > 0 && (
              <Card title="Questions to ask the complainant" caption="never guessed">
                <ul className="space-y-2.5 text-sm">
                  {caseDoc.missingFields.map((m) => (
                    <li key={m.key} className="flex items-start gap-2">
                      <span className="mt-0.5 font-bold text-amber">?</span>
                      <span className="np text-ink">{m.question}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>

          <aside className="space-y-5 lg:col-span-5">
            <Card title="Source audio">
              <audio ref={audioRef} controls onTimeUpdate={onTimeUpdate} className="w-full" src={`/api/cases/${caseId}/audio-file`} />
              {activeRange && (
                <p className="mt-3 font-mono text-xs text-ink-soft/70">
                  Playing {activeRange.start.toFixed(1)}s – {activeRange.end.toFixed(1)}s
                </p>
              )}
            </Card>

            <Card title="Officer decisions">
              <ol className="list-inside list-decimal space-y-2 text-sm text-ink-soft/80">
                <li>Review fields; edit or confirm weak ones.</li>
                <li>Approve with face match against officer ID on file.</li>
                <li>Confirm destination unit; the deadline begins.</li>
              </ol>
              <p className="mt-3 text-xs text-ink-soft/50">
                The AI drafts. The officer approves. Nothing is sent automatically.
              </p>
            </Card>

            {toast && <div className="rounded-xl bg-gold-soft px-4 py-3 text-sm text-ink">{toast}</div>}
          </aside>
        </div>
      </div>

      {showApprove && (
        <FaceVerifyModal
          caseId={caseId}
          badgeId={user?.badgeId || ""}
          onCancel={() => setShowApprove(false)}
          onDone={(updated) => {
            setShowApprove(false);
            setCaseDoc((c) => ({ ...c, status: updated.status, approvalProof: updated.approvalProof }));
            setToast(`Approved · face match ${Math.round((1 - updated.approvalProof.faceDistance) * 100)}%`);
          }}
        />
      )}
    </div>
  );
}