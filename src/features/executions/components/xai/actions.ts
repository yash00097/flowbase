"use server";

import { getSubscriptionToken, type Realtime } from "@inngest/realtime";
import { xaiChannel } from "@/inngest/channels/xai";
import { inngest } from "@/inngest/client";

export type XaiToken = Realtime.Token<typeof xaiChannel, ["status"]>;

export async function fetchXaiRealtimeToken(): Promise<XaiToken> {
  const token = await getSubscriptionToken(inngest, {
    channel: xaiChannel(),
    topics: ["status"],
  });

  return token;
}
