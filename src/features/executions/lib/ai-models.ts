import { createAlibaba } from "@ai-sdk/alibaba";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createMoonshotAI } from "@ai-sdk/moonshotai";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createXai } from "@ai-sdk/xai";
import type { LanguageModel } from "ai";
import type { AiProviderId } from "@/features/executions/lib/ai-providers";

export const createAiModel = (
  provider: AiProviderId,
  apiKey: string,
  modelId: string,
): LanguageModel => {
  switch (provider) {
    case "openai":
      return createOpenAI({ apiKey })(modelId);
    case "anthropic":
      return createAnthropic({ apiKey })(modelId);
    case "gemini":
      return createGoogleGenerativeAI({ apiKey })(modelId);
    case "deepseek":
      return createDeepSeek({ apiKey })(modelId);
    case "xai":
      return createXai({ apiKey }).responses(modelId);
    case "moonshot":
      return createMoonshotAI({ apiKey })(modelId);
    case "qwen":
      return createAlibaba({ apiKey })(modelId);
    case "meta":
      return createOpenAICompatible({
        name: "meta",
        baseURL: "https://api.meta.ai/v1",
        apiKey,
      }).chatModel(modelId);
    default: {
      const unknownProvider: never = provider;
      throw new Error(`Unknown AI provider: ${unknownProvider}`);
    }
  }
};
