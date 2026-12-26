export default function RightsCard({ card }) {
  if (!card) return null;
  return (
    <div className="space-y-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-gold">Your rights</p>
        <ul className="mt-2 space-y-1.5">
          {(card.rights || []).map((r, i) => (
            <li key={i} className="flex gap-2 text-sm text-ink np">
              <span className="text-gold font-bold">✓</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </div>

      {(card.whatPoliceCannotDo || []).length > 0 && (
        <div className="rounded-xl bg-amber-soft/70 border border-amber/15 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber">Police cannot</p>
          <ul className="mt-2 space-y-1.5">
            {card.whatPoliceCannotDo.map((r, i) => (
              <li key={i} className="flex gap-2 text-sm text-ink np">
                <span className="text-crimson font-bold">×</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(card.constitutionalRefs || []).length > 0 && (
        <p className="text-[11px] text-ink-soft/60">
          Legal basis: {card.constitutionalRefs.join(" · ")} — {card.actName}
        </p>
      )}

      {(card.complaintIfViolated || []).length > 0 && (
        <p className="text-xs text-ink-soft/70">
          If violated: <span className="font-medium text-ink">{card.complaintIfViolated.join(" · ")}</span>
        </p>
      )}

      <p className="text-[11px] text-ink-soft/50 border-t border-ink/5 pt-2">{card.disclaimer}</p>
    </div>
  );
}