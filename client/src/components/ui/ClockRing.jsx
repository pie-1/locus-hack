import { useEffect, useState } from "react";

export default function ClockRing({ dueAt, windowMs = 60000, size = 52 }) {
  const [left, setLeft] = useState(() => new Date(dueAt).getTime() - Date.now());
  useEffect(() => {
    const t = setInterval(() => setLeft(new Date(dueAt).getTime() - Date.now()), 500);
    return () => clearInterval(t);
  }, [dueAt]);

  const pct = Math.max(0, Math.min(1, left / windowMs));
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const urgent = left <= 0 || left < windowMs * 0.35;
  const color = urgent ? "#b91c1c" : "#0b2559";

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e2e5eb" strokeWidth="4" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: "stroke-dashoffset 0.5s linear, stroke 0.3s" }}
        />
      </svg>
      <span className="absolute text-[10px] font-bold tabular-nums" style={{ color }}>
        {left <= 0 ? "!" : `${Math.ceil(left / 1000)}s`}
      </span>
    </div>
  );
}