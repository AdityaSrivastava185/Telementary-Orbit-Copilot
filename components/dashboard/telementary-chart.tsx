"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  XAxis,
  YAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

import type { ProcessedChannel } from "@/lib/data/types";

interface TelemetryChartProps {
  channel: ProcessedChannel;
  selectedRange?: { start: number; end: number } | null;
}

const chartConfig = {
  value: {
    label: "Telemetry",
    color: "#fb923c",
  },
} satisfies ChartConfig;

export function TelemetryChart({
  channel,
  selectedRange,
}: TelemetryChartProps) {
  const chartData = channel.telemetry.sampledPoints;

  const anomalies = channel.annotationSets.flatMap((set) =>
    set.anomalies,
  );

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h3 className="text-sm font-medium text-foreground">
            Telemetry signal
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Normalized measurements across {channel.numValues.toLocaleString()} timesteps
          </p>
        </div>

        <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="h-0.5 w-4 bg-orange-400" />
            Telemetry
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-3 rounded-sm bg-red-500/30 ring-1 ring-red-500/40" />
            Anomaly
          </div>
        </div>
      </div>

      <div className="p-4 pt-6 sm:p-6">
        <ChartContainer
          config={chartConfig}
          className="h-[200px] w-full"
        >
          <LineChart
            data={chartData}
            margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
          >
            <CartesianGrid
              vertical={false}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray="3 3"
            />

            {anomalies.map((anomaly, index) => {
              const isSelected =
                selectedRange?.start === anomaly.start &&
                selectedRange?.end === anomaly.end;

              return (
                <ReferenceArea
                  key={`${anomaly.start}-${anomaly.end}-${index}`}
                  x1={anomaly.start}
                  x2={anomaly.end}
                  fill="#ef4444"
                  fillOpacity={isSelected ? 0.35 : 0.13}
                  stroke="#ef4444"
                  strokeOpacity={isSelected ? 0.9 : 0.35}
                  strokeDasharray="3 3"
                />
              );
            })}

            <XAxis
              dataKey="timestep"
              type="number"
              domain={["dataMin", "dataMax"]}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={50}
              tick={{ fill: "#71717a", fontSize: 11 }}
              tickFormatter={(value) => value.toLocaleString()}
            />

            <YAxis
              tickLine={false}
              axisLine={false}
              width={45}
              tick={{ fill: "#71717a", fontSize: 11 }}
              domain={["auto", "auto"]}
            />

            <ChartTooltip
              cursor={{
                stroke: "rgba(255,255,255,0.2)",
                strokeDasharray: "4 4",
              }}
              content={
                <ChartTooltipContent
                  indicator="line"
                  labelFormatter={(value) =>
                    `Timestep ${Number(value).toLocaleString()}`
                  }
                />
              }
            />

            <Line
              type="linear"
              dataKey="value"
              stroke="var(--color-value)"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 4, fill: "#fb923c" }}
              isAnimationActive={false}
            />
          </LineChart>
        </ChartContainer>

        <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[10px] text-muted-foreground">
          <span>X axis: timestep index</span>
          <span>
            Showing {chartData.length.toLocaleString()} of{" "}
            {channel.numValues.toLocaleString()} points
          </span>
        </div>
      </div>
    </section>
  );
}