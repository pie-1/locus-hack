import { useEffect, useState } from "react";
import Button from "../../components/ui/Button";
import Reveal from "../../components/ui/Reveal";
import { useLang } from "../../lib/i18n";

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function StepMock({ step, t }) {
  return (
    <div className="overflow-hidden rounded-card border border-navy/8 bg-white shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between border-b border-navy/6 bg-paper/70 px-5 py-3">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-navy/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-navy/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-navy/15" />
        </div>
        <span className="font-mono text-xs text-ink-soft/55">HP-2026-7A3F</span>
      </div>
      <div className="p-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-leaf">
            {t("step_word")} {step + 1} / 4
          </span>
          <div className="flex gap-1.5" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  i === step ? "w-6 bg-leaf" : i < step ? "w-3 bg-leaf/40" : "w-3 bg-navy/10"
                }`}
              />
            ))}
          </div>
        </div>

        <div key={step} className="hpx-fade mt-5 min-h-[200px]">
          {step === 0 && (
            <div>
              <div className="flex h-16 items-end gap-1.5 rounded-xl bg-sky-soft px-4 pb-3" aria-hidden="true">
                {Array.from({ length: 30 }).map((_, i) => (
                  <span
                    key={i}
                    className="w-1.5 rounded-full bg-navy"
                    style={{ height: `${28 + ((i * 37) % 62)}%`, opacity: 0.35 + ((i * 13) % 6) / 10 }}
                  />
                ))}
              </div>
              <p className="np mt-4 text-[15px] leading-relaxed text-navy">
                मेरो मोटरसाइकल आज बिहान बुटवलको बजारबाट चोरी भयो...
              </p>
              <p className="mt-2 flex items-center gap-2 text-xs text-ink-soft/60">
                <span className="hpx-live inline-block h-2 w-2 rounded-full bg-leaf" />
                Live transcript · emergency check: none
              </p>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-2.5 text-sm">
              {[
                ["Incident", "Theft", "conf 91%", false],
                ["Place", "Butwal bazaar", "conf 84%", false],
                ["Vehicle no.", "लु ३ प ४५६७", "conf 62%", true],
              ].map(([k, v, c, weak]) => (
                <div
                  key={k}
                  className={`flex items-center justify-between rounded-lg border p-3 ${
                    weak ? "border-amber/30 bg-amber-soft/70" : "border-navy/8 bg-paper"
                  }`}
                >
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-ink-soft/50">{k}</p>
                    <p className="np mt-0.5 font-medium text-navy">{v}</p>
                  </div>
                  <span className={`text-[11px] font-medium ${weak ? "text-amber" : "text-ink-soft/50"}`}>
                    {c}{weak ? " · confirm" : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between rounded-lg bg-paper p-3">
                <span className="text-ink-soft/70">Badge / serial</span>
                <span className="font-mono font-medium text-navy">00100289 ✓</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-paper p-3">
                <span className="text-ink-soft/70">Face match</span>
                <span className="rounded-full bg-leaf-soft px-2.5 py-0.5 text-xs font-semibold text-leaf">
                  Matched
                </span>
              </div>
              <Button variant="primary" size="sm" className="w-full">
                Approve and lock report
              </Button>
              <p className="text-center text-[11px] text-ink-soft/55">
                AI draft and officer edits are both kept in the log.
              </p>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-3 text-sm">
              <div className="rounded-lg bg-paper p-3">
                <p className="text-[10px] uppercase tracking-wider text-ink-soft/50">
                  Owner · rule R-04 v1
                </p>
                <p className="mt-0.5 font-medium text-navy">Butwal Area Police Office</p>
                <p className="mt-0.5 text-xs text-ink-soft/60">Vehicle theft within station area</p>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-leaf/20 bg-leaf-soft p-3">
                <span className="text-leaf">Acknowledge within</span>
                <span className="font-mono text-xl font-semibold text-navy">59:12</span>
              </div>
              <p className="text-xs text-ink-soft/60">
                If nobody acknowledges: supervisor, then district control room.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function HowItWorksSection() {
  const { t } = useLang();
  const [tab, setTab] = useState(0);
  const [hover, setHover] = useState(false);
  const [manual, setManual] = useState(false);

  const STEPS = [
    { key: "record", n: "01", l: t("s1_l"), ti: t("s1_t"), d: t("s1_d") },
    { key: "draft", n: "02", l: t("s2_l"), ti: t("s2_t"), d: t("s2_d") },
    { key: "approve", n: "03", l: t("s3_l"), ti: t("s3_t"), d: t("s3_d") },
    { key: "route", n: "04", l: t("s4_l"), ti: t("s4_t"), d: t("s4_d") },
  ];

  useEffect(() => {
    if (hover || manual || reduced()) return;
    const timer = setTimeout(() => setTab((v) => (v + 1) % STEPS.length), 5500);
    return () => clearTimeout(timer);
  }, [tab, hover, manual, STEPS.length]);

  const kicker = "text-xs font-semibold uppercase tracking-[0.16em] text-leaf";
  const h2 = "mt-3 text-balance text-3xl font-semibold tracking-tight text-navy md:text-[40px] md:leading-[1.12]";

  return (
    <section id="how" className="hp-section scroll-mt-20">
      <div className="mx-auto max-w-[1240px] px-6 md:px-8">
        <Reveal>
          <p className={kicker}>{t("how_kicker")}</p>
          <h2 className={`${h2} max-w-2xl`}>
            {t("how_h2_a")} <em className="font-serif font-medium text-leaf">{t("how_h2_em")}</em>
          </h2>
        </Reveal>

        <div className="mt-12 grid items-start gap-10 md:grid-cols-5">
          <Reveal className="md:col-span-2" delay={80}>
            <div
              role="tablist"
              aria-label="Steps"
              className="flex flex-col gap-2"
              onMouseEnter={() => setHover(true)}
              onMouseLeave={() => setHover(false)}
            >
              {STEPS.map((s, i) => {
                const on = i === tab;
                return (
                  <button
                    key={s.key}
                    role="tab"
                    aria-selected={on}
                    onClick={() => { setTab(i); setManual(true); }}
                    className={`relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 ${
                      on ? "border-leaf/30 bg-white shadow-[var(--shadow-card)]" : "border-transparent hover:bg-white/70"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`grid h-7 w-7 place-items-center rounded-full font-mono text-[11px] font-semibold transition-colors ${
                          on ? "bg-leaf text-white" : "bg-navy/6 text-ink-soft/50"
                        }`}
                      >
                        {s.n}
                      </span>
                      <span className={`text-base font-semibold ${on ? "text-navy" : "text-ink-soft/70"}`}>
                        {s.l}
                      </span>
                    </div>
                    {on && (
                      <div className="hpx-fade">
                        <p className="mt-3 text-sm font-medium text-navy">{s.ti}</p>
                        <p className="mt-1 text-sm leading-relaxed text-ink-soft/70">{s.d}</p>
                      </div>
                    )}
                    {on && !manual && !hover && (
                      <span
                        key={tab}
                        className="absolute bottom-0 left-0 h-0.5 bg-leaf"
                        style={{ animation: "hpx-fill 5.5s linear forwards" }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </Reveal>

          <Reveal className="md:col-span-3" delay={160}>
            <StepMock step={tab} t={t} />
          </Reveal>
        </div>
      </div>
    </section>
  );
}