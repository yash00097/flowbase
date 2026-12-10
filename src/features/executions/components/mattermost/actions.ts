"use server";

import { getSubscriptionToken, type Realtime } from "@inngest/realtime";
import { mattermostChannel } from "@/inngest/channels/mattermost";
import { inngest } from "@/inngest/client";

export type MattermostToken = Realtime.Token<
  typeof mattermostChannel,
  ["status"]
>;

export async function fetchMattermostRealtimeToken(): Promise<MattermostToken> {
  const token = await getSubscriptionToken(inngest, {
    channel: mattermostChannel(),
    topics: ["status"],
  });

  return token;
}
