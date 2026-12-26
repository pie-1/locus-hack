export const SEVERITY = {
  A: { label: "A · Emergency", desc: "Immediate dispatch", cls: "bg-crimson-soft text-crimson border-crimson/20" },
  B: { label: "B · Intermediate", desc: "Officer review", cls: "bg-sky-soft text-ink border-sky/60" },
  C: { label: "C · Follow-up", desc: "Queue / callback", cls: "bg-paper-2 text-ink-soft border-ink/10" },
  S: { label: "S · Suspected", desc: "Verify before dispatch", cls: "bg-amber-soft text-amber border-amber/20" },
};

export const STATUS_META = {
  Draft: { icon: "✏", tone: "text-ink-soft bg-paper-2" },
  WaitingForOfficer: { icon: "◷", tone: "text-ink bg-sky-soft" },
  InReview: { icon: "◉", tone: "text-ink bg-sky-soft" },
  Approved: { icon: "✓", tone: "text-ink bg-gold-soft" },
  Sent: { icon: "➤", tone: "text-ink bg-paper-2" },
  Acknowledged: { icon: "✓✓", tone: "text-ink bg-gold-soft" },
  Assigned: { icon: "●", tone: "text-ink bg-sky-soft" },
  Overdue: { icon: "!", tone: "text-crimson bg-crimson-soft" },
  Escalated: { icon: "▲", tone: "text-white bg-crimson" },
  Closed: { icon: "✓", tone: "text-ink-soft bg-paper-2" },
};