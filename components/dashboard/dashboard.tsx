
"use client";

import { useState } from "react";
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
    } catch {
      setError("Unable to load this channel. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#101013] text-white">
      <Sidebar
        channels={channels}
        selectedChannelId={selectedChannel.channelId}
        onChannelSelect={handleChannelSelect}
      />

      <main className="min-w-0 flex-1 px-6 py-7 lg:px-9">
        <div className="mx-auto max-w-[1600px] space-y-7">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-zinc-500">
                Mission Control / Telemetry
              </p>
              <h1 className="text-2xl font-semibold tracking-tight">
                Telemetry Overview
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                Monitor spacecraft telemetry and investigate anomalies.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="text-xs text-zinc-300">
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

            <TelemetryChart channel={selectedChannel} />
          </div>

          <footer className="border-t border-white/[0.06] pt-4 text-xs text-zinc-600">
            Telemetry Copilot · Data source: NASA SMAP / MSL anomaly dataset
          </footer>
        </div>
      </main>
    </div>
  );
}
