import { createAiExecutor } from "@/features/executions/lib/create-ai-executor";
import { geminiChannel } from "@/inngest/channels/gemini";

export const geminiExecutor = createAiExecutor("gemini", geminiChannel);
