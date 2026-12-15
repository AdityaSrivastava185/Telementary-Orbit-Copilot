import "server-only";

import { readFile } from "node:fs/promises";
import path from "node:path";

import type {
  ChannelIndexEntry,
  ProcessedChannel,
} from "./types";

const DATA_DIRECTORY = path.join(
  process.cwd(),
  "public",
  "data",
);

export async function getChannelIndex(): Promise<
  ChannelIndexEntry[]
> {
  const filePath = path.join(DATA_DIRECTORY, "index.json");

  const file = await readFile(filePath, "utf-8");

  return JSON.parse(file) as ChannelIndexEntry[];
}

export async function getChannelById(
  channelId: string,
): Promise<ProcessedChannel> {
  if (!/^[A-Za-z0-9-]+$/.test(channelId)) {
    throw new Error("Invalid channel ID");
  }

  const filePath = path.join(
    DATA_DIRECTORY,
    "channels",
    `${channelId}.json`,
  );

  const file = await readFile(filePath, "utf-8");

  return JSON.parse(file) as ProcessedChannel;
}