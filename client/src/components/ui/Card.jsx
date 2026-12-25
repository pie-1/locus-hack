export default function Card({ title, caption, action, children, className = "", padded = true }) {
  return (
    <section className={`rounded-card bg-white shadow-[var(--shadow-soft)] border border-navy/5 ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-navy/5 px-5 py-3">
          <div className="flex items-baseline gap-2 min-w-0">
            {title && <h3 className="text-sm font-semibold text-navy truncate">{title}</h3>}
            {caption && <span className="text-[11px] text-slate-ink/45 shrink-0">{caption}</span>}
          </div>
          {action}
        </header>
      )}
      <div className={padded ? "p-5" : ""}>{children}</div>
    </section>
  );
}