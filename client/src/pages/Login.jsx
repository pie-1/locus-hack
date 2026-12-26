import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Button from "../components/ui/Button";
import { api } from "../lib/api";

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
  { key: "citizen", label: "Citizen", field: "phone", placeholder: "98XXXXXXXX", hint: "Sign in with your phone number." },
  { key: "police", label: "Police officer", field: "email", placeholder: "officer@nepalpolice.gov.np", hint: "Sign in with your official email." },
  { key: "department", label: "Department", field: "email", placeholder: "station@nepalpolice.gov.np", hint: "Sign in with the station email." },
];

export default function Login() {
  const nav = useNavigate();
  const [audience, setAudience] = useState("citizen");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const current = AUDIENCES.find((a) => a.key === audience);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/login", { identifier, password });
      localStorage.setItem("hp_token", data.token);
      localStorage.setItem("hp_user", JSON.stringify(data.user));
      if (data.user.role === "citizen") nav("/profile");
      else if (data.user.role === "calltaker") nav("/calltaker");
      else if (data.user.role === "department") nav("/control");
      else nav("/control");
    } catch (e) {
      setErr(e.response?.data?.error || "Invalid credentials.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-md px-6 py-14 md:px-8 md:py-20">
        <div className="rounded-card border border-navy/8 bg-white p-7 shadow-[var(--shadow-card)]">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">Sign in</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-navy">Welcome back</h1>
          <p className="mt-1 text-sm text-ink-soft/65">
            {current.hint}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-xl border border-navy/10 bg-paper p-1 text-xs font-semibold">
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
                {audience === "citizen" ? "Phone number" : "Email"}
              </label>
              <input
                required
                type={audience === "citizen" ? "tel" : "email"}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={current.placeholder}
                className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-soft">Password</label>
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

            <Button type="submit" loading={busy} className="w-full" size="lg">Sign in</Button>
          </form>

          <p className="mt-5 text-center text-sm text-ink-soft/65">
            No account yet?{" "}
            <Link to="/register" className="font-medium text-navy hover:text-leaf">Create one</Link>
          </p>
        </div>

        <div className="mt-6 text-center text-xs text-ink-soft/60">
          Emergency? <a href="tel:100" className="font-semibold text-crimson underline">Call 100</a> — no login needed.
        </div>
      </main>
    </div>
  );
}