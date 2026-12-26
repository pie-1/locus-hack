import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import StatusPill from "../components/ui/StatusPill";
import { api } from "../lib/api";
import { useLang } from "../lib/i18n";

export default function ControlRoom() {
  const nav = useNavigate();
  const { t, lang } = useLang();
  const np = lang === "np";
  const [cases, setCases] = useState([]);
  const [selected, setSelected] = useState(null);
  const [suggestion, setSuggestion] = useState(null);
  const [verify, setVerify] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data } = await api.get("/cases");
    setCases(data);
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, []);

  async function runVerify() {
    const { data } = await api.get("/demo/audit/verify");
    setVerify(data);
  }

  async function suggestRoute(c) {
    setBusy(true);
    setSuggestion(null);
    try {
      const text = [
        c.incident?.type, c.incident?.placeText,
        (c.fields || []).map((f) => `${f.key}: ${f.value}`).join(". "),
      ].filter(Boolean).join(". ");
      const { data } = await api.post("/triage", { text: text || "theft", location: null });
      setSuggestion(data);
    } catch (e) {
      setSuggestion({ error: e.response?.data?.error || "AI unavailable" });
    } finally { setBusy(false); }
  }

  async function assignToSuggestedUnit(c, unitId, reason) {
    setBusy(true);
    try {
      await api.post(`/cases/${c._id}/send`, { toUnit: unitId, matchReason: reason || "AI suggested" });
      await load();
    } finally { setBusy(false); }
  }

  const waiting = cases.filter((c) => ["Sent", "Draft", "InReview", "Approved", "WaitingForOfficer"].includes(c.status));
  const accepted = cases.filter((c) => ["Acknowledged", "Assigned", "Closed"].includes(c.status));
  const late = cases.filter((c) => ["Overdue", "Escalated"].includes(c.status));

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <div className="mx-auto max-w-[1400px] px-4 py-6 md:px-8">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-leaf">{t("nav_control")}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-navy">{t("control_title")}</h1>
            <p className="mt-1 text-sm text-ink-soft/60">{t("control_sub")}</p>
          </div>
          <Button variant="outline" onClick={runVerify}>{t("control_verify")}</Button>
        </header>

        {verify && (
          <div className={`mb-4 rounded-xl px-4 py-3 text-sm ${verify.ok ? "bg-gold-soft text-navy" : "bg-crimson-soft text-crimson"}`}>
            {verify.ok ? `${t("control_verified")} · ${verify.count}` : `${t("control_broken")} · ${verify.brokenAt || ""}`}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: three columns */}
          <div className="lg:col-span-7 grid gap-3 md:grid-cols-3">
            {[
              { key: "waiting", title: t("control_waiting"), items: waiting, alert: false },
              { key: "accepted", title: t("control_accepted"), items: accepted, alert: false },
              { key: "late", title: t("control_late"), items: late, alert: true },
            ].map((col) => (
              <div key={col.key} className="rounded-card border border-navy/8 bg-white shadow-[var(--shadow-card)]">
                <header className="border-b border-navy/5 px-3 py-2.5">
                  <h2 className="text-sm font-semibold text-navy">{col.title} ({col.items.length})</h2>
                </header>
                <ul className="max-h-[68vh] space-y-2 overflow-auto p-2">
                  {col.items.length === 0 && (
                    <li className="px-2 py-6 text-center text-xs text-ink-soft/40">{t("control_empty")}</li>
                  )}
                  {col.items.map((c) => (
                    <li key={c._id}>
                      <button
                        onClick={() => { setSelected(c); setSuggestion(null); }}
                        className={`w-full rounded-lg border p-2.5 text-left transition ${
                          selected?._id === c._id
                            ? "border-leaf/40 bg-leaf-soft/50"
                            : col.alert
                            ? "border-crimson/20 bg-crimson-soft/40 hover:bg-crimson-soft"
                            : "border-navy/8 bg-white hover:border-navy/20"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[11px] font-semibold text-navy">{c.caseNo}</span>
                          <StatusPill status={c.status} />
                        </div>
                        <p className="mt-1 truncate text-xs text-ink-soft/65">
                          {c.incident?.type || "—"} · {c.incident?.placeText || "—"}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Center: case preview */}
          <div className="lg:col-span-3">
            <div className="rounded-card border border-navy/8 bg-white p-4 shadow-[var(--shadow-card)]">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft/50">{np ? "विवरण" : "Preview"}</p>
              {!selected ? (
                <p className="mt-3 text-sm text-ink-soft/55">{np ? "मुद्दा छान्नुहोस्।" : "Pick a case from the list."}</p>
              ) : (
                <div className="mt-3 space-y-2 text-sm">
                  <p className="font-mono text-xs text-navy">{selected.caseNo}</p>
                  <p><strong>{np ? "प्रकार" : "Type"}:</strong> {selected.incident?.type || "—"}</p>
                  <p><strong>{np ? "स्थान" : "Place"}:</strong> {selected.incident?.placeText || "—"}</p>
                  <p><strong>{np ? "स्रोत" : "Source"}:</strong> {selected.source || "—"}</p>
                  <p><strong>{np ? "स्थिति" : "Status"}:</strong> {selected.status}</p>
                  {(selected.fields || []).slice(0, 6).map((f) => (
                    <p key={f.key} className="text-xs text-ink-soft/70">{f.key}: {String(f.value ?? "—")}</p>
                  ))}
                  <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => nav(`/draft/${selected._id}`)}>
                    {np ? "मस्यौदा खोल्नुहोस् →" : "Open draft →"}
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Right: AI suggestion */}
          <div className="lg:col-span-2 space-y-3">
            <div className="rounded-card border border-sky/30 bg-sky-soft/50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-navy">{np ? "AI रुटिङ सुझाव" : "AI route suggestion"}</p>
              <Button size="sm" variant="primary" className="mt-2 w-full" loading={busy} disabled={!selected} onClick={() => selected && suggestRoute(selected)}>
                {np ? "सुझाव पाउनुहोस्" : "Suggest route"}
              </Button>
              {suggestion && suggestion.error && <p className="mt-2 text-xs text-crimson">{suggestion.error}</p>}
              {suggestion && !suggestion.error && (
                <div className="mt-3 space-y-2 text-xs">
                  <p><strong>{np ? "प्रकार" : "Type"}:</strong> {suggestion.caseType}</p>
                  <p><strong>{np ? "इकाइ" : "Unit"}:</strong> {suggestion.units?.[0]?.name || "—"}</p>
                  <p className="text-ink-soft/70">{suggestion.reason}</p>
                  {suggestion.units?.[0] && (
                    <Button size="sm" variant="gold" className="w-full" loading={busy}
                      onClick={() => assignToSuggestedUnit(selected, suggestion.units[0]._id, suggestion.reason)}>
                      {np ? "यहाँ पठाउनुहोस्" : "Assign here"}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}