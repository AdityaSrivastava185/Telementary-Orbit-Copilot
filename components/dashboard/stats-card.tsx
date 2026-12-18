
import type { ProcessedChannel } from "@/lib/data/types";

interface StatsCardsProps {
  channel: ProcessedChannel;
}

export function StatsCards({ channel }: StatsCardsProps) {
  const anomalyCount = channel.annotationSets.reduce(
    (total, set) => total + set.anomalies.length,
    0,
  );

  const stats = [
    {
      label: "Total measurements",
      value: channel.stats.count.toLocaleString() ,
      description: "Full resolution data",
    },
    {
      label: "Mean value",
      value: channel.stats.mean.toFixed(3),
      description: "Average normalized value ",
    },
    {
      label: "Standard deviation",
      value: channel.stats.standardDeviation.toFixed(4),
      description: "Signal variability",
    },
    {
      label: "Detected anomalies",
      value: anomalyCount.toString(),
      description: `${channel.annotationSets.length} annotation set(s)`,
      highlight: true,
    },
  ];

  return (
    <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-xl border border-border  bg-[#18181c] p-5"
        >
          <p className="text-xs text-zinc-500">{stat.label}</p>
          <p
            className={`mt-3 text-2xl font-semibold tracking-tight tabular-nums ${
              stat.highlight ? "text-orange-400" : "text-zinc-100"
            }`}
          >
            {stat.value}
          </p>
          <p className="mt-2 text-[11px] text-muted-foreground">
            {stat.description}
          </p>
        </div>
      ))}
    </section>
  );
}
