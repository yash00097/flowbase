import { channel, topic } from "@inngest/realtime";

export const META_CHANNEL_NAME = "meta-execution";

export const metaChannel = channel(META_CHANNEL_NAME).addTopic(
  topic("status").type<{
    nodeId: string;
    status: "loading" | "success" | "error";
  }>(),
);
