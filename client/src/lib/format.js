export function timeAgo(iso) {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

export function clockRingColor(msLeft) {
  if (msLeft <= 0) return "crimson";
  if (msLeft < 8000) return "crimson";
  return "navy";
}