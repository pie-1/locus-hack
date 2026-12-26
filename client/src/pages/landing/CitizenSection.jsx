import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "../../components/ui/Reveal";
import Button from "../../components/ui/Button";
import { useLang } from "../../lib/i18n";

const CASES = [
  {
    id: "fraud",
    chip: "Online fraud",
    q: "Someone cheated me online and took money from my account.",
    go: "Cyber Bureau",
    how: "Call 1247 now, then register the complaint at the nearest Area Police Office.",
    bring: "Bank statement, screenshots, the other person's number or account.",
  },
  {
    id: "theft",
    chip: "Theft",
    q: "My motorcycle was stolen from the bazaar this morning.",
    go: "Nearest Area Police Office",
    how: "Register a complaint (Schedule 5) where it happened or where you live.",
    bring: "Citizenship ID, vehicle papers, when and where it happened.",
  },
  {
    id: "abuse",
    chip: "Violence at home",
    q: "I am being hurt at home and need help.",
    go: "Women, Children and Senior Citizen Service Centre",
    how: "In danger right now? Call 100 first. Otherwise go to the nearest police office.",
    bring: "Any medical report or photos, if you have them.",
  },
];

export default function CitizenSection() {
  const { t } = useLang();
  const [id, setId] = useState("fraud");
  const c = CASES.find((x) => x.id === id);

  const kicker = "text-xs font-semibold uppercase tracking-[0.16em] text-leaf";
  const h2 = "mt-3 text-balance text-3xl font-semibold tracking-tight text-navy md:text-[40px] md:leading-[1.12]";

  return (
    <section className="hp-section border-b border-navy/6 bg-white">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-6 md:grid-cols-2 md:px-8">
        <Reveal delay={80} className="order-2 md:order-1">
          <div className="rounded-card border border-navy/8 bg-paper p-6 shadow-[var(--shadow-card)]">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft/55">
              Pick a situation
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {CASES.map((x) => (
                <button
                  key={x.id}
                  onClick={() => setId(x.id)}
                  aria-pressed={x.id === id}
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                    x.id === id
                      ? "border-navy bg-navy text-white"
                      : "border-navy/15 bg-white text-navy hover:border-navy/40"
                  }`}
                >
                  {x.chip}
                </button>
              ))}
            </div>

            <div key={id} className="hpx-fade">
              <p className="mt-5 text-sm italic text-ink-soft/80">“{c.q}”</p>
              <div className="mt-4 rounded-xl border border-leaf/25 bg-leaf-soft p-4">
                <p className="text-sm font-semibold text-leaf">Go to: {c.go}</p>
                <p className="mt-1 text-xs leading-relaxed text-leaf/85">{c.how}</p>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-ink-soft/85">
                <li><span className="font-medium text-navy">Bring:</span> {c.bring}</li>
                <li><span className="font-medium text-navy">Your right:</span> you can ask for a registration receipt.</li>
              </ul>
            </div>
            <p className="mt-4 text-[11px] text-ink-soft/55">General information, not legal advice.</p>
          </div>
        </Reveal>

        <Reveal className="order-1 md:order-2">
          <p className={kicker}>{t("fig3_k")}</p>
          <h2 className={h2}>{t("fig3_h")}</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-soft/75">{t("fig3_p")}</p>
          <div className="mt-7">
            <Link to="/citizen"><Button variant="primary">{t("fig3_cta")}</Button></Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}