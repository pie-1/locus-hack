import { SEVERITY } from "../../lib/constants";

export default function SeverityBadge({ level, showLabel = true }) {
  if (!level) return null;
  const s = SEVERITY[level] || SEVERITY.C;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${s.cls}`}>
      {showLabel ? s.label : level}
    </span>
  );
}