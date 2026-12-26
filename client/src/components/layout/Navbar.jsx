import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import Button from "../ui/Button";
import { useLang } from "../../lib/i18n";

export default function Navbar() {
  const nav = useNavigate();
  const { lang, t, setLang } = useLang();
  const [open, setOpen] = useState(false);

  const token = localStorage.getItem("hp_token");
  const user = (() => {
    try { return JSON.parse(localStorage.getItem("hp_user") || "null"); }
    catch { return null; }
  })();

  function logout() {
    localStorage.removeItem("hp_token");
    localStorage.removeItem("hp_user");
    nav("/login");
  }

  const isCitizen = token && user?.role === "citizen";
  const isPolice = token && user && user.role !== "citizen";
  const isControl = token && (user?.role === "supervisor" || user?.role === "admin");
  const isOfficer = token && (user?.role === "officer" || user?.role === "department" || user?.role === "calltaker");

  const homeFor = isCitizen
    ? "/my-reports"
    : isControl
    ? "/control"
    : "/my-cases";

  const link = "text-[15px] text-ink-soft/80 transition-colors hover:text-leaf";
  const active = ({ isActive }) =>
    `${link} ${isActive ? "!text-navy font-medium" : ""}`;

  return (
    <header className="sticky top-0 z-40 border-b border-navy/6 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between px-6 md:px-8">
        {/* LEFT: logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="Hello Police home">
          <img src="/images/logo.png" alt="" className="h-8 w-8 object-contain" />
          <span className="font-serif text-[21px] font-semibold tracking-tight text-navy">
            Hello Police
          </span>
        </Link>

        {/* CENTER: role-aware nav links */}
        <nav className="hidden items-center justify-center gap-6 md:flex" aria-label="Main">
          {!token && (
            <>
              <NavLink to="/report" className={active}>{t("nav_report")}</NavLink>
              <NavLink to="/map" className={active}>{t("nav_map")}</NavLink>
              <NavLink to="/public-response" className={active}>{t("nav_times")}</NavLink>
            </>
          )}

          {isCitizen && (
            <>
              <NavLink to="/report" className={active}>{t("nav_report")}</NavLink>
              <NavLink to="/my-reports" className={active}>{t("nav_my_reports")}</NavLink>
              <NavLink to="/map" className={active}>{t("nav_map")}</NavLink>
              <NavLink to="/public-response" className={active}>{t("nav_times")}</NavLink>
            </>
          )}

          {isOfficer && (
            <>
              <NavLink to="/my-cases" className={active}>{t("nav_my_cases")}</NavLink>
              <NavLink to="/new" className={active}>{t("nav_new_report")}</NavLink>
              <NavLink to="/map" className={active}>{t("nav_map")}</NavLink>
            </>
          )}

          {isControl && (
            <>
              <NavLink to="/control" className={active}>{t("nav_control")}</NavLink>
              <NavLink to="/my-cases" className={active}>{t("nav_my_cases")}</NavLink>
              <NavLink to="/map" className={active}>{t("nav_map")}</NavLink>
            </>
          )}
        </nav>

        {/* RIGHT: emergency, language, auth/account */}
        <div className="hidden shrink-0 items-center gap-3 md:flex">
          <a
            href="tel:100"
            className="inline-flex items-center gap-1.5 rounded-full bg-crimson px-3 py-1.5 text-xs font-bold text-white transition hover:brightness-110"
          >
            ☎ 100
          </a>

          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "np" : "en")}
            aria-label="Toggle language"
            className="rounded-full border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy hover:bg-sky-soft"
          >
            {lang === "en" ? "नेपाली" : "English"}
          </button>

          {token ? (
            <>
              <Link to={homeFor} className={link}>
                {isCitizen ? t("nav_my_reports") : isControl ? t("nav_control") : t("nav_my_cases")}
              </Link>
              <Button variant="outline" size="sm" onClick={logout}>{t("nav_logout")}</Button>
            </>
          ) : (
            <>
              <Link to="/login" className={link}>{t("nav_login")}</Link>
              <Link to="/register"><Button variant="primary" size="sm">{t("nav_signup")}</Button></Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          className="grid h-10 w-10 place-items-center rounded-full border border-navy/10 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
          aria-expanded={open}
        >
          <span className="block h-0.5 w-4 bg-navy shadow-[0_5px_0_#0b2559,0_-5px_0_#0b2559]" />
        </button>
      </div>

      {open && (
        <div className="border-t border-navy/6 bg-paper px-6 pb-5 md:hidden">
          <div className="flex flex-col gap-4 pt-4">
            <a href="tel:100" className="rounded-full bg-crimson px-3 py-1.5 text-center text-xs font-bold text-white">☎ 100</a>

            {!token && (
              <>
                <Link to="/report" className={link} onClick={() => setOpen(false)}>{t("nav_report")}</Link>
                <Link to="/map" className={link} onClick={() => setOpen(false)}>{t("nav_map")}</Link>
                <Link to="/public-response" className={link} onClick={() => setOpen(false)}>{t("nav_times")}</Link>
                <Link to="/login" className={link} onClick={() => setOpen(false)}>{t("nav_login")}</Link>
                <Link to="/register" className={link} onClick={() => setOpen(false)}>{t("nav_signup")}</Link>
              </>
            )}

            {isCitizen && (
              <>
                <Link to="/report" className={link} onClick={() => setOpen(false)}>{t("nav_report")}</Link>
                <Link to="/my-reports" className={link} onClick={() => setOpen(false)}>{t("nav_my_reports")}</Link>
                <Link to="/map" className={link} onClick={() => setOpen(false)}>{t("nav_map")}</Link>
                <Link to="/public-response" className={link} onClick={() => setOpen(false)}>{t("nav_times")}</Link>
                <button className={`${link} text-left`} onClick={logout}>{t("nav_logout")}</button>
              </>
            )}

            {isOfficer && (
              <>
                <Link to="/my-cases" className={link} onClick={() => setOpen(false)}>{t("nav_my_cases")}</Link>
                <Link to="/new" className={link} onClick={() => setOpen(false)}>{t("nav_new_report")}</Link>
                <Link to="/map" className={link} onClick={() => setOpen(false)}>{t("nav_map")}</Link>
                <button className={`${link} text-left`} onClick={logout}>{t("nav_logout")}</button>
              </>
            )}

            {isControl && (
              <>
                <Link to="/control" className={link} onClick={() => setOpen(false)}>{t("nav_control")}</Link>
                <Link to="/my-cases" className={link} onClick={() => setOpen(false)}>{t("nav_my_cases")}</Link>
                <Link to="/map" className={link} onClick={() => setOpen(false)}>{t("nav_map")}</Link>
                <button className={`${link} text-left`} onClick={logout}>{t("nav_logout")}</button>
              </>
            )}

            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "np" : "en")}
              className="self-start rounded-full border border-navy/15 px-3 py-1.5 text-xs font-semibold text-navy"
            >
              {lang === "en" ? "नेपाली" : "English"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}