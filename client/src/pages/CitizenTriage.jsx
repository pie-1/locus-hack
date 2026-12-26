import { useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Nav from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/ui/Button";
import RightsCard from "../components/ui/RightsCard";
import { api } from "../lib/api";

const redIcon = L.divIcon({
  className: "hp-pin",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0b2559;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25)"></div>`,
});

export default function CitizenTriage() {
  const [text, setText] = useState("");
  const [loc, setLoc] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [showForm, setShowForm] = useState(false);

  function useMyLocation() {
    if (!navigator.geolocation) return setErr("Geolocation is not supported.");
    navigator.geolocation.getCurrentPosition(
      (p) => setLoc({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setErr("Location denied. You can still triage without a map."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function run(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setErr("");
    setBusy(true);
    try {
      const { data } = await api.post("/triage", { text, location: loc });
      setResult(data);
    } catch (e) {
      setErr(e.response?.data?.error || "Triage failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper">
      <Nav />
      <main className="mx-auto max-w-6xl px-5 py-12">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">Citizen help</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight text-ink">Find the right department.</h1>
          <p className="mt-3 text-base leading-relaxed text-ink-soft/70">
            Describe what happened in Nepali or English. We will show the right unit, the legal
            card, and your rights — before you travel anywhere.
          </p>
          <div className="mt-4 rounded-xl border border-crimson/20 bg-crimson-soft px-4 py-3 text-sm text-crimson">
            <strong>Emergency?</strong> Call <a href="tel:100" className="font-bold underline">100</a> directly. Do not wait for this page.
          </div>
        </div>

        <form onSubmit={run} className="mt-8 max-w-2xl space-y-4">
          <textarea
            rows={4}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="उदाहरण: मेरो फेसबुक ह्याक भयो र बैंकबाट पैसा काटियो..."
            className="np w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-[16px] focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
          />
          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={busy} variant="primary">Show where to report</Button>
            <Button type="button" variant="outline" onClick={useMyLocation}>
              {loc ? "Location set ✓" : "Use my location"}
            </Button>
            <Link to="/citizen/report"><Button type="button" variant="ghost">File a complaint →</Button></Link>
          </div>
          {err && <p className="text-sm text-crimson">{err}</p>}
        </form>

        {result && (
          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-5">
              <div className="rounded-card border border-ink/8 bg-white p-6 shadow-[var(--shadow-card)]">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold">Result</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
                  {result.card?.titleNp || result.caseType}
                </h2>
                <p className="mt-0.5 text-sm text-ink-soft/60">{result.card?.titleEn}</p>
                <p className="np mt-3 text-sm text-ink-soft/80">{result.card?.summaryNp}</p>
                {result.reason && (
                  <p className="mt-3 rounded-lg bg-paper-2 px-3 py-2 text-xs text-ink-soft/75">{result.reason}</p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  {result.card?.helpline && (
                    <a href={`tel:${result.card.helpline}`}>
                      <Button size="sm" variant="gold">Call helpline {result.card.helpline}</Button>
                    </a>
                  )}
                  <a href="tel:100">
                    <Button size="sm" variant="danger">Call 100</Button>
                  </a>
                </div>
              </div>

              <div className="rounded-card border border-ink/8 bg-white p-6 shadow-[var(--shadow-card)]">
                <RightsCard card={result.card} />
              </div>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <div className="overflow-hidden rounded-card border border-ink/8 bg-white shadow-[var(--shadow-card)]">
                <MapContainer
                  center={loc ? [loc.lat, loc.lng] : [27.70, 84.50]}
                  zoom={loc ? 12 : 7}
                  style={{ height: 400, width: "100%" }}
                >
                  <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {loc && <CircleMarker center={[loc.lat, loc.lng]} radius={8} pathOptions={{ color: "#c99a2e", fillColor: "#c99a2e", fillOpacity: 0.9 }}><Popup>You are here</Popup></CircleMarker>}
                  {(result.units || []).map((u) =>
                    u.lat ? (
                      <Marker key={u._id} position={[u.lat, u.lng]} icon={redIcon}>
                        <Popup>
                          <div className="min-w-[200px]">
                            <p className="font-semibold text-ink">{u.name}</p>
                            <p className="text-xs text-ink-soft/60">{u.type} · {u.district}</p>
                            {u.phone && <p className="mt-1 text-xs">Phone: {u.phone}</p>}
                            {u.distanceKm != null && <p className="mt-1 text-xs font-medium text-gold">{u.distanceKm.toFixed(1)} km away</p>}
                          </div>
                        </Popup>
                      </Marker>
                    ) : null
                  )}
                </MapContainer>
              </div>

              <div className="rounded-card border border-ink/8 bg-white p-5 shadow-[var(--shadow-card)]">
                <h3 className="text-sm font-semibold text-ink">Nearest correct units</h3>
                <ul className="mt-3 divide-y divide-ink/5">
                  {(result.units || []).map((u) => (
                    <li key={u._id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="text-sm font-medium text-ink">{u.name}</p>
                        <p className="text-xs text-ink-soft/55">{u.type} · {u.district}</p>
                      </div>
                      <div className="text-right">
                        {u.distanceKm != null && <p className="text-xs font-semibold text-gold">{u.distanceKm.toFixed(1)} km</p>}
                        {u.phone && <a href={`tel:${u.phone}`} className="text-xs text-ink hover:text-gold">{u.phone}</a>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}