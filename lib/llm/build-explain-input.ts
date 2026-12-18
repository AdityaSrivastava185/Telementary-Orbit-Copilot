import type {
  ProcessedChannel,
  ProcessedAnomaly,
  TelemetryStats,
} from "@/lib/data/types";

const r = (n: number) => Math.round(n * 1000) / 1000;

const compact = (s: TelemetryStats) => ({
  min: r(s.min),
  max: r(s.max),
  mean: r(s.mean),
  std: r(s.standardDeviation),
  count: s.count,
});

export function findAnomaly(
  channel: ProcessedChannel,
  start: number,
  end: number,
): ProcessedAnomaly | undefined {
  for (const set of channel.annotationSets) {
    const hit = set.anomalies.find((a) => a.start === start && a.end === end);
    if (hit) return hit;
  }
  return undefined;
}

export function buildExplainInput(
  channel: ProcessedChannel,
  anomaly: ProcessedAnomaly,
) {
  const ch = channel.stats;
  const chStd = ch.standardDeviation || 1e-9;
  const a = anomaly.stats;
  const { before, after } = anomaly.context;

  const ratio = (num: number, den: number | undefined) =>
    den && den > 1e-9 ? r(num / den) : null;

  return {
    channelId: channel.channelId,
    spacecraft: channel.spacecraft,
    anomalyClass: anomaly.anomalyClass,
    position: {
      start: anomaly.start,
      end: anomaly.end,
      durationSteps: anomaly.end - anomaly.start + 1,
      percentThroughSeries: r((anomaly.start / channel.numValues) * 100),
    },
    channelOverall: {
      mean: r(ch.mean),
      std: r(ch.standardDeviation),
      min: r(ch.min),
      max: r(ch.max),
    },
    anomalyWindow: compact(a),
    before: before ? compact(before) : null,
    after: after ? compact(after) : null,
    derived: {
      meanShiftInChannelStd: r((a.mean - ch.mean) / chStd),
      peakDeviationInChannelStd: r(
        Math.max(Math.abs(a.max - ch.mean), Math.abs(a.min - ch.mean)) / chStd,
      ),
      rangeVsBefore: before
        ? ratio(a.max - a.min, before.max - before.min)
        : null,
      stdVsBefore: before ? ratio(a.standardDeviation, before.standardDeviation) : null,
    },
  };
}