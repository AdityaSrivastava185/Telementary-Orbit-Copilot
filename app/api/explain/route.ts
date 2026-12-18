import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { generateText, Output } from "ai";
import { groq } from "@ai-sdk/groq";
// import { getModel, providerOptions } from "@/lib/llm/model";
import { explanationSchema, type Explanation } from "@/lib/llm/explanation-schema";
import { EXPLAIN_SYSTEM, EXPLAIN_PROMPT_VERSION } from "@/lib/llm/prompts";
import { buildExplainInput, findAnomaly } from "@/lib/llm/build-explain-input";
import type { ProcessedChannel } from "@/lib/data/types";

// export const runtime = "nodejs";

export function getModel() {
  const id = process.env.LLM_MODEL;
  if (!id) throw new Error("LLM_MODEL is not set");
  return groq(id);
}

export const providerOptions = {
  groq: { structuredOutputs: process.env.LLM_STRUCTURED_OUTPUTS !== "false" },
};

const requestSchema = z.object({
  channelId: z.string().regex(/^[A-Za-z]-\d{1,3}$/),
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
});

const cache = new Map<string, Explanation>();

export async function POST(req: Request) {
  let body: z.infer<typeof requestSchema>;
  try {
    body = requestSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const { channelId, start, end } = body;

  let channel: ProcessedChannel;
  try {
    const file = path.join(process.cwd(), "public", "data", "channels", `${channelId}.json`);
    channel = JSON.parse(await readFile(file, "utf8"));
  } catch {
    return NextResponse.json({ error: "Channel not found." }, { status: 404 });
  }

  const anomaly = findAnomaly(channel, start, end);
  if (!anomaly) {
    return NextResponse.json({ error: "Anomaly not found." }, { status: 404 });
  }

  const key = `${EXPLAIN_PROMPT_VERSION}:${process.env.LLM_MODEL}:${channelId}:${start}-${end}`;
  const hit = cache.get(key);
  if (hit) return NextResponse.json({ explanation: hit, cached: true });

  try {
    const { output } = await generateText({
      model: getModel(),
      providerOptions,
      system: EXPLAIN_SYSTEM,
      prompt: `Explain this anomaly. Respond in JSON.\n${JSON.stringify(buildExplainInput(channel, anomaly))}`,
      output: Output.object({ schema: explanationSchema }),
      abortSignal: req.signal,
    });
    cache.set(key, output);
    return NextResponse.json({ explanation: output, cached: false });
  } catch (err) {
    console.error("explain failed:", err);
    return NextResponse.json(
      { error: "Could not generate an explanation. Try again." },
      { status: 502 },
    );
  }
}