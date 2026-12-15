export interface TelemetryStats {
  min: number;
  max: number;
  mean: number;
  standardDeviation: number;
  count: number;
}

export interface TelemetryPoint {
  timestep: number;
  value: number;
}

export type AnomalyClass = "point" | "contextual";

export interface AnomalyContext {
  before: TelemetryStats | null;
  after: TelemetryStats | null;
}

export interface ProcessedAnomaly {
  start: number;
  end: number;
  anomalyClass: AnomalyClass;
  stats: TelemetryStats;
  context: AnomalyContext;
}

export interface AnnotationSet {
  sourceCsvRow: number;
  anomalies: ProcessedAnomaly[];
}

export interface ChannelIndexEntry {
  channelId: string;
  spacecraft: string;
  numValues: number;
  anomalySetCount: number;
  stats: TelemetryStats;
}

export interface ProcessedChannel extends ChannelIndexEntry {
  annotationSets: AnnotationSet[];
  telemetry: {
    totalPoints: number;
    sampledPoints: TelemetryPoint[];
  };
}