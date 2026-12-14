
import { loadTelemetryChannel } from "../lib/data/npy";

async function inspectNpy() {
  const channel = await loadTelemetryChannel("data/raw/test/P-1.npy");

  const finiteValues = channel.values.filter(Number.isFinite);

  if (finiteValues.length === 0) {
    throw new Error("No finite telemetry values found.");
  }

  const min = Math.min(...finiteValues);
  const max = Math.max(...finiteValues);

  const mean =
    finiteValues.reduce((sum, value) => sum + value, 0) /
    finiteValues.length;

  console.log("Channel: P-1");
  console.log("Shape:", [channel.timesteps, channel.features]);
  console.log("Data type:", channel.dtype);
  console.log("Extracted values:", channel.values.length);
  console.log("First 5 values:", channel.values.slice(0, 5));
  console.log("Last 5 values:", channel.values.slice(-5));
  console.log("Minimum:", min);
  console.log("Maximum:", max);
  console.log("Mean:", mean);
  console.log("Non-finite values:", channel.nonFiniteCount);
}

inspectNpy().catch((error: unknown) => {
  console.error("Failed to inspect NPY file:", error);
  process.exitCode = 1;
});
