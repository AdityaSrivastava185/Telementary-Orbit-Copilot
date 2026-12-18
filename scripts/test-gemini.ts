import fs from "node:fs";
import { google } from "@ai-sdk/google";
import { groq } from '@ai-sdk/groq';
import { generateText, Output, streamText } from "ai";
import { buildExplainInput, findAnomaly } from "../lib/llm/build-explain-input";
import { explanationSchema } from "@/lib/llm/explanation-schema";
import { EXPLAIN_SYSTEM } from "../lib/llm/prompts";

async function main() {
  const modelId = process.env.LLM_MODEL;
  if (!modelId) throw new Error("Set LLM_MODEL in .env.local");

  const [id = "P-1", s = "2149", e = "2349"] = process.argv.slice(2);
  const channel = JSON.parse(fs.readFileSync(`public/data/channels/${id}.json`, "utf8"));
  const anomaly = findAnomaly(channel, Number(s), Number(e));
  if (!anomaly) throw new Error(`No anomaly ${s}-${e} in ${id}`);

  const input = buildExplainInput(channel, anomaly);

//   const { output, usage } = await streamText({
//     model: google("gemini-4-hydrogen"),
//     system: EXPLAIN_SYSTEM,
//     prompt: `Explain this anomaly:\n${JSON.stringify(input)}`,
//     output: Output.object({ schema: explanationSchema }),
//   });

//   console.log(JSON.stringify(output, null, 2));
//   console.log("usage:", usage);

const result = streamText({
    model: groq("openai/gpt-oss-120b"),
    system: EXPLAIN_SYSTEM,
    prompt: `Explain this anomaly:\n${JSON.stringify(input)}`,
    output: Output.object({ schema: explanationSchema }),
  });

  // Stream generated text as it arrives.
  for await (const chunk of result.textStream) {
    process.stdout.write(chunk);
  }

  process.stdout.write("\n\n");

  // Resolve the final structured output.
  const [output, usage] = await Promise.all([
    result.output,
    result.usage,
  ]);

  console.log("Final structured output:");
  // console.log(JSON.stringify(output, null, 2));
  console.log(result.toTextStreamResponse)

  // console.log("Usage:", await usage);
}

main().catch((err) => {
  console.error("Gemini test failed:", err);
  process.exitCode = 1;
});