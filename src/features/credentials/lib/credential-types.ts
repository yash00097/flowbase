import { AI_PROVIDERS } from "@/features/executions/lib/ai-providers";
import { CredentialType } from "@/generated/prisma";

export type CredentialCategory = "ai" | "messaging";

export type CredentialTypeConfig = {
  type: CredentialType;
  category: CredentialCategory;
  label: string;
  logo: string;
  valueLabel: string;
  valuePlaceholder: string;
  defaultName: string;
  docs?: { url: string; text: string };
  validateValue?: (value: string) => string | null;
};

const aiKey = (
  type: CredentialType,
  logo: string,
  label: string,
  defaultName: string,
  valuePlaceholder: string,
  docs?: CredentialTypeConfig["docs"],
): CredentialTypeConfig => ({
  type,
  category: "ai",
  label,
  logo,
  valueLabel: "API Key",
  valuePlaceholder,
  defaultName,
  docs,
});

const messagingWebhook = (
  type: CredentialType,
  label: string,
  logo: string,
  valuePlaceholder: string,
  docs: CredentialTypeConfig["docs"],
  isValidUrl: (url: URL) => boolean,
): CredentialTypeConfig => ({
  type,
  category: "messaging",
  label,
  logo,
  valueLabel: "Webhook URL",
  valuePlaceholder,
  defaultName: `${label} webhook`,
  docs,
  validateValue: (value) => {
    let url: URL;
    try {
      url = new URL(value.trim());
    } catch {
      return "Enter a valid URL";
    }
    if (url.protocol !== "https:") return "Webhook URL must use https";
    if (url.username || url.password) return "Enter a valid URL";
    return isValidUrl(url)
      ? null
      : `This doesn't look like a ${label} webhook URL`;
  },
});

const DISCORD_HOSTS = new Set([
  "discord.com",
  "discordapp.com",
  "ptb.discord.com",
  "canary.discord.com",
]);
const SLACK_HOSTS = new Set(["hooks.slack.com"]);
const GOOGLE_CHAT_HOSTS = new Set(["chat.googleapis.com"]);
const SLACK_PATH_PREFIXES = ["/services/", "/triggers/", "/workflows/"];

// Record<CredentialType, ...> makes tsc fail when a new enum value has no entry.
export const CREDENTIAL_TYPES: Record<CredentialType, CredentialTypeConfig> = {
  OPENAI: aiKey(
    CredentialType.OPENAI,
    AI_PROVIDERS.openai.logo,
    "OpenAI",
    "OpenAI key",
    "sk-...",
    {
      url: "https://platform.openai.com/api-keys",
      text: "Create an OpenAI API key",
    },
  ),
  ANTHROPIC: aiKey(
    CredentialType.ANTHROPIC,
    AI_PROVIDERS.anthropic.logo,
    "Anthropic",
    "Anthropic key",
    "sk-ant-...",
    {
      url: "https://console.anthropic.com/settings/keys",
      text: "Create an Anthropic API key",
    },
  ),
  GEMINI: aiKey(
    CredentialType.GEMINI,
    AI_PROVIDERS.gemini.logo,
    "Gemini",
    "Gemini key",
    "AIza...",
    {
      url: "https://aistudio.google.com/apikey",
      text: "Create a Gemini API key",
    },
  ),
  DEEPSEEK: aiKey(
    CredentialType.DEEPSEEK,
    AI_PROVIDERS.deepseek.logo,
    "DeepSeek",
    "DeepSeek key",
    "sk-...",
    {
      url: "https://platform.deepseek.com/api_keys",
      text: "Create a DeepSeek API key",
    },
  ),
  XAI: aiKey(
    CredentialType.XAI,
    AI_PROVIDERS.xai.logo,
    "xAI (Grok)",
    "xAI key",
    "xai-...",
    {
      url: "https://console.x.ai",
      text: "Create an xAI API key",
    },
  ),
  MOONSHOT: aiKey(
    CredentialType.MOONSHOT,
    AI_PROVIDERS.moonshot.logo,
    "Moonshot (Kimi)",
    "Moonshot key",
    "sk-...",
    {
      url: "https://platform.moonshot.ai/console/api-keys",
      text: "Create a Moonshot API key",
    },
  ),
  QWEN: aiKey(
    CredentialType.QWEN,
    AI_PROVIDERS.qwen.logo,
    "Alibaba (Qwen)",
    "Qwen key",
    "sk-...",
  ),
  META: aiKey(
    CredentialType.META,
    AI_PROVIDERS.meta.logo,
    "Meta (Muse)",
    "Meta key",
    "sk-...",
  ),
  TELEGRAM: {
    type: CredentialType.TELEGRAM,
    category: "messaging",
    label: "Telegram",
    logo: "/logos/telegram.svg",
    valueLabel: "Bot Token",
    valuePlaceholder: "123456789:ABC...",
    defaultName: "Telegram bot",
    docs: {
      url: "https://core.telegram.org/bots/tutorial#obtain-your-bot-token",
      text: "Get a bot token from @BotFather",
    },
  },
  DISCORD: messagingWebhook(
    CredentialType.DISCORD,
    "Discord",
    "/logos/discord.svg",
    "https://discord.com/api/webhooks/...",
    {
      url: "https://support.discord.com/hc/en-us/articles/228383668-Intro-to-Webhooks",
      text: "Create a Discord webhook",
    },
    ({ hostname, pathname }) =>
      DISCORD_HOSTS.has(hostname) &&
      /^\/api\/(v\d+\/)?webhooks\//.test(pathname),
  ),
  SLACK: messagingWebhook(
    CredentialType.SLACK,
    "Slack",
    "/logos/slack.svg",
    "https://hooks.slack.com/services/...",
    {
      url: "https://api.slack.com/messaging/webhooks",
      text: "Create a Slack incoming webhook",
    },
    ({ hostname, pathname }) =>
      SLACK_HOSTS.has(hostname) &&
      SLACK_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix)),
  ),
  GOOGLE_CHAT: messagingWebhook(
    CredentialType.GOOGLE_CHAT,
    "Google Chat",
    "/logos/google-chat.svg",
    "https://chat.googleapis.com/v1/spaces/.../messages?key=...&token=...",
    {
      url: "https://developers.google.com/workspace/chat/quickstart/webhooks",
      text: "Create a Google Chat webhook",
    },
    ({ hostname, pathname }) =>
      GOOGLE_CHAT_HOSTS.has(hostname) && pathname.startsWith("/v1/spaces/"),
  ),
  MATTERMOST: messagingWebhook(
    CredentialType.MATTERMOST,
    "Mattermost",
    "/logos/mattermost.svg",
    "https://your-mattermost-server.com/hooks/...",
    {
      url: "https://developers.mattermost.com/integrate/webhooks/incoming/",
      text: "Create a Mattermost incoming webhook",
    },
    // Self-hosted, so any host is allowed here; the SSRF guard runs server-side in public-host.ts.
    ({ pathname }) => pathname.includes("/hooks/"),
  ),
};

export const CREDENTIAL_TYPE_ORDER: readonly CredentialType[] = [
  CredentialType.OPENAI,
  CredentialType.ANTHROPIC,
  CredentialType.GEMINI,
  CredentialType.DEEPSEEK,
  CredentialType.XAI,
  CredentialType.MOONSHOT,
  CredentialType.QWEN,
  CredentialType.META,
  CredentialType.TELEGRAM,
  CredentialType.DISCORD,
  CredentialType.SLACK,
  CredentialType.GOOGLE_CHAT,
  CredentialType.MATTERMOST,
];

export const CREDENTIAL_CATEGORIES: readonly {
  id: CredentialCategory;
  label: string;
}[] = [
  { id: "ai", label: "AI models" },
  { id: "messaging", label: "Messaging" },
];

export const getCredentialTypesByCategory = (category: CredentialCategory) =>
  CREDENTIAL_TYPE_ORDER.map((type) => CREDENTIAL_TYPES[type]).filter(
    (c) => c.category === category,
  );

export const isCredentialType = (value: string): value is CredentialType =>
  value in CREDENTIAL_TYPES;
