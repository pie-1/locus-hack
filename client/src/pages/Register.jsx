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

const ROLES = [
  { key: "citizen", label: "Citizen", hint: "Track your reports and find the right office." },
  { key: "officer", label: "Officer", hint: "Register with your police email and serial number." },
  { key: "department", label: "Department", hint: "Register a police office so citizens can find it." },
];

const DEPT_TYPES = [
  { v: "station", l: "Police office (ward / area)" },
  { v: "cyber_bureau", l: "Cyber Bureau" },
];

export default function Register() {
  const nav = useNavigate();
  const { t, lang } = useLang();
  const np = lang === "np";

  const [role, setRole] = useState("citizen");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [badgeId, setBadgeId] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [departmentType, setDepartmentType] = useState("station");
  const [district, setDistrict] = useState("");
  const [addressLabel, setAddressLabel] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const currentRole = ROLES.find((r) => r.key === role);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (password.length < 6) return setErr(np ? "पासवर्ड कम्तीमा ६ अक्षर।" : "Password must be at least 6 characters.");
    setBusy(true);
    try {
      const payload =
        role === "citizen"
          ? { name, phone, email: email || undefined, password, role: "citizen" }
          : role === "officer"
          ? { name, email, badgeId, password, role: "officer" }
          : {
              name: departmentName || name,
              email,
              phone,
              password,
              role: "department",
              departmentName: departmentName || name,
              departmentType,
              district,
              addressLabel,
              location: loc
                ? { lat: loc.lat, lng: loc.lng, addressLabel }
                : addressLabel
                ? { addressLabel }
                : undefined,
                        };

      const { data } = await api.post("/auth/register", payload);
      localStorage.setItem("hp_token", data.token);
      localStorage.setItem("hp_user", JSON.stringify(data.user));
      nav(data.user.role === "citizen" ? "/my-reports" : "/my-cases");
    } catch (e) {
      setErr(e.response?.data?.error || (np ? "दर्ता असफल।" : "Registration failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-lg px-6 py-14 md:px-8 md:py-20">
        <div className="rounded-card border border-navy/8 bg-white p-7 shadow-[var(--shadow-card)]">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-leaf">{np ? "दर्ता" : "Register"}</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-navy">{np ? "नयाँ खाता" : "Create account"}</h1>
          <p className="mt-1 text-sm text-ink-soft/65">{currentRole.hint}</p>

          <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-xl border border-navy/10 bg-paper p-1 text-xs font-semibold">
            {ROLES.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => { setRole(r.key); setErr(""); }}
                className={`rounded-lg px-2 py-2 transition ${
                  role === r.key ? "bg-navy text-white" : "text-ink-soft/70 hover:text-navy"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-6 space-y-4">
            {role === "department" ? (
              <>
                <Field label={np ? "कार्यालयको नाम" : "Office name"} value={departmentName} onChange={setDepartmentName} placeholder="Tokha Police Station" required />
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink-soft">{np ? "प्रकार" : "Type"}</label>
                  <select
                    value={departmentType}
                    onChange={(e) => setDepartmentType(e.target.value)}
                    className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm"
                  >
                    {DEPT_TYPES.map((d) => <option key={d.v} value={d.v}>{d.l}</option>)}
                  </select>
                </div>
                <Field label={np ? "जिल्ला" : "District"} value={district} onChange={setDistrict} placeholder="Kathmandu" required />
                <Field label={np ? "ठेगाना" : "Address"} value={addressLabel} onChange={setAddressLabel} placeholder="Tokha, Kathmandu" required />
              </>
            ) : (
              <Field label={np ? "पूरा नाम" : "Full name"} value={name} onChange={setName} placeholder={role === "officer" ? "Test Officer" : "Test Citizen"} required />
            )}

            {role !== "citizen" && (
              <Field label={np ? "इमेल" : "Email"} type="email" value={email} onChange={setEmail} placeholder={role === "department" ? "tokha.station@nepalipolice.gov.np" : "testofficer@gmail.com"} required />
            )}

            {(role === "citizen" || role === "department") && (
              <Field label={np ? "फोन नम्बर" : "Phone number"} type="tel" value={phone} onChange={setPhone} placeholder="9866720186" required />
            )}

            {role === "officer" && (
              <Field label={np ? "सिरियल नम्बर" : "Serial number"} value={badgeId} onChange={setBadgeId} placeholder="0011" required />
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink-soft">{np ? "पासवर्ड" : "Password"}</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={6}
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
              <p className="mt-1 text-[11px] text-ink-soft/55">{np ? "कम्तीमा ६ अक्षर।" : "At least 6 characters."}</p>
            </div>

            {err && <p className="rounded-md bg-crimson-soft px-3 py-2 text-sm text-crimson">{err}</p>}

            <Button type="submit" loading={busy} className="w-full" size="lg">
              {np ? "खाता बनाउनुहोस्" : "Create account"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-ink-soft/65">
            {np ? "पहिले नै दर्ता?" : "Already registered?"}{" "}
            <Link to="/login" className="font-medium text-navy hover:text-leaf">{t("nav_login")}</Link>
          </p>
        </div>
      </main>
    </div>
  );
}

function Field({ label, value, onChange, placeholder, type = "text", required }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-ink-soft">{label}</label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-navy/15 bg-white px-3 py-2.5 text-sm focus:border-leaf focus:outline-none focus:ring-2 focus:ring-leaf/20"
      />
    </div>
  );
}