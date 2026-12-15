import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "csv-parse/sync";

export type AnomalyClass = "point" | "contextual";
export type LabeledAnomaly = { start: number; end: number; class: AnomalyClass };
export type ChannelLabels = {
  id: string;
  spacecraft: string;
  numValues: number;
  anomalies: LabeledAnomaly[];
};

type CsvRow = {
  chan_id: string;
  spacecraft: string;
  anomaly_sequences: string;
  class: string;
  num_values: string;
};

export function parseClasses(raw: string): AnomalyClass[] {
  return raw
    .replace(/[\[\]]/g, "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      if (s !== "point" && s !== "contextual") throw new Error(`Unknown class: ${s}`);
      return s;
    });
}

export async function loadLabels(csvPath = "data/raw/labeled_anomalies.csv") {
  const text = await readFile(path.resolve(csvPath), "utf-8");
  const rows = parse(text, { columns: true, skip_empty_lines: true, trim: true }) as CsvRow[];

  const channels = new Map<string, ChannelLabels>();
  const warnings: string[] = [];
  let rawSequenceCount = 0;

  for (const r of rows) {
    const ranges = JSON.parse(r.anomaly_sequences) as [number, number][];
    const classes = parseClasses(r.class);
    const numValues = Number(r.num_values);

    if (!Number.isInteger(numValues)) throw new Error(`${r.chan_id}: bad num_values`);
    if (ranges.length !== classes.length) {
      throw new Error(`${r.chan_id}: ${ranges.length} ranges but ${classes.length} classes`);
    }
    rawSequenceCount += ranges.length;

    let entry = channels.get(r.chan_id);
    if (entry) {
      warnings.push(`${r.chan_id}: appears more than once in the CSV, merging rows`);
      if (entry.numValues !== numValues) {
        warnings.push(`${r.chan_id}: num_values differs (${entry.numValues} vs ${numValues})`);
      }
    } else {
      entry = { id: r.chan_id, spacecraft: r.spacecraft, numValues, anomalies: [] };
      channels.set(r.chan_id, entry);
    }

    ranges.forEach(([start, end], i) => {
      const dup = entry!.anomalies.some((a) => a.start === start && a.end === end);
      if (dup) {
        warnings.push(`${r.chan_id}: duplicate range ${start}-${end} skipped`);
        return;
      }
      entry!.anomalies.push({ start, end, class: classes[i] });
    });
  }

  for (const ch of channels.values()) ch.anomalies.sort((a, b) => a.start - b.start);
  return { channels, warnings, rawSequenceCount };
}