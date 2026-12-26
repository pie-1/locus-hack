import Reveal from "../../components/ui/Reveal";
import { useLang } from "../../lib/i18n";

export default function ControlRoomSection() {
  const { t } = useLang();

  const TRIAGE = [
    { k: "A", chip: "bg-crimson text-white", name: t("triage_a"), note: t("triage_a_n") },
    { k: "B", chip: "bg-amber text-white", name: t("triage_b"), note: t("triage_b_n") },
    { k: "C", chip: "bg-sky text-navy", name: t("triage_c"), note: t("triage_c_n") },
    { k: "S", chip: "bg-white text-navy", name: t("triage_s"), note: t("triage_s_n") },
  ];

  const FEED = [
    { k: "A", chip: "bg-crimson", text: "Robbery in progress, Teku", to: "Dispatch now" },
    { k: "C", chip: "bg-sky text-navy", text: "Phone stolen last week", to: "Area office" },
    { k: "C", chip: "bg-sky text-navy", text: "Online payment fraud", to: "Cyber Bureau" },
    { k: "S", chip: "bg-white text-navy", text: "Same number, 9th prank call", to: "Review queue" },
  ];

  return (
    <section className="hp-section relative overflow-hidden bg-navy text-white">
      <div
        className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-leaf/15 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-[1240px] px-6 md:px-8">
        <Reveal>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf-soft/90">{t("fig2_k")}</p>
          <h2 className="mt-3 max-w-2xl text-balance text-3xl font-semibold tracking-tight md:text-[40px] md:leading-[1.12]">
            {t("fig2_h")}
          </h2>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/70">{t("fig2_p")}</p>
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-3">
            {TRIAGE.map((c, i) => (
              <Reveal key={c.k} delay={i * 80}>
                <div className="h-full rounded-card border border-white/10 bg-white/[0.06] p-5 transition hover:-translate-y-1 hover:bg-white/[0.1]">
                  <span className={`grid h-10 w-10 place-items-center rounded-full text-lg font-bold ${c.chip}`}>
                    {c.k}
                  </span>
                  <p className="mt-4 text-base font-semibold">{c.name}</p>
                  <p className="mt-1 text-sm text-white/65">{c.note}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal className="lg:col-span-2" delay={200}>
            <div className="h-full rounded-card border border-white/10 bg-white/[0.06] p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{t("feed_title")}</p>
                <span className="flex items-center gap-2 text-xs text-white/60">
                  <span className="hpx-live h-2 w-2 rounded-full bg-leaf" />
                  {t("feed_live")}
                </span>
              </div>
              <div className="hpx-feed mt-4 space-y-3">
                {FEED.map((f) => (
                  <div key={f.text} className="flex items-center gap-3 rounded-xl bg-white/[0.07] p-3">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${f.chip}`}>
                      {f.k}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm">{f.text}</p>
                      <p className="text-xs text-white/55">→ {f.to}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[11px] text-white/45">{t("feed_note")}</p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}