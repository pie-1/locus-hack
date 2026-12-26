import { useEffect, useRef, useState } from "react";

const NAVY = "#0b2559";
const SKY = "#a9c7e8";
const GOLD = "#c99a2e";
const LEAF = "#0a7a43";
const PINE = "#0f3d2e";

export default function NepalStreetDiorama() {
  const ref = useRef(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      el.classList.add("in-view", "entered", "alive");
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        el.classList.add("in-view", "entered");
        setTimeout(() => el.classList.add("alive"), 1400);
      } else el.classList.remove("in-view");
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="hp-diorama relative w-full bg-paper">
      <button
        type="button"
        onClick={() => { const n = !paused; setPaused(n); ref.current?.classList.toggle("paused", n); }}
        aria-label={paused ? "Play animation" : "Pause animation"}
        aria-pressed={paused}
        className="absolute right-5 top-3 z-10 grid h-8 w-8 place-items-center rounded-full border border-navy/10 bg-white text-navy shadow-sm hover:bg-sky-soft"
      >
        {paused ? (
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor"><path d="M4 2.5v11l9-5.5z" /></svg>
        ) : (
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor">
            <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
            <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
          </svg>
        )}
      </button>

      <svg ref={ref} viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax meet" className="town" role="img" aria-label="Nepali street: a citizen reports, the case moves to the police station, and a clock starts">
        {/* Birds */}
        <g className="drift" stroke={NAVY} strokeWidth="1.3" fill="none" opacity=".55">
          <path d="M1040 44 q8 -6 16 0 q8 -6 16 0" />
          <path d="M1082 60 q6 -5 12 0 q6 -5 12 0" />
        </g>

        {/* Left buildings */}
        <g className="trace rise" style={{ "--len": 700 }} stroke={NAVY} strokeWidth="1.6" fill="#fff" strokeLinejoin="round">
          <path d="M40 226 L56 132 M96 226 L80 132 M58 166 H82" fill="none" />
          <rect x="42" y="112" width="48" height="22" rx="5" />
          <rect x="116" y="138" width="90" height="88" rx="3" />
          <rect x="224" y="114" width="100" height="112" rx="3" />
        </g>
        <g className="rise" stroke={NAVY} strokeWidth="1.3" fill="none">
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect key={`${r}-${c}`} x={128 + c * 26} y={150 + r * 24} width="14" height="15" rx="2" />
            ))
          )}
        </g>
        <g className="rise" style={{ "--start": "220ms" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <path key={i} d={`M${238 + i * 16} 186 h16 l-3 14 h-16 z`} fill={i % 2 ? "#fff" : LEAF} stroke={NAVY} strokeWidth="1.2" />
          ))}
        </g>

        {/* Tree left */}
        <g className="sway" style={{ "--lag": "0s" }} transform="translate(372 216) scale(.8)">
          <rect x="-4" y="-10" width="8" height="22" fill={PINE} />
          <circle cx="0" cy="-34" r="30" fill={LEAF} />
          <circle cx="-22" cy="-16" r="18" fill={LEAF} />
          <circle cx="22" cy="-16" r="18" fill={LEAF} />
        </g>

        {/* Citizen + speech */}
        <g className="rise" style={{ "--start": "320ms" }} transform="translate(448 226) scale(.86)" stroke={NAVY} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="0" cy="-50" r="7" fill="#fff" />
          <path d="M0 -43 V-18 M0 -18 L-8 0 M0 -18 L8 0 M0 -38 L10 -44 L12 -54" />
          <rect x="9" y="-62" width="6" height="10" rx="1.5" fill={GOLD} stroke="none" />
        </g>
        <g className="rise" style={{ "--start": "380ms" }} transform="translate(402 96) scale(.86)">
          <rect x="0" y="0" width="102" height="38" rx="10" fill="#fff" stroke={NAVY} strokeWidth="1.5" />
          <path d="M64 38 L72 50 L80 38" fill="#fff" stroke={NAVY} strokeWidth="1.5" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} className="bar" x={14 + i * 11} y={10} width="4" height="18" rx="2" fill={GOLD} style={{ "--lag": `${i * 0.13}s` }} />
          ))}
        </g>

        {/* Case path + pill */}
        <path className="trace" style={{ "--len": 170, "--start": "460ms" }} d="M472 204 H612" stroke={GOLD} strokeWidth="2" fill="none" />
        <g className="travel">
          <rect x="474" y="191" width="68" height="21" rx="10.5" fill={NAVY} />
          <text x="508" y="205" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff" fontFamily="Inter, sans-serif">HP-2026</text>
        </g>

        {/* Station */}
        <g className="trace rise" style={{ "--len": 800, "--start": "540ms" }} stroke={NAVY} strokeWidth="1.9" fill="#fff" strokeLinejoin="round">
          <rect x="612" y="104" width="216" height="122" rx="4" />
          <rect x="612" y="104" width="216" height="22" rx="4" fill={SKY} />
          <rect x="690" y="76" width="60" height="28" rx="4" />
          <path d="M720 76 V54" fill="none" />
          <rect x="628" y="140" width="44" height="34" rx="2" />
          <rect x="768" y="140" width="44" height="34" rx="2" />
          <rect x="692" y="170" width="54" height="56" rx="3" />
        </g>
        <circle className="beacon" cx="720" cy="48" r="5.5" fill={GOLD} />
        <text x="720" y="119" textAnchor="middle" fontSize="11" fontWeight="700" fill={NAVY} fontFamily="Noto Sans Devanagari, sans-serif">प्रहरी कार्यालय</text>

        {/* Clock ring */}
        <g className="rise" style={{ "--start": "720ms" }} transform="translate(868 140) scale(.9)">
          <circle r="20" fill="#fff" stroke="#e2e5eb" strokeWidth="4.5" />
          <circle className="count" r="20" fill="none" stroke={GOLD} strokeWidth="4.5" strokeLinecap="round" transform="rotate(-90)" />
          <text y="4" textAnchor="middle" fontSize="10" fontWeight="700" fill={NAVY} fontFamily="Inter, sans-serif">60m</text>
        </g>

        {/* Right buildings + tower */}
        <g className="trace rise" style={{ "--len": 720, "--start": "780ms" }} stroke={NAVY} strokeWidth="1.6" fill="#fff" strokeLinejoin="round">
          <rect x="916" y="126" width="82" height="100" rx="3" />
          <rect x="936" y="76" width="42" height="50" rx="3" />
          <path d="M936 76 L957 54 L978 76 Z" />
          <circle cx="957" cy="94" r="10" />
          <path d="M957 94 V88 M957 94 L961 96" fill="none" />
          <rect x="1012" y="146" width="80" height="80" rx="3" />
          <rect x="1108" y="112" width="96" height="114" rx="3" />
        </g>
        <g className="sway" style={{ "--lag": "1.1s" }} transform="translate(1224 216) scale(.72)">
          <rect x="-4" y="-10" width="8" height="22" fill={PINE} />
          <circle cx="0" cy="-34" r="30" fill={LEAF} />
          <circle cx="-22" cy="-16" r="18" fill={LEAF} />
          <circle cx="22" cy="-16" r="18" fill={LEAF} />
        </g>

        {/* Ground */}
        <line className="trace" style={{ "--len": 1600 }} x1="0" y1="226" x2="1440" y2="226" stroke={NAVY} strokeWidth="2" />
        <line x1="0" y1="232" x2="1440" y2="232" stroke={NAVY} strokeWidth="1" opacity=".28" />

        {/* Bicycle */}
        <g className="ride">
          <g transform="translate(0 198)" stroke={NAVY} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <circle className="wheel" cx="12" cy="22" r="9" />
            <circle className="wheel" cx="48" cy="22" r="9" />
            <path d="M12 22 L26 6 L40 22 Z M26 6 L48 22 M22 2 H31 M43 2 H48" />
            <circle cx="31" cy="-5" r="4.5" fill="#fff" />
          </g>
        </g>
      </svg>
    </div>
  );
}