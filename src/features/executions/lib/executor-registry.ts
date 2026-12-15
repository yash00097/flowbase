import { filterExecutor } from "@/features/flow-controls/components/filter/executor";
import { ifExecutor } from "@/features/flow-controls/components/if/executor";
import { switchExecutor } from "@/features/flow-controls/components/switch/executor";
import { gmailTriggerExecutor } from "@/features/triggers/components/gmail-trigger/executor";
import { googleFormTriggerExecutor } from "@/features/triggers/components/google-form-trigger/executor";
import { manualTriggerExecutor } from "@/features/triggers/components/manual-trigger/executor";
import { scheduleTriggerExecutor } from "@/features/triggers/components/schedule-trigger/executor";
import { stripeTriggerExecutor } from "@/features/triggers/components/stripe-trigger/executor";
import { webhookTriggerExecutor } from "@/features/triggers/components/webhook-trigger/executor";
import { NodeType } from "@/generated/prisma";
import { anthropicExecutor } from "../components/anthropic/executor";
import { deepseekExecutor } from "../components/deepseek/executor";
import { discordExecutor } from "../components/discord/executor";
import { geminiExecutor } from "../components/gemini/executor";
import { googleChatExecutor } from "../components/google-chat/executor";
import { HttpRequestExecutor } from "../components/http-request/executor";
import { mattermostExecutor } from "../components/mattermost/executor";
import { metaExecutor } from "../components/meta/executor";
import { moonshotExecutor } from "../components/moonshot/executor";
import { openaiExecutor } from "../components/openai/executor";
import { qwenExecutor } from "../components/qwen/executor";
import { slackExecutor } from "../components/slack/executor";
import { telegramExecutor } from "../components/telegram/executor";
import { whatsappExecutor } from "../components/whatsapp/executor";
import { xaiExecutor } from "../components/xai/executor";
import type { NodeExecutor } from "../types";

export const executorRegistry: Record<NodeType, NodeExecutor> = {
  [NodeType.INITIAL]: manualTriggerExecutor,
  [NodeType.MANUAL_TRIGGER]: manualTriggerExecutor,
  [NodeType.HTTP_REQUEST]: HttpRequestExecutor,
  [NodeType.GOOGLE_FORM_TRIGGER]: googleFormTriggerExecutor,
  [NodeType.GMAIL_TRIGGER]: gmailTriggerExecutor,
  [NodeType.STRIPE_TRIGGER]: stripeTriggerExecutor,
  [NodeType.GEMINI]: geminiExecutor,
  [NodeType.OPENAI]: openaiExecutor,
  [NodeType.ANTHROPIC]: anthropicExecutor,
  [NodeType.DISCORD]: discordExecutor,
  [NodeType.WHATSAPP]: whatsappExecutor,
  [NodeType.SLACK]: slackExecutor,
  [NodeType.TELEGRAM]: telegramExecutor,
  [NodeType.GOOGLE_CHAT]: googleChatExecutor,
  [NodeType.MATTERMOST]: mattermostExecutor,
  [NodeType.WEBHOOK_TRIGGER]: webhookTriggerExecutor,
  [NodeType.IF]: ifExecutor,
  [NodeType.DEEPSEEK]: deepseekExecutor,
  [NodeType.XAI]: xaiExecutor,
  [NodeType.MOONSHOT]: moonshotExecutor,
  [NodeType.QWEN]: qwenExecutor,
  [NodeType.META]: metaExecutor,
  [NodeType.FILTER]: filterExecutor,
  [NodeType.SWITCH]: switchExecutor,
  // Node data is untrusted JSON; the executor tolerates missing fields.
  [NodeType.SCHEDULE_TRIGGER]: scheduleTriggerExecutor as NodeExecutor,
};

export const getExecutor = (type: NodeType): NodeExecutor => {
  const executor = executorRegistry[type];
  if (!executor) {
    throw new Error(`No executor found for node type: ${type}`);
  }
  return executor;
};
