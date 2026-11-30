import { createAiExecutor } from "@/features/executions/lib/create-ai-executor";
import { metaChannel } from "@/inngest/channels/meta";

export const metaExecutor = createAiExecutor("meta", metaChannel);
