"use client";

import { useState } from "react";
import { AnomalyList, type Range } from "../anomaly-list";
import { ExplanationPanel } from "../explanation-panel";
import { useExplanation } from "@/lib/hooks/use-explanation";
import type {
  ChannelIndexEntry,
  ProcessedChannel,
} from "@/lib/data/types";
import { Sidebar } from "./sidebar";
import { StatsCards } from "./stats-card";
import { TelemetryChart } from "./telementary-chart";
import { ChannelOverview } from "./channel-overview";

interface DashboardProps {
  channels: ChannelIndexEntry[];
  initialChannel: ProcessedChannel;
}

export function Dashboard({
  channels,
  initialChannel,
}: DashboardProps) {
  const [selectedChannel, setSelectedChannel] =
    useState(initialChannel);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRange, setSelectedRange] = useState<Range | null>(null);

  const { state: explanation, explain, reset } = useExplanation();

  async function handleChannelSelect(channelId: string) {
    if (channelId === selectedChannel.channelId) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/data/channels/${encodeURIComponent(channelId)}.json`,
      );

      if (!response.ok) {
        throw new Error("Failed to load channel data.");
      }

      const channel: ProcessedChannel = await response.json();
      setSelectedChannel(channel);

      // The old selection belongs to the old channel, so clear it
      setSelectedRange(null);
      reset();
    } catch {
      setError("Unable to load this channel. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleAnomalySelect(range: Range) {
    setSelectedRange(range);
    explain(selectedChannel.channelId, range.start, range.end);
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar
        channels={channels}
        selectedChannelId={selectedChannel.channelId}
        onChannelSelect={handleChannelSelect}
      />

      <main className="min-w-0 flex-1 px-6 py-7 lg:px-9 bg-sidebar/30 m-2 border border-border/40 rounded-xl">
        <div className="mx-auto max-w-[1600px] space-y-7">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-medium">
                Mission Control / Telemetry
              </p>
              <h1 className="text-2xl font-semibold tracking-tight">
                Telemetry Overview
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Monitor spacecraft telemetry and investigate anomalies.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              <span className="text-xs">
                Dataset loaded
              </span>
            </div>
          </header>

          {error && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <div className={isLoading ? "opacity-50 transition-opacity" : ""}>
            <ChannelOverview channel={selectedChannel} />

            <StatsCards channel={selectedChannel} />

            <TelemetryChart
              channel={selectedChannel}
              selectedRange={selectedRange}
            />

            <div className="mt-6 grid gap-4 lg:grid-cols-2 border border-border/30 bg-secondary/20 p-7 rounded-xl">
              <AnomalyList
                channel={selectedChannel}
                selected={selectedRange}
                onSelect={handleAnomalySelect}
              />
              <ExplanationPanel
                state={explanation}
                onRetry={() =>
                  selectedRange && handleAnomalySelect(selectedRange)
                }
              />
            </div>
          </div>

          <footer className="border-t border-border/40 pt-4 text-xs text-muted-foreground">
            Telemetry Orbit Copilot · Data source: NASA SMAP / MSL anomaly dataset
          </footer>
        </div>
      </main>
    </div>
  );
}