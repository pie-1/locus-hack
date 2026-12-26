import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Nav from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import Button from "../components/ui/Button";
import StatusPill from "../components/ui/StatusPill";
import { api, currentUser } from "../lib/api";
import { haversineKm } from "../lib/geo";

const leafIcon = L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#0b2559;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25)"></div>`,
});

export default function Profile() {
  const nav = useNavigate();
  const stored = currentUser();
  const [me, setMe] = useState(stored);
  const [cases, setCases] = useState([]);
  const [units, setUnits] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!stored) return nav("/login");
    api.get("/auth/me").then(({ data }) => setMe(data));
    if (stored.role === "citizen") {
      api.get("/cases/mine").then(({ data }) => setCases(data)).catch(() => {});
      api.get("/public/units").then(({ data }) => setUnits(data)).catch(() => {});
    }
  }, [nav, stored]);

  async function grabLocation() {
    if (!navigator.geolocation) return;
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        const loc = { lat: p.coords.latitude, lng: p.coords.longitude, addressLabel: null };
        const { data } = await api.patch("/auth/me", { location: loc });
        setMe(data);
        setBusy(false);
      },
      () => setBusy(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  if (!me) return null;

  const nearby = me.location?.lat
    ? units.map((u) => ({ ...u, dist: haversineKm(me.location, u) })).sort((a, b) => a.dist - b.dist).slice(0, 6)
    : [];

  return (
    <div className="min-h-screen bg-paper">
      <Nav />
      <main className="mx-auto max-w-6xl px-5 py-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-leaf">Profile</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-pine">Hello, {me.name}</h1>
        <p className="mt-1 text-sm text-ink-soft/60">
          {me.role === "citizen" ? `Phone ${me.phone || "—"}` : `${me.rank || "Officer"} · Badge ${me.badgeId || "—"}`}
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-4">
            <section className="rounded-card border border-ink/8 bg-white p-5 shadow-[var(--shadow-card)]">
              <h2 className="text-sm font-semibold text-pine">Location</h2>
              <p className="mt-1 text-xs text-ink-soft/65">
                {me.location?.lat ? `${me.location.lat.toFixed(4)}, ${me.location.lng.toFixed(4)}` : "Not set yet."}
              </p>
              <Button variant="outline" size="sm" className="mt-3" loading={busy} onClick={grabLocation}>
                {me.location?.lat ? "Update location" : "Use my location"}
              </Button>
            </section>

            {me.role === "citizen" && (
              <section className="rounded-card border border-ink/8 bg-white p-5 shadow-[var(--shadow-card)]">
                <h2 className="text-sm font-semibold text-pine">Quick actions</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link to="/citizen"><Button size="sm" variant="primary">Find the right department</Button></Link>
                  <Link to="/citizen/report"><Button size="sm" variant="outline">File a complaint</Button></Link>
                </div>
              </section>
            )}
          </div>

          <div className="space-y-5 lg:col-span-8">
            {me.role === "citizen" && (
              <section className="rounded-card border border-ink/8 bg-white p-5 shadow-[var(--shadow-card)]">
                <h2 className="text-sm font-semibold text-pine">Your cases</h2>
                {cases.length === 0 ? (
                  <p className="mt-3 text-sm text-ink-soft/60">No cases yet. File a complaint to get started.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-ink/6">
                    {cases.map((c) => (
                      <li key={c._id} className="flex items-center justify-between py-3">
                        <div>
                          <p className="font-mono text-xs font-semibold text-pine">{c.caseNo}</p>
                          <p className="mt-1 text-xs text-ink-soft/65">{c.incident?.type || "—"} · {c.incident?.placeText || "unknown place"}</p>
                        </div>
                        <div className="text-right">
                          <StatusPill status={c.status} />
                          {c.trackingToken && (
                            <Link to={`/track?token=${c.trackingToken}`} className="block text-xs text-leaf hover:underline mt-1">
                              Track →
                            </Link>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {me.location?.lat && (
              <section className="overflow-hidden rounded-card border border-ink/8 bg-white shadow-[var(--shadow-card)]">
                <MapContainer center={[me.location.lat, me.location.lng]} zoom={12} style={{ height: 340, width: "100%" }}>
                  <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <CircleMarker center={[me.location.lat, me.location.lng]} radius={8} pathOptions={{ color: "#c99a2e", fillColor: "#c99a2e", fillOpacity: 0.9 }}>
                    <Popup>You are here</Popup>
                  </CircleMarker>
                  {units.map((u) =>
                    u.lat ? (
                      <Marker key={u._id} position={[u.lat, u.lng]} icon={leafIcon}>
                        <Popup>
                          <p className="font-semibold">{u.name}</p>
                          <p className="text-xs">{u.type} · {u.district}</p>
                        </Popup>
                      </Marker>
                    ) : null
                  )}
                </MapContainer>
                {nearby.length > 0 && (
                  <div className="p-5">
                    <h3 className="text-sm font-semibold text-pine">Nearest stations</h3>
                    <ul className="mt-3 divide-y divide-ink/5">
                      {nearby.map((u) => (
                        <li key={u._id} className="flex items-center justify-between py-2.5 text-sm">
                          <span>{u.name} <span className="text-xs text-ink-soft/50">· {u.type}</span></span>
                          <span className="font-mono text-xs text-leaf">{u.dist.toFixed(1)} km</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}