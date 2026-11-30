"use server";

import { getSubscriptionToken, type Realtime } from "@inngest/realtime";
import { metaChannel } from "@/inngest/channels/meta";
import { inngest } from "@/inngest/client";

export type MetaToken = Realtime.Token<typeof metaChannel, ["status"]>;

export async function fetchMetaRealtimeToken(): Promise<MetaToken> {
  const token = await getSubscriptionToken(inngest, {
    channel: metaChannel(),
    topics: ["status"],
  });

  return token;
}
