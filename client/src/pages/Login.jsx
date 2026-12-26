import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import { api } from "../lib/api";
import { useLang } from "../lib/i18n";

function Eye({ open }) {
  return open ? (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 3l18 18M10.6 10.6A3 3 0 0012 15a3 3 0 002.4-1.2M6.7 6.7C4.2 8.2 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.4 4.5-1M17.3 17.3C19.8 15.8 22 12 22 12s-3.6-7-10-7c-1.2 0-2.3.2-3.3.6" />
    </svg>
  );
}

const AUDIENCES = [
  { key: "citizen", label: "Citizen", field: "phoneOrEmail", placeholder: "9866720186 or test1@gmail.com", hint: "Sign in with your phone or email." },
  { key: "officer", label: "Officer", field: "email", placeholder: "testofficer@gmail.com", hint: "Sign in with your police email." },
  { key: "department", label: "Department", field: "email", placeholder: "tokha.station@nepalipolice.gov.np", hint: "Sign in with the station email." },
  { key: "admin", label: "Admin", field: "email", placeholder: "Admin@gmail.com", hint: "Control room access." },
];

const DEMO = {
  citizen: { id: "9866720186", pw: "Test1@07s" },
  officer: { id: "testofficer@gmail.com", pw: "Testofficer1@07s" },
  department: { id: "tokha.station@nepalipolice.gov.np", pw: "Department1@07s" },
  admin: { id: "Admin@gmail.com", pw: "Admin@07s" },
};

export default function Login() {
  const nav = useNavigate();
  const { t, lang } = useLang();
  const np = lang === "np";

  const [audience, setAudience] = useState("citizen");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const current = AUDIENCES.find((a) => a.key === audience);

  function fillDemo(key) {
    const d = DEMO[key];
    setAudience(key);
    setIdentifier(d.id);
    setPassword(d.pw);
    setErr("");
  }

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/login", { identifier, password });
      localStorage.setItem("hp_token", data.token);
      localStorage.setItem("hp_user", JSON.stringify(data.user));
      const role = data.user.role;
      if (role === "citizen") nav("/my-reports");
      else if (role === "supervisor" || role === "admin") nav("/control");
      else if (role === "department") nav("/my-cases");
      else nav("/my-cases");
    } catch (e) {
      setErr(e.response?.data?.error || (np ? "गलत विवरण।" : "Invalid credentials."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-md px-6 py-14 md:px-8 md:py-20">
        <div className="rounded-card border border-navy/8 bg-white p-7 shadow-[var(--shadow-card)]">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{t("nav_login")}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-navy">
            {np ? "स्वागत छ" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-ink-soft/65">{current.hint}</p>

          <div className="mt-6 grid grid-cols-4 gap-1.5 rounded-xl border border-navy/10 bg-paper p-1 text-xs font-semibold">
            {AUDIENCES.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={() => { setAudience(a.key); setIdentifier(""); setErr(""); }}
                className={`rounded-lg px-2 py-2 transition ${
                  audience === a.key ? "bg-navy text-white" : "text-ink-soft/70 hover:text-navy"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-soft">
                {audience === "citizen" ? (np ? "फोन वा इमेल" : "Phone or email") : (np ? "इमेल" : "Email")}
              </label>
              <input
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={current.placeholder}
                className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-soft">{np ? "पासवर्ड" : "Password"}</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 pr-11 text-sm focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft/50 hover:text-navy"
                >
                  <Eye open={showPw} />
                </button>
              </div>
            </div>

            {err && <p className="rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{err}</p>}

            <Button type="submit" loading={busy} className="w-full" size="lg">
              {t("nav_login")}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-ink-soft/65">
            {np ? "खाता छैन?" : "No account yet?"}{" "}
            <Link to="/register" className="font-medium text-navy hover:text-leaf">{t("nav_signup")}</Link>
          </p>
        </div>

        <div className="mt-6 rounded-card border border-navy/8 bg-white p-4 shadow-[var(--shadow-card)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-soft/55">
            {np ? "डेमो खाताहरू (क्लिक गर्दा भरिन्छ)" : "Demo accounts (click to fill)"}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {AUDIENCES.map((a) => (
              <button
                key={a.key}
                type="button"
                onClick={() => fillDemo(a.key)}
                className="rounded-lg border border-navy/10 px-3 py-2 text-left text-xs hover:border-gold hover:bg-paper"
              >
                <span className="block font-semibold text-navy">{a.label}</span>
                <span className="block truncate text-[11px] text-ink-soft/60">{DEMO[a.key].id}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 text-center text-xs text-ink-soft/60">
          {np ? "आपत्काल?" : "Emergency?"}{" "}
          <a href="tel:100" className="font-semibold text-crimson underline">100</a>
        </div>
      </main>
    </div>
  );
}