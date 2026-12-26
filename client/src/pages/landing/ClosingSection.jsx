import { Link } from "react-router-dom";
import Reveal from "../../components/ui/Reveal";
import { useLang } from "../../lib/i18n";

export default function ClosingSection() {
  const { t } = useLang();
  return (
    <section className="px-6 pb-20 md:px-8 md:pb-28">
      <Reveal>
        <div className="relative mx-auto max-w-[1100px] overflow-hidden rounded-[28px] bg-navy px-6 py-14 text-center text-white md:px-12 md:py-20">
          <div
            className="pointer-events-none absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-leaf/20 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl"
            aria-hidden="true"
          />
          <p className="relative mx-auto max-w-3xl text-balance text-2xl font-medium leading-relaxed md:text-[32px] md:leading-[1.3]">
            {t("close_p")}
          </p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/citizen"
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-navy transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              {t("close_cta1")}
            </Link>
            <Link
              to="/public-response"
              className="rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:border-white hover:bg-white/10"
            >
              {t("close_cta2")}
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}