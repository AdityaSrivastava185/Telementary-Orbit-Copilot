
import path from "node:path";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { parse as parseCsv } from "csv-parse/sync";
import { parse as parseNpy } from "npyjs";

// ---------------------------------------------
// 1. Types
// ---------------------------------------------

interface CsvRow {
  chan_id: string;
  spacecraft: string;
  anomaly_sequences: string;
  class: string;
  num_values: string;
}

interface AnomalyRange {
  start: number;
  end: number;
  anomalyClass: string;
}

interface TelemetryPoint {
  timestep: number;
  value: number;
}

interface TelemetryStats {
  min: number;
  max: number;
  mean: number;
  standardDeviation: number;
  count: number;
}

interface ProcessedAnomaly extends AnomalyRange {
  stats: TelemetryStats;
  context: {
    before: TelemetryStats | null;
    after: TelemetryStats | null;
  };
}

interface AnnotationSet {
  sourceCsvRow: number;
  anomalies: ProcessedAnomaly[];
}

interface ProcessedChannel {
  channelId: string;
  spacecraft: string;
  numValues: number;
  stats: TelemetryStats;
  annotationSets: AnnotationSet[];
  telemetry: {
    totalPoints: number;
    sampledPoints: TelemetryPoint[];
  };
}

// ---------------------------------------------
// 2. Parse anomaly classes
// ---------------------------------------------

function parseClasses(value: string): string[] {
  const cleaned = value.trim();

  if (!cleaned.startsWith("[") || !cleaned.endsWith("]")) {
    throw new Error(`Invalid class format: ${value}`);
  }

  const content = cleaned.slice(1, -1).trim();

  if (!content) return [];

  return content.split(",").map((item) => item.trim());
}

// ---------------------------------------------
// 3. Calculate statistics
// ---------------------------------------------

function calculateStats(values: number[]): TelemetryStats {
  if (values.length === 0) {
    throw new Error("Cannot calculate statistics for empty values.");
  }

  let min = Infinity;
  let max = -Infinity;
  let sum = 0;

  for (const value of values) {
    if (!Number.isFinite(value)) {
      throw new Error("Telemetry contains a non-finite value.");
    }

    min = Math.min(min, value);
    max = Math.max(max, value);
    sum += value;
  }

  const mean = sum / values.length;

  let squaredDifferenceSum = 0;

  for (const value of values) {
    squaredDifferenceSum += (value - mean) ** 2;
  }

  const variance = squaredDifferenceSum / values.length;

  return {
    min,
    max,
    mean,
    standardDeviation: Math.sqrt(variance),
    count: values.length,
  };
}

// ---------------------------------------------
// 4. Downsample telemetry
// ---------------------------------------------

function downsampleTelemetry(
  values: number[],
  maxPoints = 2000,
): TelemetryPoint[] {
  if (values.length <= maxPoints) {
    return values.map((value, timestep) => ({
      timestep,
      value,
    }));
  }

  const bucketCount = Math.floor(maxPoints / 2);
  const bucketSize = Math.ceil(values.length / bucketCount);

  const sampled: TelemetryPoint[] = [];

  for (let start = 0; start < values.length; start += bucketSize) {
    const end = Math.min(start + bucketSize, values.length);

    let minIndex = start;
    let maxIndex = start;

    for (let i = start + 1; i < end; i++) {
      if (values[i] < values[minIndex]) minIndex = i;
      if (values[i] > values[maxIndex]) maxIndex = i;
    }

    const indexes = [minIndex, maxIndex].sort((a, b) => a - b);

    for (const index of indexes) {
      if (sampled.at(-1)?.timestep !== index) {
        sampled.push({
          timestep: index,
          value: values[index],
        });
      }
    }
  }

  return sampled;
}

// ---------------------------------------------
// 5. Calculate anomaly statistics and context
// ---------------------------------------------

function processAnomalies(
  values: number[],
  ranges: AnomalyRange[],
): ProcessedAnomaly[] {
  const windowSize = 50;

  return ranges.map((anomaly) => {
    const { start, end } = anomaly;

    const anomalyValues = values.slice(start, end + 1);

    const beforeValues = values.slice(
      Math.max(0, start - windowSize),
      start,
    );

    const afterValues = values.slice(
      end + 1,
      Math.min(values.length, end + 1 + windowSize),
    );

    return {
      ...anomaly,
      stats: calculateStats(anomalyValues),
      context: {
        before:
          beforeValues.length > 0
            ? calculateStats(beforeValues)
            : null,
        after:
          afterValues.length > 0
            ? calculateStats(afterValues)
            : null,
      },
    };
  });
}

// ---------------------------------------------
// 6. Main dataset processing
// ---------------------------------------------

async function processDataset() {
  const csvPath = path.resolve("data/raw/labeled_anomalies.csv");
  const csvContent = await readFile(csvPath, "utf-8");

  const rows = parseCsv(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as CsvRow[];

  console.log("Total CSV records:", rows.length);

  // Group records by channel ID.
  // This preserves duplicate P-2 annotation records.
  const groupedRows = new Map<
    string,
    { row: CsvRow; sourceCsvRow: number }[]
  >();

  for (const [index, row] of rows.entries()) {
    const channelId = row.chan_id.trim();

    const records = groupedRows.get(channelId) ?? [];

    records.push({
      row,
      sourceCsvRow: index + 2,
    });

    groupedRows.set(channelId, records);
  }

  const outputDirectory = path.resolve("public/data/channels");
  const indexPath = path.resolve("public/data/index.json");

  await mkdir(outputDirectory, { recursive: true });

  const channelIndex: {
    channelId: string;
    spacecraft: string;
    numValues: number;
    anomalySetCount: number;
    stats: TelemetryStats;
  }[] = [];

  let processedCount = 0;
  let failedCount = 0;

  // Process each unique channel.
  for (const [channelId, records] of groupedRows) {
    try {
      const firstRecord = records[0].row;
      const spacecraft = firstRecord.spacecraft.trim();
      const numValues = Number(firstRecord.num_values);

      if (!["SMAP", "MSL"].includes(spacecraft)) {
        throw new Error(`Unknown spacecraft: ${spacecraft}`);
      }

      if (!Number.isSafeInteger(numValues) || numValues <= 0) {
        throw new Error(`Invalid number of values: ${numValues}`);
      }

      // Read the matching NPY file.
      const npyPath = path.resolve(
        `data/raw/test/${channelId}.npy`,
      );

      const buffer = await readFile(npyPath);

      const arrayBuffer = buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ) as ArrayBuffer;

      const { data, shape } = parseNpy(arrayBuffer);

      const [timesteps, features] = shape;

      if (
        shape.length !== 2 ||
        timesteps === undefined ||
        features === undefined
      ) {
        throw new Error(`Expected a 2D NPY array. Shape: ${shape}`);
      }

      if (timesteps !== numValues) {
        throw new Error(
          `CSV/NPY length mismatch. CSV: ${numValues}, NPY: ${timesteps}`,
        );
      }

      // Extract column zero.
      const telemetryValues: number[] = [];

      for (let i = 0; i < timesteps; i++) {
        const numericData = data as unknown as ArrayLike<number>;
        const value = numericData[i * features];

        if (value === undefined || !Number.isFinite(value)) {
          throw new Error(`Invalid telemetry value at timestep ${i}`);
        }

        telemetryValues.push(value);
      }

      // Process every original annotation record separately.
      const annotationSets: AnnotationSet[] = records.map(
        ({ row, sourceCsvRow }) => {
          const ranges: [number, number][] = JSON.parse(
            row.anomaly_sequences,
          );

          const classes = parseClasses(row.class);

          if (ranges.length !== classes.length) {
            throw new Error(
              `Anomaly/class count mismatch in CSV row ${sourceCsvRow}`,
            );
          }

          const anomalies: AnomalyRange[] = ranges.map(
            ([start, end], index) => {
              if (
                !Number.isSafeInteger(start) ||
                !Number.isSafeInteger(end) ||
                start < 0 ||
                end < start ||
                end >= numValues
              ) {
                throw new Error(
                  `Invalid anomaly range in CSV row ${sourceCsvRow}`,
                );
              }

              const anomalyClass = classes[index];

              if (!["point", "contextual"].includes(anomalyClass)) {
                throw new Error(
                  `Unknown anomaly class: ${anomalyClass}`,
                );
              }

              return { start, end, anomalyClass };
            },
          );

          return {
            sourceCsvRow,
            anomalies: processAnomalies(telemetryValues, anomalies),
          };
        },
      );

      // Calculate full-resolution channel statistics.
      const stats = calculateStats(telemetryValues);

      // Prepare chart-friendly sampled data.
      const sampledPoints = downsampleTelemetry(telemetryValues);

      const processedChannel: ProcessedChannel = {
        channelId,
        spacecraft,
        numValues,
        stats,
        annotationSets,
        telemetry: {
          totalPoints: telemetryValues.length,
          sampledPoints,
        },
      };

      // Write one JSON file per channel.
      await writeFile(
        path.join(outputDirectory, `${channelId}.json`),
        JSON.stringify(processedChannel),
        "utf-8",
      );

      channelIndex.push({
        channelId,
        spacecraft,
        numValues,
        anomalySetCount: annotationSets.length,
        stats,
      });

      processedCount++;

      console.log(
        `Processed ${channelId} (${annotationSets.length} annotation set(s))`,
      );
    } catch (error) {
      failedCount++;

      const message =
        error instanceof Error ? error.message : String(error);

      console.error(`Failed ${channelId}: ${message}`);
    }
  }

  // Write the channel catalog.
  await writeFile(
    indexPath,
    JSON.stringify(channelIndex, null, 2),
    "utf-8",
  );

  console.log("\n========== DATASET REPORT ==========");
  console.log("CSV records:", rows.length);
  console.log("Unique channels:", groupedRows.size);
  console.log("Successfully processed:", processedCount);
  console.log("Failed channels:", failedCount);
  console.log("Channel files:", outputDirectory);
  console.log("Index file:", indexPath);
  console.log("====================================");

  if (failedCount > 0) {
    throw new Error(`${failedCount} channel(s) failed processing.`);
  }
}

// Helper to retain the typed anomaly array.
function rangesToUse(ranges: AnomalyRange[]): AnomalyRange[] {
  return ranges;
}

processDataset().catch((error: unknown) => {
  console.error("\nDataset processing failed:", error);
  process.exitCode = 1;
});
