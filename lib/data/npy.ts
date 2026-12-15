
import path from "node:path";
import { readFile } from "node:fs/promises";
import { parse } from "npyjs";

export interface TelemetryChannel {
  values: number[];
  timesteps: number;
  features: number;
  dtype: string;
  nonFiniteCount: number;
}

export async function loadTelemetryChannel(
  filePath: string,
): Promise<TelemetryChannel> {
  const absolutePath = path.resolve(filePath);
  const buffer = await readFile(absolutePath);

  const arrayBuffer = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;

  const { data, shape, dtype } = parse(arrayBuffer);

  if (shape.length !== 2) {
    throw new Error(
      `Expected a 2D telemetry array, received shape: ${shape}`,
    );
  }

  const [timesteps, features] = shape;

  if (
    timesteps === undefined ||
    features === undefined ||
    timesteps <= 0 ||
    features <= 0
  ) {
    throw new Error(`Invalid telemetry array shape: ${shape}`);
  }

  const values: number[] = [];

  for (let i = 0; i < timesteps; i++) {
    const numericData = data as unknown as ArrayLike<number>;

const value = numericData[i * features];

    if (value === undefined) {
      throw new Error(`Missing telemetry value at timestep ${i}`);
    }

    values.push(value);
  }

  const nonFiniteCount = values.filter(
    (value) => !Number.isFinite(value),
  ).length;

  return {
    values,
    timesteps,
    features,
    dtype,
    nonFiniteCount,
  };
}
