import Button from "../ui/Button";

export default function ProvenanceForm({ fields = [], editing, draftVal, setDraftVal, onEditStart, onEditCancel, onEditSave, onSeek, busy }) {
  return (
    <ul className="divide-y divide-ink/6">
      {fields.map((f) => {
        const isEditing = editing === f.key;
        return (
          <li key={f.key} className="py-3.5">
            <div className="flex items-start justify-between gap-4">
              <button
                onClick={() => onSeek(f)}
                className={`flex-1 rounded-lg px-3 -mx-3 py-1.5 text-left transition-colors ${
                  f.needsConfirmation ? "bg-amber-soft/70 hover:bg-amber-soft" : "hover:bg-paper-2"
                }`}
                title={f.audioStart != null ? `Audio ${f.audioStart.toFixed(1)}–${f.audioEnd.toFixed(1)}s` : "No audio span"}
              >
                <div className="text-[11px] uppercase tracking-wider text-ink-soft/45">{f.key}</div>
                {isEditing ? (
                  <input
                    autoFocus
                    value={draftVal}
                    onChange={(e) => setDraftVal(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-ink/15 bg-white px-2.5 py-1.5 text-sm np focus:outline-none focus:ring-2 focus:ring-gold/35"
                  />
                ) : (
                  <div className="np mt-0.5 text-[16px] font-medium text-ink break-words">{String(f.value ?? "—")}</div>
                )}
              </button>
              <div className="flex shrink-0 gap-2 pt-1">
                {isEditing ? (
                  <>
                    <Button size="sm" loading={busy} onClick={onEditSave}>Save</Button>
                    <Button size="sm" variant="ghost" onClick={onEditCancel}>Cancel</Button>
                  </>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => onEditStart(f)}>Edit</Button>
                )}
              </div>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[11px] text-ink-soft/50 pl-0">
              {f.audioStart != null && <span className="font-mono">{f.audioStart.toFixed(1)}s–{f.audioEnd.toFixed(1)}s</span>}
              {f.confidence != null && <span>conf {(f.confidence * 100).toFixed(0)}%</span>}
              {f.needsConfirmation && <span className="font-semibold text-amber">needs confirmation</span>}
              {f.corrections?.length > 0 && <span>{f.corrections.length} edit(s)</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}