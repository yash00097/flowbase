"use server";

import { getSubscriptionToken, type Realtime } from "@inngest/realtime";
import { googleChatChannel } from "@/inngest/channels/google-chat";
import { inngest } from "@/inngest/client";

export type GoogleChatToken = Realtime.Token<
  typeof googleChatChannel,
  ["status"]
>;

export async function fetchGoogleChatRealtimeToken(): Promise<GoogleChatToken> {
  const token = await getSubscriptionToken(inngest, {
    channel: googleChatChannel(),
    topics: ["status"],
  });

  return token;
}
