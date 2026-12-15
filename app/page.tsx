export const instant = false

import { Dashboard } from "@/components/dashboard/dashboard";
import { getChannelById, getChannelIndex } from "@/lib/data/channels";
import Image from "next/image";

export default async function Home() {
    const channels = await getChannelIndex();
  const initialChannel = await getChannelById("P-1");
  return (
    <Dashboard
      channels={channels}
      initialChannel={initialChannel}
    />
  );
}
