import { channel, topic } from "@inngest/realtime";

export const XAI_CHANNEL_NAME = "xai-execution";

export const xaiChannel = channel(XAI_CHANNEL_NAME).addTopic(
  topic("status").type<{
    nodeId: string;
    status: "loading" | "success" | "error";
  }>(),
);
