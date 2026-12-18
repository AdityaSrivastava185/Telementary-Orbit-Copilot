import type { ProcessedChannel } from "@/lib/data/types";

export type Range = { start: number; end: number };

interface Props {
  channel: ProcessedChannel;
  selected: Range | null;
  onSelect: (r: Range) => void;
}

export function AnomalyList({ channel, selected, onSelect }: Props) {
  const seen = new Set<string>();
  const items = channel.annotationSets
    .flatMap((s) => s.anomalies)
    .filter((a) => {
      const k = `${a.start}-${a.end}`;
      if (seen.has(k)) return false; // same range can appear in two label rows
      seen.add(k);
      return true;
    })
    .sort((a, b) => a.start - b.start);

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">No labeled anomalies in this channel.</p>;
  }

  return (
    <ul className="space-y-2">
      {items.map((a) => {
        const active = selected?.start === a.start && selected?.end === a.end;
        return (
          <li key={`${a.start}-${a.end}`}>
            <button
              onClick={() => onSelect({ start: a.start, end: a.end })}
              aria-pressed={active}
              className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-colors ${
                active
                  ? "border-orange-400/40 bg-orange-500/10 text-muted-foreground"
                  : "border-border/50  text-accent-foreground hover:bg-muted/70 hover:cursor-pointer"
              }`}
            >
              <span className="tabular-nums">
                Steps {a.start.toLocaleString()} – {a.end.toLocaleString()}
              </span>
              <span className="text-sm text-muted-foreground">
                {a.anomalyClass} · {(a.end - a.start + 1).toLocaleString()} steps
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}