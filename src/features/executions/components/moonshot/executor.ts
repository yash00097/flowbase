import { createAiExecutor } from "@/features/executions/lib/create-ai-executor";
import { moonshotChannel } from "@/inngest/channels/moonshot";

export const moonshotExecutor = createAiExecutor("moonshot", moonshotChannel);
