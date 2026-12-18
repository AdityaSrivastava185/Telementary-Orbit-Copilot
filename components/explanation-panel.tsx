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
      className="rounded-xl border border-white/[0.07] bg-[#18181c] p-5"
    >
      <h3 className="text-sm font-medium text-zinc-100">Explanation</h3>

      {state.status === "idle" && (
        <p className="mt-3 text-sm text-zinc-500">Select an anomaly to see a plain-English explanation.</p>
      )}

      {state.status === "loading" && (
        <div className="mt-4 space-y-2" role="status">
          <div className="h-3 w-full animate-pulse rounded bg-white/10" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-white/10" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-white/10" />
        </div>
      )}

      {state.status === "error" && (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-red-300">{state.message}</p>
          <button onClick={onRetry} className="rounded-md border border-white/10 px-3 py-1.5 text-xs text-zinc-200 hover:bg-white/5">
            Try again
          </button>
        </div>
      )}

      {state.status === "done" && (
        <div className="mt-3 space-y-4 text-sm text-zinc-300">
          <p>{state.data.summary}</p>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Compared to nearby data</p>
            <p className="mt-1">{state.data.comparedToNormal}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">
              Estimated severity: {state.data.severity.level}
            </p>
            <p className="mt-1">{state.data.severity.reason}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Possible causes</p>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {state.data.possibleCauses.map((c) => <li key={c}>{c}</li>)}
            </ul>
          </div>
          <p className="border-t border-white/[0.06] pt-3 text-[11px] text-zinc-600">
            AI-generated from summary statistics. Not NASA analysis. Possible causes are guesses, not findings.
          </p>
        </div>
      )}
    </section>
  );
}