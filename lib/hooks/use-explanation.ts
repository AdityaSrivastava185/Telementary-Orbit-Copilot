"use client";

import { useCallback, useRef, useState } from "react";
import type { Explanation } from "@/lib/llm/explanation-schema";

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; data: Explanation }
  | { status: "error"; message: string };

export function useExplanation() {
  const [state, setState] = useState<State>({ status: "idle" });
  const controller = useRef<AbortController | null>(null);

  const explain = useCallback(async (channelId: string, start: number, end: number) => {
    controller.current?.abort(); // a new click cancels the previous request
    const c = new AbortController();
    controller.current = c;
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId, start, end }),
        signal: c.signal,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Request failed.");
      setState({ status: "done", data: json.explanation });
    } catch (e) {
      if (c.signal.aborted) return;
      setState({ status: "error", message: e instanceof Error ? e.message : "Something went wrong." });
    }
  }, []);

  const reset = useCallback(() => {
    controller.current?.abort();
    setState({ status: "idle" });
  }, []);

  return { state, explain, reset };
}