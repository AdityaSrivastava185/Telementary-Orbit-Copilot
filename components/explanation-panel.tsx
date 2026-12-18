import type { Explanation } from "@/lib/llm/explanation-schema";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; data: Explanation }
  | { status: "error"; message: string };

export function ExplanationPanel({ state, onRetry }: { state: State; onRetry: () => void }) {
  return (
    <section
      aria-live="polite"
      className="rounded-xl border border-border/30  bg-card p-5"
    >
      <h3 className="text-sm font-medium text-muted-accent-foreground">Explanation</h3>

      {state.status === "idle" && (
        <p className="mt-3 text-sm text-muted-foreground">Select an anomaly to see a plain-English explanation.</p>
      )}

      {state.status === "loading" && (
        <div className="mt-4 space-y-2" role="status">
          <div className="h-3 w-full animate-pulse rounded bg-muted-foreground" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-muted-foreground" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-muted-foreground" />
        </div>
      )}

      {state.status === "error" && (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-red-300">{state.message}</p>
          <button onClick={onRetry} className="rounded-md border border-white/10 px-3 py-1.5 text-xs muted-foreground hover:bg-muted-foreground/5">
            Try again
          </button>
        </div>
      )}

      {state.status === "done" && (
        <div className="mt-3 space-y-4 text-sm text-accent-foreground">
          <p>{state.data.summary}</p>
          <div>
            <p className="text-sm uppercase tracking-wider text-accent-foreground">Compared to nearby data</p>
            <p className="mt-1">{state.data.comparedToNormal}</p>
          </div>
          <div>
            <p className="text-sm uppercase tracking-wider text-muted-foreground">
              Estimated severity: {state.data.severity.level}
            </p>
            <p className="mt-1">{state.data.severity.reason}</p>
          </div>
          <div>
            <p className="text-sm uppercase tracking-wider text-muted-foreground">Possible causes</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {state.data.possibleCauses.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
          <p className="border-t border-borderpt-3 text-sm text-muted-foreground">
            AI-generated from summary statistics. Not NASA analysis. Possible causes are guesses, not findings.
          </p>
        </div>
      )}
    </section>
  );
}