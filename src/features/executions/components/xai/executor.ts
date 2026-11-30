import { createAiExecutor } from "@/features/executions/lib/create-ai-executor";
import { xaiChannel } from "@/inngest/channels/xai";

export const xaiExecutor = createAiExecutor("xai", xaiChannel);
