import Reveal from "../../components/ui/Reveal";
import { useLang } from "../../lib/i18n";

const Icon = ({ d }) => (
  <svg
    viewBox="0 0 24 24"
    className="h-5 w-5"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {d.map((p, i) => <path key={i} d={p} />)}
  </svg>
);

export default function RulesSection() {
  const { t } = useLang();

  const RULES = [
    { d: ["M12 3 4 6v6c0 4.5 3.2 7.6 8 9 4.8-1.4 8-4.5 8-9V6z", "m9 12 2 2 4-4"], text: t("rule1") },
    { d: ["M4 12h16", "M8 8l-4 4 4 4", "M16 8l4 4-4 4"], text: t("rule2") },
    { d: ["M13 2 4 14h7l-1 8 9-12h-7z"], text: t("rule3") },
    { d: ["M5 4h14v16H5z", "M9 9h6", "M9 13h6", "M9 17h3"], text: t("rule4") },
  ];

  const kicker = "text-xs font-semibold uppercase tracking-[0.16em] text-leaf";
  const h2 = "mt-3 text-balance text-3xl font-semibold tracking-tight text-navy md:text-[40px] md:leading-[1.12]";

  return (
    <section className="hp-section">
      <div className="mx-auto max-w-[1240px] px-6 md:px-8">
        <Reveal>
          <p className={kicker}>{t("rules_k")}</p>
          <h2 className={`${h2} max-w-2xl`}>{t("rules_h")}</h2>
        </Reveal>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {RULES.map((r, i) => (
            <Reveal key={r.text} delay={i * 80}>
              <div className="h-full rounded-card border border-navy/8 bg-white p-5 transition hover:-translate-y-1 hover:shadow-md">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-leaf-soft text-leaf">
                  <Icon d={r.d} />
                </span>
                <p className="mt-4 text-[15px] font-semibold leading-snug text-navy">{r.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}