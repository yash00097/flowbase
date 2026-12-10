import { channel, topic } from "@inngest/realtime";

export const GOOGLE_CHAT_CHANNEL_NAME = "google-chat-execution";

export const googleChatChannel = channel(GOOGLE_CHAT_CHANNEL_NAME).addTopic(
  topic("status").type<{
    nodeId: string;
    status: "loading" | "success" | "error";
  }>(),
);
