import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/ui/Button";
import StatusPill from "../components/ui/StatusPill";
import { api } from "../lib/api";
import { useLang } from "../lib/i18n";

export default function PublicTrack() {
  const { t, lang } = useLang();
  const np = lang === "np";
  const [params, setParams] = useSearchParams();
  const [token, setToken] = useState(params.get("token") || "");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function lookup(e) {
    e?.preventDefault();
    const q = token.trim();
    if (!q) return;
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.get(`/public/track/${q}`);
      setResult(data);
      setParams({ token: q });
    } catch {
      setResult(null);
      setErr(t("track_not_found"));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const q = params.get("token");
    if (q) {
      setToken(q);
      lookup();
    }
  }, [params]);

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-xl px-6 py-14 md:px-8 md:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{t("nav_times")}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy md:text-4xl">{t("track_title")}</h1>
        <p className="mt-2 text-[15px] text-ink-soft/75">{t("track_sub")}</p>

        <form onSubmit={lookup} className="mt-6 flex gap-2">
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={t("track_token")}
            className="flex-1 rounded-lg border border-navy/15 bg-white px-3 py-2.5 font-mono text-sm focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20"
          />
          <Button type="submit" variant="primary" loading={busy}>{t("track_lookup")}</Button>
        </form>

        {err && <p className="mt-3 rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{err}</p>}

        {result && (
          <div className="mt-6 rounded-card border border-navy/8 bg-white p-6 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <p className="font-mono text-sm font-semibold text-navy">{result.caseNo}</p>
              <StatusPill status={result.status} />
            </div>

            <dl className="mt-4 space-y-2 text-sm">
              {result.receiptNo && <Row k={t("track_receipt")} v={result.receiptNo} />}
              <Row k={t("track_filed")} v={new Date(result.filedAt).toLocaleString()} />
              <Row k={t("track_updated")} v={new Date(result.updatedAt).toLocaleString()} />
              {result.incidentType && (
                <Row k={np ? "प्रकार" : "Type"} v={result.incidentType} />
              )}
            </dl>

            <p className="mt-5 text-xs text-ink-soft/55">{t("report_done_body")}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/report">
                <Button variant="primary" size="sm">{np ? "नयाँ उजुरी" : "New report"}</Button>
              </Link>
              <Link to="/">
                <Button variant="outline" size="sm">{t("track_back")}</Button>
              </Link>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between gap-4 border-b border-navy/5 pb-2">
      <dt className="text-ink-soft/60">{k}</dt>
      <dd className="font-medium text-navy">{v}</dd>
    </div>
  );
}