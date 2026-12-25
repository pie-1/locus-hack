import { Link } from "react-router-dom";
import Nav from "../components/layout/Nav";
import Button from "../components/ui/Button";

const STEPS = [
  { n: 1, title: "Record", desc: "A call or a walk-in statement, in Nepali." },
  { n: 2, title: "Draft", desc: "The AI fills the Schedule 5 form, each field linked to its audio." },
  { n: 3, title: "Approve", desc: "The officer verifies, corrects, and signs." },
  { n: 4, title: "Route", desc: "Sent to the right unit with a deadline. Escalates if ignored." },
];

const FEATURES = [
  {
    title: "Nepali speech, live.",
    desc: "The form fills as the caller speaks. Weak fields are flagged amber, never guessed.",
    icon: "◉",
  },
  {
    title: "Every field has a source.",
    desc: "Click any field and the audio seeks to the exact seconds behind it.",
    icon: "♪",
  },
  {
    title: "The officer approves every step.",
    desc: "The AI drafts. The officer signs. Nothing is automatic or legal on its own.",
    icon: "✎",
  },
  {
    title: "A deadline on every handoff.",
    desc: "A silent receiving station escalates to a supervisor, then to the control room.",
    icon: "◷",
  },
  {
    title: "A missed call is a task.",
    desc: "Not a lost call. Callbacks queue with a due time and an owner.",
    icon: "☎",
  },
  {
    title: "One record, many outputs.",
    desc: "The approved case fills the PDF, the handoff packet, the citizen SMS, and the audit trail.",
    icon: "▤",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-paper">
      <Nav />

      <section className="relative overflow-hidden bg-navy text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 10%, #D4A62A 0, transparent 40%), radial-gradient(circle at 80% 80%, #A9C7E8 0, transparent 45%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-5 py-20 md:py-24">
          <p className="animate-[var(--animate-fade)] text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            A middle layer for Nepal Police
          </p>
          <h1 className="mt-4 max-w-3xl text-balance text-4xl font-bold leading-[1.1] md:text-5xl animate-[var(--animate-rise)]">
            No complaint should ever be{" "}
            <em className="not-italic font-semibold text-gold">left waiting.</em>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-sky">
            Hello Police turns every police contact into one officer-approved case record and
            sends it to the right station with a deadline attached.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/citizen">
              <Button size="lg">File a complaint</Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="ghost" className="text-white hover:bg-white/10">
                Officer login
              </Button>
            </Link>
          </div>
          <p className="mt-8 text-xs text-sky/70">
            Illustrative demo · fictional data · not an official Nepal Police service
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-navy text-balance">
              How a complaint moves
            </h2>
            <p className="mt-1 text-sm text-slate-ink/60">
              Four steps. Two officer decisions. One clock that never stops.
            </p>
          </div>
          <span className="hidden shrink-0 rounded-full bg-navy/5 px-3 py-1 text-xs font-medium text-navy md:inline">
            Step 1 of 4
          </span>
        </div>

        <ol className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {STEPS.map((s, i) => (
            <li
              key={s.n}
              className="group relative rounded-card border border-navy/5 bg-white p-5 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
              style={{ animation: `var(--animate-rise) ${i * 60}ms both` }}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-xs font-bold text-white transition-colors group-hover:bg-gold group-hover:text-navy">
                  {s.n}
                </span>
                <h3 className="font-semibold text-navy">{s.title}</h3>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-ink/65">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight text-navy">
          Why it holds up
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className="rounded-card border border-navy/5 bg-white p-5 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-100 text-navy">
                {f.icon}
              </span>
              <h3 className="mt-3 font-semibold text-navy">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-ink/65">{f.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-navy/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 py-6 text-xs text-slate-ink/55 sm:flex-row sm:items-center">
          <span>Prototype · Fictional data · Built for Nepal Police workflow research</span>
          <Link to="/public-response" className="font-medium text-navy hover:text-gold transition-colors">
            Public response times →
          </Link>
        </div>
      </footer>
    </div>
  );
}