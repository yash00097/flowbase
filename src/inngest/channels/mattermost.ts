import { channel, topic } from "@inngest/realtime";

export const MATTERMOST_CHANNEL_NAME = "mattermost-execution";

export const mattermostChannel = channel(MATTERMOST_CHANNEL_NAME).addTopic(
  topic("status").type<{
    nodeId: string;
    status: "loading" | "success" | "error";
  }>(),
);
