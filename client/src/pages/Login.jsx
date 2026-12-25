import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Nav from "../components/layout/Nav";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { api } from "../lib/api";

const DEMO = [
  { label: "Call-taker", email: "calltaker@hp.local" },
  { label: "Officer", email: "officer@hp.local" },
  { label: "Supervisor", email: "supervisor@hp.local" },
];

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("officer@hp.local");
  const [password, setPassword] = useState("pass1234");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("hp_token", data.token);
      localStorage.setItem("hp_user", JSON.stringify(data.user));
      const role = data.user.role;
      if (role === "calltaker") nav("/calltaker");
      else if (role === "supervisor") nav("/supervisor");
      else nav("/inbox");
    } catch (e) {
      setErr(e.response?.data?.error || "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <Nav />
      <main className="mx-auto max-w-md px-5 py-16">
        <Card title="Officer sign in" caption="demo accounts below">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-ink">
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm text-slate-ink transition focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-ink">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm text-slate-ink transition focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/30"
              />
            </div>

            {err && (
              <p role="alert" className="rounded-md bg-crimson-100 px-3 py-2 text-sm text-crimson">
                {err}
              </p>
            )}

            <Button type="submit" loading={busy} className="w-full" size="lg">
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <div className="mt-5 border-t border-navy/5 pt-4">
            <p className="text-xs text-slate-ink/55">
              Demo accounts · password <code className="rounded bg-navy/5 px-1 py-0.5 text-[11px]">pass1234</code>
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {DEMO.map((d) => (
                <button
                  key={d.email}
                  type="button"
                  onClick={() => setEmail(d.email)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    email === d.email
                      ? "border-gold bg-gold-100 text-navy"
                      : "border-navy/10 text-slate-ink/70 hover:border-navy/25 hover:text-navy"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <p className="mt-5 text-center text-xs text-slate-ink/50">
          New here? <span className="font-medium text-navy">Citizens file without an account</span> —{" "}
          <a href="/citizen" className="font-medium text-navy hover:text-gold transition-colors">
            report a complaint
          </a>
        </p>
      </main>
    </div>
  );
}