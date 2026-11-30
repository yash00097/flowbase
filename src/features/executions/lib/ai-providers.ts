import { z } from "zod";
import { CredentialType } from "@/generated/prisma";

export type AiProviderId =
  | "openai"
  | "anthropic"
  | "gemini"
  | "deepseek"
  | "xai"
  | "moonshot"
  | "qwen"
  | "meta";

export type AiProviderConfig = {
  label: string;
  logo: string;
  credentialType: CredentialType;
  models: readonly [string, ...string[]];
};

export const AI_PROVIDERS: Record<AiProviderId, AiProviderConfig> = {
  openai: {
    label: "OpenAI",
    logo: "/logos/openai.svg",
    credentialType: CredentialType.OPENAI,
    models: ["gpt-6.2-sol", "gpt-6.2-astra", "gpt-6-luna"],
  },
  anthropic: {
    label: "Anthropic",
    logo: "/logos/anthropic.svg",
    credentialType: CredentialType.ANTHROPIC,
    models: ["claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"],
  },
  gemini: {
    label: "Gemini",
    logo: "/logos/gemini.svg",
    credentialType: CredentialType.GEMINI,
    models: [
      "gemini-3.5-flash-lite",
      "gemini-4-hydrogen",
      "gemini-4-carbon",
      "gemini-4-argon",
    ],
  },
  deepseek: {
    label: "DeepSeek",
    logo: "/logos/deepseek.svg",
    credentialType: CredentialType.DEEPSEEK,
    models: ["deepseek-flash", "deepseek-v4-pro"],
  },
  xai: {
    label: "Grok",
    logo: "/logos/xai.svg",
    credentialType: CredentialType.XAI,
    models: ["grok-4.7"],
  },
  moonshot: {
    label: "Kimi",
    logo: "/logos/moonshot.svg",
    credentialType: CredentialType.MOONSHOT,
    models: ["kimi-k3.1-pro", "kimi-k3.1-pro-highspeed"],
  },
  qwen: {
    label: "Qwen",
    logo: "/logos/qwen.svg",
    credentialType: CredentialType.QWEN,
    models: ["qwen4-max", "qwen3.8-flash"],
  },
  meta: {
    label: "Meta Muse",
    logo: "/logos/meta.svg",
    credentialType: CredentialType.META,
    models: ["muse-spark-1.3"],
  },
};

export const modelIdSchema = z
  .string()
  .trim()
  .min(1, "Model is required")
  .max(100, "Model ID must be 100 characters or fewer")
  .regex(
    /^[A-Za-z0-9._:-]+$/,
    "Model ID may only contain letters, numbers, . _ : -",
  );

export const resolveModel = (provider: AiProviderId, model?: string): string =>
  model?.trim() || AI_PROVIDERS[provider].models[0];

export const isPresetModel = (provider: AiProviderId, model: string): boolean =>
  AI_PROVIDERS[provider].models.includes(model);

export type AiNodeData = {
  variableName?: string;
  credentialId?: string;
  systemPrompt?: string;
  userPrompt?: string;
  model?: string;
};
