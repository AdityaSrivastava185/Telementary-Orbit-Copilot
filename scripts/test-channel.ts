
import path from "node:path";
import { readFile } from "node:fs/promises";
import { parse as parseCsv } from "csv-parse/sync";
import { parse as parseNpy } from "npyjs";

// The information we need from the CSV.
interface CsvRow {
  chan_id: string;
  spacecraft: string;
  anomaly_sequences: string;
  class: string;
  num_values: string;
}

interface TelemetryStats {
  min: number;
  max: number;
  mean: number;
  standardDeviation: number;
  count: number;
}

interface AnomalyStats extends TelemetryStats {
  start: number;
  end: number;
  anomalyClass: string;
}

function calculateStats(values: number[]): TelemetryStats {
  if (values.length === 0) {
    throw new Error("Cannot calculate statistics for an empty array.");
  }

  const count = values.length;

  const sum = values.reduce((total, value) => total + value, 0);
  const mean = sum / count;

  const squaredDifferences = values.map((value) => {
    return (value - mean) ** 2;
  });

  const variance =
    squaredDifferences.reduce((total, value) => total + value, 0) / count;

  const standardDeviation = Math.sqrt(variance);

  const min = Math.min(...values);
  const max = Math.max(...values);

  return {
    min,
    max,
    mean,
    standardDeviation,
    count,
  };
}


function calculateAnomalyStats(
  values: number[],
  anomalies: {
    start: number;
    end: number;
    anomalyClass: string;
  }[],
): AnomalyStats[] {
  return anomalies.map((anomaly) => {
    const { start, end, anomalyClass } = anomaly;

    const anomalyValues = values.slice(start, end + 1);

    const stats = calculateStats(anomalyValues);

    return {
      start,
      end,
      anomalyClass,
      ...stats,
    };
  });
}



interface TelemetryPoint {
  timestep: number;
  value: number;
}

function transformTelemetry(values: number[]): TelemetryPoint[] {
  return values.map((value, index) => ({
    timestep: index,
    value,
  }));
}



function parseClasses(value: string): string[] {
  const content = value.trim().slice(1, -1).trim();

  if (content === "") {
    return [];
  }

  return content.split(",").map((item) => item.trim());
}


async function testChannel() {
  // 1. Read the CSV file.
  const csvPath = path.resolve("data/raw/labeled_anomalies.csv");
  const csvContent = await readFile(csvPath, "utf-8");

  // 2. Convert CSV text into JavaScript objects.
  const rows = parseCsv(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as CsvRow[];

  // 3. Find the P-1 channel.
  const channel = rows.find((row) => row.chan_id === "P-1");

  if (!channel) {
    throw new Error("P-1 channel was not found in the CSV.");
  }

  // 4. Read the matching NPY file.
  const npyPath = path.resolve("data/raw/test/P-1.npy");
  const buffer = await readFile(npyPath);

  // Convert Node.js Buffer into an ArrayBuffer.
  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;

  // 5. Decode the NPY file.
  const { data, shape } = parseNpy(arrayBuffer);

  const [timesteps, features] = shape;

  if (
    shape.length !== 2 ||
    timesteps === undefined ||
    features === undefined
  ) {
    throw new Error(`Expected a 2D array. Received: ${shape}`);
  }

  // 6. Extract telemetry measurements from column 0.
  const telemetryValues: number[] = [];

  for (let i = 0; i < timesteps; i++) {
   const numericData = data as unknown as ArrayLike<number>;
   const value = numericData[i * features];

    if (value !== undefined) {
      telemetryValues.push(value);
    }
  }

  // 7. Verify that CSV and NPY agree.
  const expectedValues = Number(channel.num_values);

  console.log("========== CHANNEL CHECK ==========");
  console.log("Channel:", channel.chan_id);
  console.log("Spacecraft:", channel.spacecraft);
  console.log("Expected values (CSV):", expectedValues);
  console.log("Actual values (NPY):", telemetryValues.length);

  if (expectedValues !== telemetryValues.length) {
    throw new Error("CSV and NPY value counts do not match.");
  }

  const telemetrySeries = transformTelemetry(telemetryValues);
  // Convert the anomaly ranges from JSON text into an array.
const anomalyRanges: [number, number][] = JSON.parse(
  channel.anomaly_sequences,
);
const stats = calculateStats(telemetryValues);

console.log("\nTelemetry statistics:");
console.table(stats);
// Convert the class string into an array.
const classes = parseClasses(channel.class);

// Match each anomaly range with its class.
const anomalies = anomalyRanges.map(([start, end], index) => ({
  start,
  end,
  anomalyClass: classes[index],
}));

const anomalyStatistics = calculateAnomalyStats(
  telemetryValues,
  anomalies,
);

console.log("\nAnomaly statistics:");
console.table(anomalyStatistics);

  // 8. Combine metadata and telemetry.
  const combinedChannel = {
  channelId: channel.chan_id,
  spacecraft: channel.spacecraft,
  anomalies,
  numValues: expectedValues,
  telemetry: telemetrySeries,
};
console.log("\nFirst 5 chart points:");
console.dir(telemetrySeries.slice(0, 5), { depth: null });

console.log("\nLast 5 chart points:");
console.dir(telemetrySeries.slice(-5), { depth: null });

console.log("\nTotal chart points:", telemetrySeries.length);

  console.log("\nCombined channel:");
  console.log("Channel ID:", combinedChannel.channelId);
//   console.log("Anomaly sequences:", combinedChannel.anomalySequences);
  console.log("Telemetry count:", combinedChannel.telemetry.length);
  console.log("First 5 measurements:", combinedChannel.telemetry.slice(0, 5));
  console.log("Last 5 measurements:", combinedChannel.telemetry.slice(-5));

  console.log("\nP-1 successfully connected!");
  
}

testChannel().catch((error: unknown) => {
  console.error("Channel processing failed:", error);
  process.exitCode = 1;
});
