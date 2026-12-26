import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";
import { api, currentUser } from "../lib/api";
import { haversineKm } from "../lib/geo";
import { useLang } from "../lib/i18n";

const pinIcon = L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#0b2559;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25)"></div>`,
});

export default function MapPage() {
  const { lang } = useLang();
  const np = lang === "np";
  const user = currentUser();
  const [units, setUnits] = useState([]);

  useEffect(() => {
    api.get("/public/units").then(({ data }) => setUnits(data || [])).catch(() => setUnits([]));
  }, []);

  const located = useMemo(() => {
    if (!user?.location?.lat) return units;
    return units
      .map((u) => ({ ...u, dist: u.lat != null ? haversineKm(user.location, u) : Infinity }))
      .sort((a, b) => a.dist - b.dist);
  }, [units, user]);

  return (
    <div className="min-h-screen bg-paper">
      <Navbar />
      <main className="mx-auto max-w-[1240px] px-6 py-8 md:px-8">
        <h1 className="text-3xl font-semibold tracking-tight text-navy">{np ? "प्रहरी कार्यालयहरू" : "Police stations"}</h1>
        <p className="mt-1 text-sm text-ink-soft/65">{np ? "नजिकको कार्यालय छान्नुहोस्।" : "Find the nearest office."}</p>

        <div className="mt-6 grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8 overflow-hidden rounded-card border border-navy/8 bg-white shadow-[var(--shadow-card)]">
            <MapContainer center={[27.72, 84.5]} zoom={7} style={{ height: 460, width: "100%" }}>
              <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {user?.location?.lat && (
                <CircleMarker center={[user.location.lat, user.location.lng]} radius={8} pathOptions={{ color: "#c99a2e", fillColor: "#c99a2e", fillOpacity: 0.9 }}>
                  <Popup>{np ? "तपाईं यहाँ" : "You are here"}</Popup>
                </CircleMarker>
              )}
              {located.map((u) => u.lat != null ? (
                <Marker key={u._id} position={[u.lat, u.lng]} icon={pinIcon}>
                  <Popup>
                    <strong>{u.name}</strong><br />
                    {u.type} · {u.district}<br />
                    {u.phone && `☎ ${u.phone}`}
                  </Popup>
                </Marker>
              ) : null)}
            </MapContainer>
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-card border border-navy/8 bg-white p-4 shadow-[var(--shadow-card)] max-h-[460px] overflow-auto">
              <ul className="divide-y divide-navy/5">
                {located.map((u) => (
                  <li key={u._id} className="py-2.5 text-sm">
                    <p className="font-medium text-navy">{u.name}</p>
                    <p className="text-xs text-ink-soft/55">{u.type} · {u.district}</p>
                    {u.dist != null && Number.isFinite(u.dist) && (
                      <p className="text-xs font-semibold text-leaf">{u.dist.toFixed(1)} km</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  );
}