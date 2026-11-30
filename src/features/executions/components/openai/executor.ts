import { createAiExecutor } from "@/features/executions/lib/create-ai-executor";
import { openaiChannel } from "@/inngest/channels/openai";

export const openaiExecutor = createAiExecutor("openai", openaiChannel);
