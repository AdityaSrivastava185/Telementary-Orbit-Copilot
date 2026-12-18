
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
        <div className="mb-2 flex items-center gap-2 text-xs text-accent-foreground">
          <RadioTower size={14} />
          <span>{channel.spacecraft} SPACECRAFT</span>
          <span className="">/</span>
          <span>CHANNEL {channel.channelId}</span>
        </div>

        <h2 className="text-xl font-semibold tracking-tight">
          {channel.channelId}
          <span className="ml-3 align-middle text-sm">
            Telemetry channel
          </span>
        </h2>
      </div>

      <div className="flex items-center gap-5 text-xs">
        <div>
          <p className="text-muted-foreground">Measurements</p>
          <p className="mt-1 font-medium tabular-nums">
            {channel.numValues.toLocaleString()}
          </p>
        </div>
        <div className="h-8 w-px bg-secondary" />
        <div>
          <p className="text-muted-foreground">Annotation sets</p>
          <p className="mt-1 font-medium tabular-nums">
            {channel.annotationSets.length}
          </p>
        </div>
        <div className="h-8 w-px bg-secondary" />
        <div>
          <p className="text-muted-foreground">Anomalies</p>
          <p className="mt-1 font-medium tabular-nums ">
            {anomalyCount}
          </p>
        </div>
      </div>
    </section>
  );
}
