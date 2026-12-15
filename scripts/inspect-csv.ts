import path from "node:path";
import { readFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";

// --------------------------------------------------
// 1. Type definitions
// --------------------------------------------------

type AnomalyRange = [number, number];

interface Channel {
  channelId: string;
  spacecraft: string;
  anomalySequences: AnomalyRange[];
  classes: string[];
  numValues: number;
}

interface CsvRow {
  chan_id: string;
  spacecraft: string;
  anomaly_sequences: string;
  class: string;
  num_values: string;
}

// --------------------------------------------------
// 2. Parse anomaly classes
// --------------------------------------------------

function parseClasses(value: string): string[] {
  const cleanedValue = value.trim();

  if (!cleanedValue.startsWith("[") || !cleanedValue.endsWith("]")) {
    throw new Error(`Invalid class format: ${value}`);
  }

  const content = cleanedValue.slice(1, -1).trim();

  if (content === "") {
    return [];
  }

  return content.split(",").map((item) => item.trim());
}

// --------------------------------------------------
// 3. Validate anomaly sequences
// --------------------------------------------------

function parseAnomalySequences(value: string): AnomalyRange[] {
  const parsed: unknown = JSON.parse(value);

  if (!Array.isArray(parsed)) {
    throw new Error("Anomaly sequences must be an array.");
  }

  const ranges: AnomalyRange[] = [];

  for (const range of parsed) {
    if (!Array.isArray(range) || range.length !== 2) {
      throw new Error(`Invalid anomaly range: ${JSON.stringify(range)}`);
    }

    const [start, end]: unknown[] = range;

    if (
      typeof start !== "number" ||
      typeof end !== "number" ||
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end)
    ) {
      throw new Error(
        `Anomaly range must contain two integers: ${JSON.stringify(range)}`,
      );
    }

    ranges.push([start, end]);
  }

  return ranges;
}

// --------------------------------------------------
// 4. Transform a CSV row into a Channel object
// --------------------------------------------------

function transformChannel(row: CsvRow): Channel {
  const numValues = Number(row.num_values);

  if (!Number.isSafeInteger(numValues) || numValues <= 0) {
    throw new Error(`Invalid num_values: ${row.num_values}`);
  }

  return {
    channelId: row.chan_id.trim(),
    spacecraft: row.spacecraft.trim(),
    anomalySequences: parseAnomalySequences(row.anomaly_sequences),
    classes: parseClasses(row.class),
    numValues,
  };
}

// --------------------------------------------------
// 5. Validate an individual channel
// --------------------------------------------------

function validateChannel(channel: Channel): string[] {
  const errors: string[] = [];

  if (!channel.channelId) {
    errors.push("Channel ID is empty.");
  }

  if (!["SMAP", "MSL"].includes(channel.spacecraft)) {
    errors.push(`Unknown spacecraft: ${channel.spacecraft}`);
  }

  if (!Number.isSafeInteger(channel.numValues) || channel.numValues <= 0) {
    errors.push("numValues must be a positive integer.");
  }

  if (channel.classes.length !== channel.anomalySequences.length) {
    errors.push(
      `Class count (${channel.classes.length}) does not match anomaly count (${channel.anomalySequences.length}).`,
    );
  }

  const allowedClasses = ["point", "contextual"];

  for (const anomalyClass of channel.classes) {
    if (!allowedClasses.includes(anomalyClass)) {
      errors.push(`Unknown anomaly class: ${anomalyClass}`);
    }
  }

  for (const [index, range] of channel.anomalySequences.entries()) {
    const [start, end] = range;

    if (start < 0) {
      errors.push(`Anomaly ${index}: start timestep cannot be negative.`);
    }

    if (end < start) {
      errors.push(`Anomaly ${index}: end timestep is before start timestep.`);
    }

    if (end >= channel.numValues) {
      errors.push(
        `Anomaly ${index}: end timestep ${end} exceeds the channel boundary (${channel.numValues - 1}).`,
      );
    }
  }

  return errors;
}

// --------------------------------------------------
// 6. Main CSV processing function
// --------------------------------------------------

async function inspectCsv() {
  const filePath = path.resolve("data/raw/labeled_anomalies.csv");

  const csvContent = await readFile(filePath, "utf-8");

  const rows = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as CsvRow[];

  console.log("Total CSV rows:", rows.length);

  // Transform every CSV row.
  const channels: Channel[] = [];
  const transformationErrors: string[] = [];

  for (const [index, row] of rows.entries()) {
    try {
      channels.push(transformChannel(row));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      transformationErrors.push(
        `CSV row ${index + 2}, channel ${row.chan_id}: ${message}`,
      );
    }
  }

  console.log("Successfully transformed:", channels.length);
  console.log("Transformation errors:", transformationErrors.length);

  // Validate every transformed channel.
  const validationErrors: string[] = [];

  for (const channel of channels) {
    const errors = validateChannel(channel);

    for (const error of errors) {
      validationErrors.push(`${channel.channelId}: ${error}`);
    }
  }

  // Identify duplicate channel IDs.
  const channelCounts = new Map<string, number>();

  for (const channel of channels) {
    const currentCount = channelCounts.get(channel.channelId) ?? 0;
    channelCounts.set(channel.channelId, currentCount + 1);
  }

  const duplicateIds = [...channelCounts.entries()].filter(
    ([, count]) => count > 1,
  );

  // Display results.
  console.log("\n========== VALIDATION REPORT ==========");

  console.log("Total channels:", channels.length);
  console.log("Transformation errors:", transformationErrors.length);
  console.log("Validation errors:", validationErrors.length);

  console.log("\nTransformation errors:");

  if (transformationErrors.length === 0) {
    console.log("None");
  } else {
    transformationErrors.forEach(console.error);
  }

  console.log("\nValidation errors:");

  if (validationErrors.length === 0) {
    console.log("None");
  } else {
    validationErrors.forEach(console.error);
  }

  console.log("\nDuplicate channel IDs:");

  if (duplicateIds.length === 0) {
    console.log("None");
  } else {
    duplicateIds.forEach(([id, count]) => {
      console.log(`${id}: appears ${count} times`);
    });
  }

  // Inspect duplicate P-2 records
  const p2Records = rows.filter((row) => row.chan_id === "P-2");

  console.log("\n========== P-2 DUPLICATE INVESTIGATION ==========");

  console.log("Number of P-2 records:", p2Records.length);

  for (const [index, record] of p2Records.entries()) {
    console.log(`\nP-2 Record ${index + 1}:`);

    console.log("Spacecraft:", record.spacecraft);
    console.log("Anomaly sequences:", record.anomaly_sequences);
    console.log("Classes:", record.class);
    console.log("Number of values:", record.num_values);
  }

  console.log("\n=================================================");

  console.log("\nFirst transformed channel:");
  console.dir(channels[0], { depth: null });

  console.log("\n======================================");

  if (transformationErrors.length > 0 || validationErrors.length > 0) {
    throw new Error("CSV processing failed. Review the errors above.");
  }
}

inspectCsv().catch((error: unknown) => {
  console.error("\nCSV processing failed:", error);
  process.exitCode = 1;
});
