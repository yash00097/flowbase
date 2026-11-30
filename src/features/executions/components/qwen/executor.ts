import { createAiExecutor } from "@/features/executions/lib/create-ai-executor";
import { qwenChannel } from "@/inngest/channels/qwen";

export const qwenExecutor = createAiExecutor("qwen", qwenChannel);
