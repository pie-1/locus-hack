import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/ui/Button";
import Reveal from "../components/ui/Reveal";
import NepalStreetDiorama from "../components/diorama/NepalStreetDiorama";

const STEPS = [
  { key: "record", n: "01", label: "Record", title: "A call or a walk-in, in Nepali",
    desc: "The citizen just speaks. Nothing to install. Emergencies are flagged the moment they are heard." },
  { key: "draft", n: "02", label: "Draft", title: "AI fills the Schedule 5 form",
    desc: "Every field links to its exact audio seconds. Anything unclear stays marked 'not stated'." },
  { key: "approve", n: "03", label: "Approve", title: "The officer checks and signs",
    desc: "The officer edits what is wrong, then signs with badge and face match. Nothing is registered without this." },
  { key: "route", n: "04", label: "Route", title: "Right unit, with a deadline",
    desc: "Rules suggest the owner, the officer confirms. A timer starts; silence escalates to a supervisor." },
];

function StepMock({ step }) {
  return (
    <div className="rounded-card border border-navy/8 bg-white p-6 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-leaf">Step {step + 1} of 4</span>
        <span className="font-mono text-xs text-ink-soft/50">HP-2026-7A3F</span>
      </div>
      <div className="mt-5 min-h-[200px]">
        {step === 0 && (
          <div>
            <div className="flex h-14 items-end gap-1.5 rounded-xl bg-sky-soft px-4 pb-3">
              {Array.from({ length: 28 }).map((_, i) => (
                <span key={i} className="w-1.5 rounded-full bg-navy" style={{ height: `${30 + ((i * 37) % 60)}%`, opacity: 0.35 + ((i * 13) % 6) / 10 }} />
              ))}
            </div>
            <p className="np mt-4 text-[15px] leading-relaxed text-navy">मेरो मोटरसाइकल आज बिहान बुटवलको बजारबाट चोरी भयो...</p>
            <p className="mt-2 text-xs text-ink-soft/55">Live transcript · emergency check: none</p>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-2.5 text-sm">
            {[
              ["मुद्दा", "चोरी", "conf 91%", false],
              ["स्थान", "बुटवल बजार", "conf 84%", false],
              ["सवारी नं.", "लु ३ प ४५६७", "conf 62% · confirm", true],
            ].map(([k, v, c, weak]) => (
              <div key={k} className={`rounded-lg border p-3 ${weak ? "border-amber/25 bg-amber-soft/70" : "border-navy/8 bg-paper"}`}>
                <p className="text-[10px] uppercase tracking-wider text-ink-soft/50">{k}</p>
                <p className="np mt-0.5 font-medium text-navy">{v}</p>
                <p className={`mt-0.5 text-[11px] ${weak ? "text-amber" : "text-ink-soft/50"}`}>{c}</p>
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
              <span className="rounded-full bg-leaf-soft px-2.5 py-0.5 text-xs font-semibold text-leaf">Matched</span>
            </div>
            <Button variant="primary" size="sm" className="w-full">Approve and lock report</Button>
            <p className="text-center text-[11px] text-ink-soft/50">AI draft and officer edits are both kept in the log.</p>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-3 text-sm">
            <div className="rounded-lg bg-paper p-3">
              <p className="text-[10px] uppercase tracking-wider text-ink-soft/50">Owner · rule R-04 v1</p>
              <p className="mt-0.5 font-medium text-navy">Butwal Area Police Office</p>
              <p className="mt-0.5 text-xs text-ink-soft/55">Vehicle theft within station area</p>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-leaf/20 bg-leaf-soft p-3">
              <span className="text-leaf">Acknowledge within</span>
              <span className="font-mono text-lg font-semibold text-navy">59:12</span>
            </div>
            <p className="text-xs text-ink-soft/55">If nobody acknowledges: supervisor, then district control room.</p>
          </div>
        )}
      </div>
    </div>
  );
}

const TRIAGE = [
  { k: "A", name: "Emergency", note: "Dispatcher alerted at once", tone: "bg-crimson-soft text-crimson border-crimson/20" },
  { k: "B", name: "Intermediate", note: "Needs a unit today", tone: "bg-amber-soft text-amber border-amber/25" },
  { k: "C", name: "Follow-up", note: "Register and track", tone: "bg-leaf-soft text-leaf border-leaf/25" },
  { k: "S", name: "Suspected fake or scam", note: "A person reviews it. Never auto-closed", tone: "bg-sky-soft text-navy border-navy/15" },
];

export default function Landing() {
  const [tab, setTab] = useState(0);
  const [hover, setHover] = useState(false);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (hover || manual) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const t = setTimeout(() => setTab((v) => (v + 1) % STEPS.length), 5500);
    return () => clearTimeout(t);
  }, [tab, hover, manual]);

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />

      {/* Hero + diorama — fits one screen */}
      <section className="border-b border-navy/6">
        <div className="mx-auto max-w-[1240px] px-6 pb-6 pt-12 text-center md:px-8 md:pt-16">
          <p className="text-[13px] font-semibold tracking-wide text-leaf">
            Complaint drafting and routing for Nepal Police
          </p>
          <h1 className="mx-auto mt-5 max-w-4xl text-balance text-[46px] font-bold leading-[1.05] tracking-tight text-navy md:text-[72px]">
            Every complaint gets an owner.
            <span className="block text-leaf">And a clock.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-[17px] leading-relaxed text-ink-soft/70">
            Hello Police turns a call or a walk-in statement into an officer-approved Schedule 5 record,
            and sends it to the right unit with a deadline attached.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/citizen"><Button size="lg" variant="primary">Find the right department ↗</Button></Link>
            <a href="#how"><Button size="lg" variant="outline">See how it works →</Button></a>
          </div>
          <p className="mt-5 text-xs text-ink-soft/55">
            In danger now? <strong className="text-crimson">Call 100.</strong> Never wait for an app.
          </p>
        </div>
        <NepalStreetDiorama />
      </section>

      {/* How it works */}
      <section id="how" className="hp-section border-b border-navy/6">
        <div className="mx-auto max-w-[1240px] px-6 md:px-8">
          <Reveal>
            <p className="text-[13px] font-semibold tracking-wide text-leaf">How it works</p>
            <h2 className="mt-3 max-w-2xl text-balance text-3xl font-semibold tracking-tight text-navy md:text-4xl">
              The AI drafts. The officer <em className="font-serif font-medium text-leaf">decides</em>.
            </h2>
          </Reveal>

          <div className="mt-12 grid items-start gap-10 md:grid-cols-5">
            <Reveal className="md:col-span-2" delay={80}>
              <div role="tablist" aria-label="Steps" className="flex flex-col gap-2"
                onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
                {STEPS.map((s, i) => {
                  const on = i === tab;
                  return (
                    <button key={s.key} role="tab" aria-selected={on}
                      onClick={() => { setTab(i); setManual(true); }}
                      className={`relative overflow-hidden rounded-2xl border p-4 text-left transition-colors ${
                        on ? "border-leaf/30 bg-white shadow-[var(--shadow-card)]" : "border-transparent hover:bg-white/70"}`}>
                      <div className="flex items-baseline gap-3">
                        <span className={`font-mono text-xs font-semibold ${on ? "text-leaf" : "text-ink-soft/40"}`}>{s.n}</span>
                        <span className={`text-base font-semibold ${on ? "text-navy" : "text-ink-soft/70"}`}>{s.label}</span>
                      </div>
                      {on && (
                        <>
                          <p className="mt-2 text-sm font-medium text-navy">{s.title}</p>
                          <p className="mt-1 text-sm leading-relaxed text-ink-soft/70">{s.desc}</p>
                          {!manual && !hover && (
                            <span key={tab} className="absolute bottom-0 left-0 h-0.5 bg-leaf" style={{ animation: "hp-fill 5.5s linear forwards" }} />
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </Reveal>
            <Reveal className="md:col-span-3" delay={160}>
              <StepMock step={tab} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* Fig. 01 — Provenance */}
      <section className="hp-section border-b border-navy/6 bg-white">
        <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-6 md:grid-cols-2 md:px-8">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">Fig. 01 · Provenance</p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-navy md:text-4xl">
              Click a field. Hear the seconds behind it.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft/70">
              Each field carries its audio span and a confidence score. Weak fields turn amber and are never guessed.
              The officer approves every report and every destination.
            </p>
            <p className="mt-4 text-sm font-medium text-navy">AI drafts. The officer signs. The audit log proves it.</p>
          </Reveal>
          <Reveal delay={120}>
            <div className="rounded-card border border-navy/8 bg-paper p-6 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between border-b border-navy/6 pb-3">
                <span className="font-mono text-xs text-ink-soft/60">HP-2026-7A3F · Schedule 5 draft</span>
                <span className="rounded-full bg-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-amber">awaiting officer</span>
              </div>
              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-lg border border-leaf/30 bg-white p-3 transition hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-[10px] uppercase tracking-wider text-ink-soft/45">complainant.name</p>
                  <p className="np mt-1 font-medium text-navy">सीता शर्मा</p>
                  <p className="mt-1 text-[11px] text-ink-soft/50">0.0s–1.8s · conf 88%</p>
                </div>
                <div className="rounded-lg border border-amber/25 bg-amber-soft/70 p-3 transition hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-[10px] uppercase tracking-wider text-amber">vehicle.number</p>
                  <p className="np mt-1 font-medium text-navy">लु ३ प ४५६७</p>
                  <p className="mt-1 text-[11px] text-amber">12.3s–14.1s · conf 62% · needs confirmation</p>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Fig. 02 — Control room triage */}
      <section className="hp-section border-b border-navy/6">
        <div className="mx-auto max-w-[1240px] px-6 md:px-8">
          <Reveal>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">Fig. 02 · Control room</p>
            <h2 className="mt-3 max-w-2xl text-balance text-3xl font-semibold tracking-tight text-navy md:text-4xl">
              One control room. Every call sorted before it is passed on.
            </h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-soft/70">
              The AI suggests a severity and a unit, with the reason. The call-taker confirms in one click.
              It can raise severity, but never lower or close a case.
            </p>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TRIAGE.map((t, i) => (
              <Reveal key={t.k} delay={i * 80}>
                <div className={`h-full rounded-card border p-5 transition hover:-translate-y-1 hover:shadow-md ${t.tone}`}>
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-lg font-bold shadow-sm">{t.k}</span>
                  <p className="mt-4 text-base font-semibold">{t.name}</p>
                  <p className="mt-1 text-sm opacity-80">{t.note}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Fig. 03 — Citizen help */}
      <section className="hp-section border-b border-navy/6 bg-white">
        <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-6 md:grid-cols-2 md:px-8">
          <Reveal delay={80} className="order-2 md:order-1">
            <div className="rounded-card border border-navy/8 bg-paper p-6 shadow-[var(--shadow-card)]">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft/50">You described</p>
              <p className="mt-1 text-sm text-navy">Someone cheated me online and took money from my account.</p>
              <div className="mt-4 rounded-xl border border-leaf/25 bg-leaf-soft p-4">
                <p className="text-sm font-semibold text-leaf">Go to: Cyber Bureau</p>
                <p className="mt-1 text-xs text-leaf/80">Call 1247 now, then register the complaint at the nearest Area Police Office.</p>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-ink-soft/80">
                <li>Bring: bank statement, screenshots, the other person's number or account.</li>
                <li>Your right: you can ask for a registration receipt.</li>
              </ul>
              <p className="mt-4 text-[11px] text-ink-soft/50">General information, not legal advice.</p>
            </div>
          </Reveal>
          <Reveal className="order-1 md:order-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">Fig. 03 · For citizens</p>
            <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-navy md:text-4xl">
              Know where to go, and what your rights are.
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft/70">
              Describe the problem in your own words. We show the right department on a map, what to bring,
              and a short plain-language note on the law that applies.
            </p>
            <div className="mt-7">
              <Link to="/citizen"><Button variant="primary">Try citizen help ↗</Button></Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Closing accountability */}
      <section className="hp-section">
        <div className="mx-auto max-w-3xl px-6 text-center md:px-8">
          <Reveal>
            <p className="text-balance text-2xl font-medium leading-relaxed text-navy md:text-3xl">
              If a station does not acknowledge, the case moves to a supervisor, then to the district control room.
              <span className="text-leaf"> Every step is in a tamper-evident audit log.</span>
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/citizen"><Button variant="primary">Try citizen help ↗</Button></Link>
              <Link to="/public-response"><Button variant="outline">See response times →</Button></Link>
            </div>
          </Reveal>
        </div>
      </section>

      <Footer />
    </div>
  );
}