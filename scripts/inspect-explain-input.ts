import fs from "node:fs";
import { buildExplainInput, findAnomaly } from "../lib/llm/build-explain-input";

const channel = JSON.parse(
  fs.readFileSync("public/data/channels/P-1.json", "utf8"),
);

const anomaly = findAnomaly(channel, 2149, 2349);
if (!anomaly) throw new Error("Anomaly not found");

console.log(JSON.stringify(buildExplainInput(channel, anomaly), null, 2));