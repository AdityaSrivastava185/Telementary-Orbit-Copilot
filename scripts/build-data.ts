import fs from "node:fs";
import path from "node:path";
import { loadLabels } from "../lib/data/labels";
import { loadTelemetryChannel } from "../lib/data/npy";
import { minMaxDownsample, round, stats } from "../lib/data/series";

const RAW = "data/raw";
const OUT_CHANNELS = "public/data/channels";
const OUT_INDEX = "data/index.json";
const MAX_POINTS = 1600;

async function main() {
  fs.mkdirSync(OUT_CHANNELS, { recursive: true });
  fs.mkdirSync(path.dirname(OUT_INDEX), { recursive: true });

  const { channels, warnings, rawSequenceCount } = await loadLabels();
  console.log(`Labels: ${channels.size} channels, ${rawSequenceCount} anomaly sequences before dedup`);

  const index: Record<string, unknown>[] = [];

  for (const ch of channels.values()) {
    const test = await loadTelemetryChannel(path.join(RAW, "test", `${ch.id}.npy`));
    const train = await loadTelemetryChannel(path.join(RAW, "train", `${ch.id}.npy`));

    if (test.nonFiniteCount > 0 || train.nonFiniteCount > 0) {
      warnings.push(`${ch.id}: non-finite values (test ${test.nonFiniteCount}, train ${train.nonFiniteCount})`);
    }
    const values = test.values;
    const n = values.length;
    if (n !== ch.numValues) warnings.push(`${ch.id}: test length ${n} != num_values ${ch.numValues}`);

    // The train split is anomaly-free, so it is the "normal" baseline
    const baseline = stats(train.values);
    const std = baseline.std || 1e-9;

    const anomalies = ch.anomalies
      .filter((a) => {
        const ok = a.start >= 0 && a.start < n && a.end >= a.start;
        if (!ok) warnings.push(`${ch.id}: range ${a.start}-${a.end} outside length ${n}, dropped`);
        return ok;
      })
      .map((a, i) => {
        const end = Math.min(a.end, n - 1); // treating end as inclusive
        const w = stats(values, a.start, end);
        let peakZ = 0, peakStep = a.start;
        for (let s = a.start; s <= end; s++) {
          const z = Math.abs(values[s] - baseline.mean) / std;
          if (z > peakZ) { peakZ = z; peakStep = s; }
        }
        return {
          id: `${ch.id}-${i + 1}`,
          start: a.start,
          end,
          class: a.class,
          duration: end - a.start + 1,
          peakZ: round(peakZ),
          peakStep,
          windowMean: round(w.mean),
          windowStd: round(w.std),
          pctThroughSeries: round((a.start / n) * 100),
        };
      });

    fs.writeFileSync(
      path.join(OUT_CHANNELS, `${ch.id}.json`),
      JSON.stringify({
        id: ch.id,
        spacecraft: ch.spacecraft,
        length: n,
        baseline: { mean: round(baseline.mean), std: round(baseline.std) },
        series: minMaxDownsample(values, MAX_POINTS),
        anomalies,
      }),
    );

    index.push({
      id: ch.id,
      spacecraft: ch.spacecraft,
      length: n,
      anomalyCount: anomalies.length,
      pointCount: anomalies.filter((a) => a.class === "point").length,
      contextualCount: anomalies.filter((a) => a.class === "contextual").length,
      totalAnomalySteps: anomalies.reduce((sum, a) => sum + a.duration, 0),
      maxPeakZ: anomalies.reduce((m, a) => Math.max(m, a.peakZ), 0),
    });
  }

  fs.writeFileSync(OUT_INDEX, JSON.stringify(index, null, 2));

  const total = index.reduce((s, c) => s + (c.anomalyCount as number), 0);
  console.log(`Wrote ${index.length} channels, ${total} anomalies after dedup`);
  console.log(warnings.length ? `\n${warnings.length} warning(s):\n- ${warnings.join("\n- ")}` : "No warnings");
}

main().catch((e: unknown) => {
  console.error("Build failed:", e);
  process.exitCode = 1;
});