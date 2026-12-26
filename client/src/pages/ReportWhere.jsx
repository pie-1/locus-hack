import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import { api } from "../lib/api";
import { useLang } from "../lib/i18n";

const pinIcon = L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#0b2559;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25)"></div>`,
});

export default function ReportWhere() {
  const { state } = useLocation();
  const nav = useNavigate();
  const { t, lang } = useLang();
  const np = lang === "np";
  const result = state?.result;
  const text = state?.text || "";
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (!result) return nav("/report", { replace: true });
    api.post("/ai/summarize", { text, caseType: result.caseType, lang })
      .then(({ data }) => { if (data?.summary) setSummary(data.summary); })
      .catch(() => {});
  }, []);

  if (!result) return null;
  const card = result.card || {};
  const units = (result.units || []).filter((u) => u.lat != null && u.lng != null);

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-12 md:px-8 md:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{t("nav_report")}</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-navy">{t("report_where_title")}</h1>
        <p className="mt-2 text-[15px] text-ink-soft/75">{t("report_where_sub")}</p>

        <div className="mt-6 rounded-card border border-navy/8 bg-white p-6 shadow-[var(--shadow-card)]">
          <p className="text-2xl font-semibold text-navy">{card.titleEn || result.caseType}</p>
          <p className="np mt-1 text-lg text-navy">{card.titleNp}</p>
          <p className="np mt-3 text-sm text-ink-soft/80">{card.summaryNp}</p>
          {card.nextStep && (
            <p className="mt-3 rounded-lg bg-leaf-soft px-3 py-2 text-sm font-medium text-leaf">{card.nextStep}</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {card.helpline && (
              <a href={`tel:${card.helpline}`}><Button size="sm" variant="gold">☎ {card.helpline}</Button></a>
            )}
            <a href="tel:100"><Button size="sm" variant="danger">☎ 100</Button></a>
          </div>
        </div>

        {(card.rights?.length > 0 || card.whatPoliceCannotDo?.length > 0) && (
          <div className="mt-5 rounded-card border border-navy/8 bg-white p-6 shadow-[var(--shadow-card)]">
            <p className="text-sm font-semibold text-navy">{t("report_rights")}</p>
            <ul className="mt-2 space-y-1.5">
              {(card.rights || []).map((r, i) => (
                <li key={i} className="flex gap-2 text-sm np text-navy"><span className="font-bold text-leaf">✓</span><span>{r}</span></li>
              ))}
            </ul>
            {(card.whatPoliceCannotDo || []).length > 0 && (
              <div className="mt-4 rounded-xl bg-amber-soft/70 p-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber">{t("report_cannot")}</p>
                <ul className="mt-1 space-y-1">
                  {card.whatPoliceCannotDo.map((r, i) => (
                    <li key={i} className="flex gap-2 text-sm np text-navy"><span className="font-bold text-crimson">×</span><span>{r}</span></li>
                  ))}
                </ul>
              </div>
            )}
            {card.complaintIfViolated?.length > 0 && (
              <p className="mt-3 text-xs text-ink-soft/70">{card.complaintIfViolated.join(" · ")}</p>
            )}
            <p className="mt-3 text-[11px] text-ink-soft/50">{card.disclaimer}</p>
          </div>
        )}

        {summary && (
          <div className="mt-5 rounded-card border border-sky/30 bg-sky-soft/60 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-navy">{t("report_awareness")}</p>
            <div className="mt-2 whitespace-pre-line text-sm text-navy">{summary}</div>
          </div>
        )}

        <div className="mt-5 overflow-hidden rounded-card border border-navy/8 bg-white shadow-[var(--shadow-card)]">
          <MapContainer center={[27.72, 85.32]} zoom={7} style={{ height: 300, width: "100%" }}>
            <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {units.map((u) => (
              <Marker key={u._id} position={[u.lat, u.lng]} icon={pinIcon}>
                <Popup><strong>{u.name}</strong><br />{u.district}</Popup>
              </Marker>
            ))}
          </MapContainer>
          {units.length > 0 ? (
            <ul className="divide-y divide-navy/5 p-4 text-sm">
              {units.slice(0, 5).map((u) => (
                <li key={u._id} className="flex justify-between py-2">
                  <span className="text-navy">{u.name}</span>
                  <span className="text-xs text-ink-soft/55">{u.district}{u.phone ? ` · ${u.phone}` : ""}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-4 text-center text-xs text-ink-soft/55">
              {np ? "नजिकको कार्यालय देखाउन स्थान आवश्यक छ।" : "Share a location to see the nearest offices."}
            </p>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => nav("/report/confirm", { state: { text, caseType: result.caseType } })}>
            {t("report_continue")} →
          </Button>
          <Button variant="ghost" onClick={() => nav("/report")}>{t("report_back")}</Button>
        </div>
      </main>
    </div>
  );
}