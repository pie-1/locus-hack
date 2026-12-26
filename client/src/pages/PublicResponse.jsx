import { useEffect, useState } from "react";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/ui/Button";
import { api } from "../lib/api";
import { useLang } from "../lib/i18n";

export default function PublicResponse() {
  const { t, lang } = useLang();
  const np = lang === "np";
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setBusy(true);
    try {
      const { data } = await api.get("/public/response-times");
      setRows(Array.isArray(data) ? data : []);
    } catch {
      setRows([]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-14 md:px-8 md:py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{t("nav_times")}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy md:text-4xl">{t("pub_title")}</h1>
        <p className="mt-2 text-[15px] text-ink-soft/75">{t("pub_sub")}</p>

        <div className="mt-8 overflow-hidden rounded-card border border-navy/8 bg-white shadow-[var(--shadow-card)]">
          <table className="w-full text-sm">
            <thead className="bg-paper-2 text-ink-soft/65">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">{t("pub_col_district")}</th>
                <th className="px-4 py-3 text-right font-semibold">{t("pub_col_avg")}</th>
                <th className="px-4 py-3 text-right font-semibold">{t("pub_col_cases")}</th>
              </tr>
            </thead>
            <tbody>
              {rows === null && (
                <tr><td colSpan={3} className="px-4 py-10 text-center text-ink-soft/50">…</td></tr>
              )}
              {rows && rows.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-10 text-center text-ink-soft/55">{t("pub_nodata")}</td></tr>
              )}
              {rows && rows.map((r) => (
                <tr key={r.district} className="border-t border-navy/5">
                  <td className="px-4 py-3 font-medium text-navy">{r.district}</td>
                  <td className="px-4 py-3 text-right font-mono text-navy">{r.avgSeconds}s</td>
                  <td className="px-4 py-3 text-right text-ink-soft/70">{r.cases}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-ink-soft/55">{t("pub_note")}</p>
          <Button variant="ghost" size="sm" loading={busy} onClick={load}>
            {np ? "रिफ्रेस" : "Refresh"}
          </Button>
        </div>
      </main>
      <Footer />
    </div>
  );
}