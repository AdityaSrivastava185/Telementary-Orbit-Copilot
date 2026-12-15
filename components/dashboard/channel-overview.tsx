
import { RadioTower } from "lucide-react";
import type { ProcessedChannel } from "@/lib/data/types";

interface ChannelOverviewProps {
  channel: ProcessedChannel;
}

export function ChannelOverview({ channel }: ChannelOverviewProps) {
  const anomalyCount = channel.annotationSets.reduce(
    (total, set) => total + set.anomalies.length,
    0,
  );

  return (
    <section className="mb-5 flex flex-wrap items-center justify-between gap-4">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs text-zinc-500">
          <RadioTower size={14} />
          <span>{channel.spacecraft} SPACECRAFT</span>
          <span className="text-zinc-700">/</span>
          <span>CHANNEL {channel.channelId}</span>
        </div>

        <h2 className="text-xl font-semibold tracking-tight">
          {channel.channelId}
          <span className="ml-3 align-middle text-xs font-normal text-zinc-500">
            Telemetry channel
          </span>
        </h2>
      </div>

      <div className="flex items-center gap-5 text-xs">
        <div>
          <p className="text-zinc-600">Measurements</p>
          <p className="mt-1 font-medium tabular-nums text-zinc-300">
            {channel.numValues.toLocaleString()}
          </p>
        </div>
        <div className="h-8 w-px bg-white/10" />
        <div>
          <p className="text-zinc-600">Annotation sets</p>
          <p className="mt-1 font-medium tabular-nums text-zinc-300">
            {channel.annotationSets.length}
          </p>
        </div>
        <div className="h-8 w-px bg-white/10" />
        <div>
          <p className="text-zinc-600">Anomalies</p>
          <p className="mt-1 font-medium tabular-nums text-orange-400">
            {anomalyCount}
          </p>
        </div>
      </div>
    </section>
  );
}
