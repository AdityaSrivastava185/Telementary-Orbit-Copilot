import { z } from "zod";

export const explanationSchema = z.object({
  summary: z
    .string()
    .describe("1-2 plain sentences, about 40 words max: what happened."),
  comparedToNormal: z
    .string()
    .describe("One sentence comparing this window to the channel's normal range."),
  severity: z.object({
    level: z.enum(["low", "medium", "high"]),
    reason: z.string().describe("One short sentence."),
  }),
  possibleCauses: z
    .array(z.string())
    .describe("1 to 3 hedged guesses, like 'could be consistent with...'. Never state a cause as fact."),
});

export type Explanation = z.infer<typeof explanationSchema>;