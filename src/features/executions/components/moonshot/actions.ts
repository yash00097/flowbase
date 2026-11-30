"use server";

import { getSubscriptionToken, type Realtime } from "@inngest/realtime";
import { moonshotChannel } from "@/inngest/channels/moonshot";
import { inngest } from "@/inngest/client";

export type MoonshotToken = Realtime.Token<typeof moonshotChannel, ["status"]>;

export async function fetchMoonshotRealtimeToken(): Promise<MoonshotToken> {
  const token = await getSubscriptionToken(inngest, {
    channel: moonshotChannel(),
    topics: ["status"],
  });

  return token;
}
