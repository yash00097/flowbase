import { createAiExecutor } from "@/features/executions/lib/create-ai-executor";
import { anthropicChannel } from "@/inngest/channels/anthropic";

export const anthropicExecutor = createAiExecutor(
  "anthropic",
  anthropicChannel,
);
