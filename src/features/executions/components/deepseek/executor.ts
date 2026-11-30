import { createAiExecutor } from "@/features/executions/lib/create-ai-executor";
import { deepseekChannel } from "@/inngest/channels/deepseek";

export const deepseekExecutor = createAiExecutor("deepseek", deepseekChannel);
