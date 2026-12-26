import { STATUS_META } from "../../lib/constants";

export default function StatusPill({ status }) {
  const m = STATUS_META[status] || STATUS_META.Draft;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${m.tone}`}>
      <span aria-hidden>{m.icon}</span>
      {status}
    </span>
  );
}