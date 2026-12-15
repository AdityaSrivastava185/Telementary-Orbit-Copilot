
"use client";

import { useMemo, useState } from "react";
import { Activity, Orbit, Search } from "lucide-react";
import type { ChannelIndexEntry } from "@/lib/data/types";

interface SidebarProps {
  channels: ChannelIndexEntry[];
  selectedChannelId: string;
  onChannelSelect: (channelId: string) => void;
}

export function Sidebar({
  channels,
  selectedChannelId,
  onChannelSelect,
}: SidebarProps) {
  const [search, setSearch] = useState("");

  const filteredChannels = useMemo(() => {
    return channels.filter((channel) =>
      channel.channelId.toLowerCase().includes(search.toLowerCase()),
    );
  }, [channels, search]);

  const spacecrafts = useMemo(() => {
    return [...new Set(filteredChannels.map((channel) => channel.spacecraft))];
  }, [filteredChannels]);

  return (
    <aside className="hidden w-[260px] shrink-0 border-r border-white/[0.07] bg-[#141418] lg:flex lg:flex-col">
      <div className="flex h-[76px] items-center gap-3 border-b border-white/[0.07] px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10 text-orange-400">
          <Orbit size={20} />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-wide">Telemetry</p>
          <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">
            Copilot
          </p>
        </div>
      </div>

      <div className="px-4 pt-6">
        <p className="mb-3 px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
          Workspace
        </p>
        <div className="flex items-center gap-3 rounded-lg bg-orange-500/10 px-3 py-2.5 text-sm text-orange-400">
          <Activity size={16} />
          <span>Telemetry Explorer</span>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between px-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
          Data channels
        </p>
        <span className="text-xs tabular-nums text-zinc-600">
          {channels.length}
        </span>
      </div>

      <div className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.02] px-3">
        <Search size={14} className="text-zinc-500" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search channels..."
          className="h-9 min-w-0 flex-1 bg-transparent text-xs text-zinc-200 outline-none placeholder:text-zinc-600"
        />
      </div>

      <nav className="mt-4 flex-1 space-y-5 overflow-y-auto px-4 pb-6">
        {spacecrafts.map((spacecraft) => {
          const spacecraftChannels = filteredChannels.filter(
            (channel) => channel.spacecraft === spacecraft,
          );

          return (
            <div key={spacecraft}>
              <p className="mb-2 px-2 text-[10px] font-medium uppercase tracking-wider text-zinc-600">
                {spacecraft}
              </p>

              <div className="space-y-1">
                {spacecraftChannels.map((channel) => {
                  const isSelected =
                    channel.channelId === selectedChannelId;

                  return (
                    <button
                      key={channel.channelId}
                      onClick={() => onChannelSelect(channel.channelId)}
                      className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs transition-colors ${
                        isSelected
                          ? "bg-white/[0.08] text-white"
                          : "text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? "bg-orange-400" : "bg-zinc-700"
                          }`}
                        />
                        {channel.channelId}
                      </span>
                      <span className="text-[10px] text-zinc-600">
                        {channel.numValues.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {filteredChannels.length === 0 && (
          <p className="px-2 py-4 text-xs text-zinc-600">
            No matching channels.
          </p>
        )}
      </nav>

      <div className="border-t border-white/[0.07] px-5 py-4">
        <p className="text-[10px] text-zinc-600">
          NASA SMAP / MSL Dataset
        </p>
      </div>
    </aside>
  );
}
