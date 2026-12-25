const MAP = {
  Draft: { c: "bg-navy/8 text-navy", icon: "✏" },
  WaitingForOfficer: { c: "bg-sky-100 text-navy", icon: "◷" },
  InReview: { c: "bg-sky-100 text-navy", icon: "◉" },
  Approved: { c: "bg-gold-100 text-navy", icon: "✓" },
  Sent: { c: "bg-navy/8 text-navy", icon: "➤" },
  Acknowledged: { c: "bg-gold-100 text-navy", icon: "✓✓" },
  Assigned: { c: "bg-navy/8 text-navy", icon: "◉" },
  Overdue: { c: "bg-crimson-100 text-crimson", icon: "!" },
  Escalated: { c: "bg-crimson text-white", icon: "▲" },
  Closed: { c: "bg-navy/8 text-navy", icon: "✓" },
};

export default function StatusPill({ status, className = "" }) {
  const s = MAP[status] || MAP.Draft;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${s.c} ${className}`}
    >
      <span aria-hidden>{s.icon}</span>
      {status}
    </span>
  );
}