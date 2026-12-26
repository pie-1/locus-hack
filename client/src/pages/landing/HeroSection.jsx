import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/ui/Button";
import { useLang } from "../../lib/i18n";

export default function HeroSection() {
  const { t, lang } = useLang();
  const videoRef = useRef(null);

  // Green = "Smart complaint filing", police navy = "Nepal Police".
  // English: line A is the product (green), line B is the police (navy).
  // Nepali:  line A is the police (navy),  line B is the product (green).
  // mixed = uses Nepali as base with English in parentheses
  const colorA = lang !== "en" ? "text-navy" : "text-leaf";
  const colorB = lang !== "en" ? "text-leaf" : "text-navy";

  // Visitors who prefer reduced motion get a still video frame
  useEffect(() => {
    const v = videoRef.current;
    if (v && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) v.pause();
  }, []);

  return (
    <section>
      <div className="hpx-hero">
        <video
          ref={videoRef}
          className="hpx-hero-video"
          src="/videos/bck-video.mp4"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        />
        <div className="hpx-hero-overlay" aria-hidden="true" />

        <div className="relative mx-auto max-w-[1240px] px-6 pb-16 pt-12 text-center md:px-8 md:pt-14">


          <h1
            className="hpx-rise mx-auto mt-6 max-w-4xl text-balance text-[44px] font-bold leading-[1.04] tracking-tight md:text-[78px]"
            style={{ animationDelay: ".15s" }}
          >
            <span className={colorA}>{t("hero_h1_a")}</span>
            <span className={`block ${colorB}`}>{t("hero_h1_b")}</span>
          </h1>

          <p
            className="hpx-rise mx-auto mt-6 max-w-2xl text-[18px] leading-relaxed text-ink-soft/90"
            style={{ animationDelay: ".28s" }}
          >
            {t("hero_sub")}
          </p>

          <div
            className="hpx-rise mt-9 flex flex-wrap items-center justify-center gap-3"
            style={{ animationDelay: ".4s" }}
          >
            <Link to="/citizen">
              <Button size="lg" variant="primary">{t("hero_cta1")}</Button>
            </Link>
            <a href="#how">
              <Button size="lg" variant="outline">{t("hero_cta2")}</Button>
            </a>
          </div>

          <p
            className="hpx-rise mt-6 text-sm text-ink-soft/85"
            style={{ animationDelay: ".5s" }}
          >
            {t("hero_sos_a")}{" "}
            <a
              href="tel:100"
              className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-crimson px-3 py-1 text-xs font-bold text-white transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
            >
              {t("hero_sos_b")}
            </a>{" "}
            <span className="text-xs text-ink-soft/70">{t("hero_sos_c")}</span>
          </p>
        </div>

        <a href="#how" className="hpx-cue" aria-label={t("scroll_cue_aria")}>
          <span>{t("scroll_cue")}</span>
          <span className="bar" />
        </a>
      </div>
    </section>
  );
}