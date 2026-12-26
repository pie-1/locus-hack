import { Link } from "react-router-dom";
import { useLang } from "../../lib/i18n";

const col = "text-sm text-sky-soft/75 transition-colors hover:text-white";

export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="bg-navy text-white">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-6 py-14 md:grid-cols-4 md:px-8">
        <div>
          <div className="flex items-center gap-2.5">
            <img src="/images/logo.png" alt="" className="h-8 w-8 object-contain brightness-0 invert" />
            <p className="font-serif text-2xl font-semibold text-white">Hello Police</p>
          </div>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-sky-soft/70">{t("foot_tag")}</p>
          <p className="mt-5 inline-block rounded-full bg-white/10 px-3 py-1 text-xs text-sky-soft/80">{t("foot_badge")}</p>
        </div>

        <div>
          <p className="text-sm font-semibold text-gold">{t("foot_citizens")}</p>
          <ul className="mt-4 space-y-3">
            <li><Link className={col} to="/citizen">{t("nav_find")}</Link></li>
            <li><Link className={col} to="/public-response">{t("nav_response")}</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-gold">{t("foot_officers")}</p>
          <ul className="mt-4 space-y-3">
            <li><Link className={col} to="/login">{t("nav_login")}</Link></li>
            <li><Link className={col} to="/control">{t("nav_workspace")}</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-gold">{t("foot_emergency")}</p>
          <p className="mt-4 text-3xl font-bold text-gold">100</p>
          <p className="mt-2 text-sm text-sky-soft/70">{t("foot_em_note")}</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1240px] px-6 py-5 text-xs text-sky-soft/55 md:px-8">{t("foot_legal")}</p>
      </div>
    </footer>
  );
}