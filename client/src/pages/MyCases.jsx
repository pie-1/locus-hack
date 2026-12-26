import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import StatusPill from "../components/ui/StatusPill";
import { api, currentUser } from "../lib/api";
import { useLang } from "../lib/i18n";

export default function MyCases() {
  const nav = useNavigate();
  const { t } = useLang();
  const user = currentUser();
  const [cases, setCases] = useState([]);

  useEffect(() => {
    if (!user) return nav("/login");
    api.get(user.role === "citizen" ? "/cases/mine" : "/cases")
      .then(({ data }) => setCases(data))
      .catch(() => setCases([]));
  }, []);

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-[1240px] px-6 py-10 md:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{t("nav_my_cases")}</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-navy">{t("workspace_title")}</h1>
            <p className="mt-1 text-sm text-ink-soft/60">{t("workspace_sub")}</p>
          </div>
          {user?.role !== "citizen" && (
            <Link to="/new"><Button variant="primary">{t("workspace_new")}</Button></Link>
          )}
        </div>

        <div className="overflow-hidden rounded-card border border-navy/8 bg-white shadow-[var(--shadow-card)]">
          <table className="w-full text-sm">
            <thead className="bg-paper-2 text-ink-soft/65">
              <tr>
                <th className="px-4 py-3 text-left">{t("workspace_col_no")}</th>
                <th className="px-4 py-3 text-left">{t("workspace_col_type")}</th>
                <th className="px-4 py-3 text-left">{t("workspace_col_place")}</th>
                <th className="px-4 py-3 text-left">{t("workspace_col_status")}</th>
              </tr>
            </thead>
            <tbody>
              {cases.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-ink-soft/55">{t("workspace_empty")}</td></tr>
              )}
              {cases.map((c) => (
                <tr key={c._id} className="cursor-pointer border-t border-navy/5 hover:bg-paper"
                  onClick={() => nav(user?.role === "citizen" ? `/track?token=${c.trackingToken || ""}` : `/draft/${c._id}`)}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-navy">{c.caseNo}</td>
                  <td className="px-4 py-3 text-ink-soft/75">{c.incident?.type || "—"}</td>
                  <td className="px-4 py-3 text-ink-soft/75">{c.incident?.placeText || "—"}</td>
                  <td className="px-4 py-3"><StatusPill status={c.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}