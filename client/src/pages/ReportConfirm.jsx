import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import { api } from "../lib/api";
import { useLang } from "../lib/i18n";

export default function ReportConfirm() {
  const { state } = useLocation();
  const nav = useNavigate();
  const { t } = useLang();
  const text = state?.text || "";
  const caseType = state?.caseType || "other";

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.post("/cases/public", {
        complainant: { name, phone, address: null },
        incident: { type: caseType, placeText: null },
      });
      setDone(data);
    } catch (e) {
      setErr(e.response?.data?.error || t("report_failed"));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-paper">
        <Navbar />
        <main className="mx-auto max-w-xl px-6 py-16 md:px-8">
          <div className="rounded-card border border-leaf/25 bg-white p-7 shadow-[var(--shadow-card)]">
            <p className="text-xs font-semibold uppercase tracking-wider text-leaf">{t("report_done_title")}</p>
            <h1 className="mt-2 text-2xl font-semibold text-navy">{done.caseNo}</h1>
            <p className="mt-2 text-sm text-ink-soft/75">{t("report_done_body")}</p>
            <div className="mt-5 rounded-xl border border-navy/8 bg-paper p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft/50">{t("report_tracking")}</p>
              <p className="mt-1 break-all font-mono text-sm text-navy">{done.trackingToken}</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to={`/track?token=${done.trackingToken}`}>
                <Button variant="primary">{t("report_track_btn")} →</Button>
              </Link>
              <Button variant="outline" onClick={() => { setDone(null); setName(""); setPhone(""); }}>
                {t("report_another")}
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-xl px-6 py-12 md:px-8 md:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{t("nav_report")}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy">{t("report_confirm_title")}</h1>
        <p className="mt-2 text-[15px] text-ink-soft/75">{t("report_confirm_sub")}</p>

        <form onSubmit={submit} className="mt-6 space-y-4 rounded-card border border-navy/8 bg-white p-6 shadow-[var(--shadow-card)]">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-soft">{t("report_name")}</label>
            <input required value={name} onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-ink-soft">{t("report_phone")}</label>
            <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20" />
          </div>
          {text && (
            <div className="rounded-lg bg-paper p-3 text-sm text-ink-soft/75">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft/50">{t("report_title")}</p>
              <p className="np mt-1">{text}</p>
            </div>
          )}
          {err && <p className="rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{err}</p>}
          <div className="flex gap-3">
            <Button type="submit" variant="primary" loading={busy}>{t("report_send")}</Button>
            <Button type="button" variant="ghost" onClick={() => nav(-1)}>{t("report_back")}</Button>
          </div>
        </form>
      </main>
    </div>
  );
}