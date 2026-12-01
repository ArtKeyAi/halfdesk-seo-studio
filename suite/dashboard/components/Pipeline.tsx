import { StatusDot, type StatusTone } from '@dashagent/dashboard';

export interface Stage {
  id: string;
  label: string;
  count: number;
  tone?: StatusTone;
}

/**
 * A pipeline as one row of stages with their counts, each a toggle that filters the list below it. Selected reads as
 * the active sidebar item: the emphasis fill, no hue.
 */
export function Pipeline({ stages, selected, onSelect, label }: { stages: Stage[]; selected: string | null; onSelect: (id: string | null) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-3 gap-2 md:grid-cols-6">
      {stages.map((stage) => {
        const active = selected === stage.id;
        return (
          <button
            key={stage.id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelect(active ? null : stage.id)}
            className={`flex min-w-0 flex-col items-start gap-1 rounded-md border px-3 py-2 text-left transition-colors duration-120 ease-out ${active ? 'border-border-strong bg-bg-emphasis' : 'border-border bg-bg hover:bg-bg-muted'}`}
          >
            <span className="inline-flex items-center gap-2 text-label text-fg-secondary">
              {stage.tone && stage.count > 0 && <StatusDot tone={stage.tone} />}
              <span className="truncate">{stage.label}</span>
            </span>
            <span className="text-title-sm tabular-nums text-fg">{stage.count.toLocaleString('en-US')}</span>
          </button>
        );
      })}
    </div>
  );
}
