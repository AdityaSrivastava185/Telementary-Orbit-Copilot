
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
          className="rounded-xl border border-border/50  bg-card p-5"
        >
          <p className="text-sm text-muted-foreground">{stat.label}</p>
          <p
            className={`mt-3 text-2xl font-semibold tabular-nums ${
              stat.highlight ? "text-orange-400" : "text-accent-foreground"
            }`}
          >
            {stat.value}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {stat.description}
          </p>
        </div>
      ))}
    </section>
  );
}
