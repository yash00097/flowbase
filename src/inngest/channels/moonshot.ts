import { channel, topic } from "@inngest/realtime";

export const MOONSHOT_CHANNEL_NAME = "moonshot-execution";

export const moonshotChannel = channel(MOONSHOT_CHANNEL_NAME).addTopic(
  topic("status").type<{
    nodeId: string;
    status: "loading" | "success" | "error";
  }>(),
);
