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
  const [verify, setVerify] = useState(null);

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

  const waiting = cases.filter((c) => ["Sent", "Draft", "InReview", "Approved"].includes(c.status));
  const accepted = cases.filter((c) => ["Acknowledged", "Assigned", "Closed"].includes(c.status));
  const late = cases.filter((c) => ["Overdue", "Escalated"].includes(c.status));

  const columns = [
    { key: "waiting", title: t("control_waiting"), items: waiting },
    { key: "accepted", title: t("control_accepted"), items: accepted },
    { key: "late", title: t("control_late"), items: late, alert: true },
  ];

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <div className="mx-auto max-w-[1240px] px-6 py-8 md:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-leaf">{t("nav_control")}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-navy">{t("control_title")}</h1>
            <p className="mt-1 text-sm text-ink-soft/60">{t("control_sub")}</p>
          </div>
          <Button variant="outline" onClick={runVerify}>{t("control_verify")}</Button>
        </div>

        {verify && (
          <div className={`mb-5 rounded-xl px-4 py-3 text-sm ${verify.ok ? "bg-gold-soft text-navy" : "bg-crimson-soft text-crimson"}`}>
            {verify.ok ? `${t("control_verified")} · ${verify.count}` : `${t("control_broken")} · ${verify.brokenAt || ""}`}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {columns.map((col) => (
            <div key={col.key} className="rounded-card border border-navy/8 bg-white shadow-[var(--shadow-card)]">
              <header className="border-b border-navy/5 px-4 py-3">
                <h2 className="text-sm font-semibold text-navy">{col.title} ({col.items.length})</h2>
              </header>
              <ul className="max-h-[70vh] space-y-2 overflow-auto p-3">
                {col.items.length === 0 && (
                  <li className="px-2 py-6 text-center text-xs text-ink-soft/40">{t("control_empty")}</li>
                )}
                {col.items.map((c) => (
                  <li key={c._id}>
                    <button
                      onClick={() => nav(`/draft/${c._id}`)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        col.alert ? "border-crimson/20 bg-crimson-soft/50 hover:bg-crimson-soft" : "border-navy/8 bg-white hover:border-navy/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-navy">{c.caseNo}</span>
                        <StatusPill status={c.status} />
                      </div>
                      <p className="mt-1 truncate text-xs text-ink-soft/65">
                        {c.incident?.type || "—"} · {c.incident?.placeText || (np ? "स्थान अज्ञात" : "unknown place")}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}