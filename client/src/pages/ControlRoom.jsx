import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Nav from "../components/layout/Navbar";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import StatusPill from "../components/ui/StatusPill";
import SeverityBadge from "../components/ui/SeverityBadge";
import { api } from "../lib/api";

const COLUMNS = [
  { key: "Draft", label: "Draft" },
  { key: "InReview", label: "In review" },
  { key: "Approved", label: "Approved" },
  { key: "Sent", label: "Sent" },
  { key: "Acknowledged", label: "Acknowledged" },
  { key: "Overdue", label: "Overdue", alert: true },
  { key: "Escalated", label: "Escalated", alert: true },
];

export default function ControlRoom() {
  const nav = useNavigate();
  const [cases, setCases] = useState([]);
  const [verify, setVerify] = useState(null);

  async function load() {
    const { data } = await api.get("/cases");
    setCases(data);
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  async function runVerify() {
    const { data } = await api.get("/demo/audit/verify");
    setVerify(data);
  }

  return (
    <div className="min-h-screen bg-paper">
      <Nav />
      <div className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gold">Control room</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink">Every case, one clock.</h1>
            <p className="mt-1 text-sm text-ink-soft/60">
              All units live. Overdue and escalated columns are where the control officer intervenes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={runVerify}>Verify audit chain</Button>
            <Button variant="primary" onClick={() => nav("/calltaker")}>Open call-taker</Button>
          </div>
        </div>

        {verify && (
          <div className={`mb-5 rounded-xl px-4 py-3 text-sm ${verify.ok ? "bg-gold-soft text-ink" : "bg-crimson-soft text-crimson"}`}>
            {verify.ok
              ? `Audit chain intact · ${verify.count} events · tamper-evident`
              : `Chain broken at ${verify.brokenAt || "unknown"}`}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-7">
          {COLUMNS.map((col) => {
            const items = cases.filter((c) => c.status === col.key);
            return (
              <Card key={col.key} title={col.label} caption={`${items.length}`} padded={false}>
                <ul className="max-h-[70vh] space-y-2 overflow-auto p-3">
                  {items.map((c) => (
                    <li key={c._id}>
                      <button
                        onClick={() => nav(`/review/${c._id}`)}
                        className={`w-full rounded-xl border p-3 text-left transition-all duration-200 ${
                          col.alert
                            ? "border-crimson/20 bg-crimson-soft/50 hover:bg-crimson-soft"
                            : "border-ink/8 bg-white hover:border-ink/20 hover:shadow-sm"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-ink">{c.caseNo}</span>
                          {c.priority && <SeverityBadge level={c.priority} showLabel={false} />}
                        </div>
                        <div className="mt-1.5 truncate text-xs text-ink-soft/65">
                          {c.incident?.type || "—"} · {c.incident?.placeText || "unknown place"}
                        </div>
                        <div className="mt-2">
                          <StatusPill status={c.status} />
                        </div>
                      </button>
                    </li>
                  ))}
                  {items.length === 0 && (
                    <li className="px-1 py-6 text-center text-xs text-ink-soft/40">empty</li>
                  )}
                </ul>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}