"use server";

import { getSubscriptionToken, type Realtime } from "@inngest/realtime";
import { switchChannel } from "@/inngest/channels/switch";
import { inngest } from "@/inngest/client";

export type SwitchToken = Realtime.Token<typeof switchChannel, ["status"]>;

export async function fetchSwitchRealtimeToken(): Promise<SwitchToken> {
  return getSubscriptionToken(inngest, {
    channel: switchChannel(),
    topics: ["status"],
  });
}
