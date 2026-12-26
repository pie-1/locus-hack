import { useState } from "react";
import Reveal from "../../components/ui/Reveal";
import { useLang } from "../../lib/i18n";

const FIELDS = [
  { id: "name", key: "complainant.name", val: "सीता शर्मा", span: [0, 1.8], conf: 88, weak: false },
  { id: "place", key: "incident.place", val: "बुटवल बजार", span: [6.2, 8.4], conf: 84, weak: false },
  { id: "veh", key: "vehicle.number", val: "लु ३ प ४५६७", span: [12.3, 14.1], conf: 62, weak: true },
];
const TOTAL = 18;
const BARS = 54;

function ProvenanceCard({ t }) {
  const [sel, setSel] = useState("veh");
  const f = FIELDS.find((x) => x.id === sel);

  return (
    <div className="rounded-card border border-navy/8 bg-paper p-6 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between border-b border-navy/6 pb-3">
        <span className="font-mono text-xs text-ink-soft/60">HP-2026-7A3F · Schedule 5</span>
        <span className="rounded-full bg-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-amber">
          awaiting officer
        </span>
      </div>

      <div className="mt-4 space-y-2.5 text-sm">
        {FIELDS.map((x) => {
          const on = x.id === sel;
          return (
            <button
              key={x.id}
              onClick={() => setSel(x.id)}
              aria-pressed={on}
              className={`block w-full rounded-lg border p-3 text-left transition ${
                on
                  ? x.weak
                    ? "border-amber/50 bg-amber-soft shadow-sm"
                    : "border-leaf/50 bg-white shadow-sm"
                  : "border-navy/8 bg-white/60 hover:border-navy/20 hover:bg-white"
              }`}
            >
              <p className={`text-[10px] uppercase tracking-wider ${x.weak ? "text-amber" : "text-ink-soft/50"}`}>
                {x.key}
              </p>
              <p className="np mt-1 font-medium text-navy">{x.val}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-5 rounded-xl bg-white p-4">
        <div className="flex h-14 items-end gap-[3px]" aria-hidden="true">
          {Array.from({ length: BARS }).map((_, i) => {
            const time = (i / BARS) * TOTAL;
            const hit = time >= f.span[0] && time <= f.span[1];
            return (
              <span
                key={i}
                className={`flex-1 rounded-full transition-colors duration-300 ${
                  hit ? (f.weak ? "bg-amber" : "bg-leaf") : "bg-navy/15"
                }`}
                style={{ height: `${25 + ((i * 29) % 70)}%` }}
              />
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-soft/70">
          Audio {f.span[0]}s–{f.span[1]}s · conf {f.conf}%
          {f.weak && <span className="font-semibold text-amber"> · needs confirmation</span>}
        </p>
      </div>
    </div>
  );
}

export default function ProvenanceSection() {
  const { t } = useLang();
  const kicker = "text-xs font-semibold uppercase tracking-[0.16em] text-leaf";
  const h2 = "mt-3 text-balance text-3xl font-semibold tracking-tight text-navy md:text-[40px] md:leading-[1.12]";

  return (
    <section className="hp-section border-y border-navy/6 bg-white">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-6 md:grid-cols-2 md:px-8">
        <Reveal>
          <p className={kicker}>{t("fig1_k")}</p>
          <h2 className={h2}>{t("fig1_h")}</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-soft/75">{t("fig1_p")}</p>
          <p className="mt-4 text-sm font-medium text-navy">{t("fig1_line")}</p>
          <p className="mt-6 text-xs text-ink-soft/55">{t("fig1_try")}</p>
        </Reveal>
        <Reveal delay={120}>
          <ProvenanceCard t={t} />
        </Reveal>
      </div>
    </section>
  );
}