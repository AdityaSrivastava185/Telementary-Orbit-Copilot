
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
    <aside className="hidden max-h-screen overflow-hidden h-full w-[260px] shrink-0 border rounded-xl border-border/40  bg-sidebar/30 lg:flex lg:flex-col m-2">
      <div className="flex h-[76px] items-center gap-3 border-b border-border/50  px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-card text-foreground">
          <Orbit size={20} />
        </div>
        <div>
          <p className="text-md font-semibold tracking-wide">Telemetry Copilot</p>
        </div>
      </div>

      <div className="px-4 pt-6">
        <p className="mb-3 px-2 text-sm font-semibold text-foreground">
          Workspace
        </p>
        <div className="flex items-center gap-3 rounded-lg bg-card px-3 py-2.5 text-sm text-muted-foreground">
          <Activity size={16} />
          <span>Telemetry Explorer</span>
        </div>
      </div>

      <div className="mt-8 flex items-center justify-between px-6">
        <p className="text-sm font-semibold text-foreground">
          Data channels
        </p>
        <span className="text-xs tabular-nums text-muted-foreground">
          {channels.length}
        </span>
      </div>

      <div className="mx-4 mt-3 flex items-center gap-2 rounded-lg border border-border/20 bg-card text-muted-foreground px-3">
        <Search size={14} className="text-muted-foreground" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search channels..."
          className="h-9 min-w-0 flex-1 bg-transparent text-xs text-muted-foregroundoutline-none placeholder:text-muted-foreground"
        />
      </div>

      <nav className="mt-4 flex-1 space-y-5 overflow-y-auto px-4 pb-6">
        {spacecrafts.map((spacecraft) => {
          const spacecraftChannels = filteredChannels.filter(
            (channel) => channel.spacecraft === spacecraft,
          );

          return (
            <div key={spacecraft}>
              <p className="mb-2 px-2 text-sm font-medium tracking-wider text-accent-foreground">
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
                          ? "bg-border text-foreground"
                          : "text-muted-foreground hover:bg-border hover:muted-foreground"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? "bg-foreground" : "bg-chart-3"
                          }`}
                        />
                        {channel.channelId}
                      </span>
                      <span className="text-sm text-muted-foreground">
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
          <p className="px-2 py-4 text-xs text-muted-foreground">
            No matching channels.
          </p>
        )}
      </nav>

      <div className="border-t border-border  px-5 py-4">
        <p className="text-sm text-muted-foreground">
          NASA SMAP / MSL Dataset
        </p>
      </div>
    </aside>
  );
}
