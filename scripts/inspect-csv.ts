import path from "node:path";
import { readFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";

async function inspectCsv() {
  // 1. Find the CSV file.
  const filePath = path.resolve("data/raw/labeled_anomalies.csv");

  // 2. Read the file as text.
  const csvContent = await readFile(filePath, "utf-8");

  // 3. Convert CSV text into JavaScript records.
  const rows = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  // converting num_values into a number

  const firstRow = rows[0];

  if (!firstRow) {
    throw new Error("Invalid num_values in csv");
  }

  const expectedValues = Number(firstRow.num_values);

  if (!Number.isInteger(expectedValues)) {
    throw new Error("Invalid num_values in csv");
  }

  // anomaly sequence
  console.log("======Anomaly sequence========");
  const anomalySequences = JSON.parse(firstRow.anomaly_sequences);
  console.log("\nParsed anomaly sequences:");
  console.log(anomalySequences);

  console.log("First anomaly:", anomalySequences[0]);
  console.log("Number of anomalies:", anomalySequences.length);

  console.log("\nConverted value:");
  console.log("Original:", firstRow.num_values);
  console.log("Converted:", expectedValues);
  console.log("Type:", typeof expectedValues);

  console.log("\nAnomaly classes:");
  console.log("Original:", firstRow.class);

  const anomalyClasses = firstRow.class
    .replace("[", "")
    .replace("]", "")
    .split(",")
    .map((value) => value.trim());

  console.log("Parsed:", anomalyClasses);
  console.log("Number of classes:", anomalyClasses.length);

  console.log("======Anomaly sequence========");

  // 4. Inspect the results.
  console.log("Total rows:", rows.length);
  console.log("\nColumn names:", Object.keys(rows[0] ?? {}));

  console.log("\nFirst channel:");
  console.log(rows[0]);

  console.log("\nChannel ID:", rows[0]?.chan_id);
  console.log("Spacecraft:", rows[0]?.spacecraft);
  console.log("Anomaly sequences:", rows[0]?.anomaly_sequences);
  console.log("Class:", rows[0]?.class);
  console.log("Expected values:", rows[0]?.num_values);
  console.log("expected value: ", rows[0]?.num_values);
  //   console.log(typeof(rows[0]?.num_values));
}

inspectCsv().catch((error: unknown) => {
  console.error("Failed to inspect CSV:", error);
  process.exitCode = 1;
});
