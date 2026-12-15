import { InitialNode } from "@/components/initial-node";
import { AnthropicNode } from "@/features/executions/components/anthropic/node";
import { DeepSeekNode } from "@/features/executions/components/deepseek/node";
import { XaiNode } from "@/features/executions/components/xai/node";
import { MoonshotNode } from "@/features/executions/components/moonshot/node";
import { QwenNode } from "@/features/executions/components/qwen/node";
import { MetaNode } from "@/features/executions/components/meta/node";
import { DiscordNode } from "@/features/executions/components/discord/node";
import { GeminiNode } from "@/features/executions/components/gemini/node";
import { HttpRequestNode } from "@/features/executions/components/http-request/node";
import { OpenAiNode } from "@/features/executions/components/openai/node";
import { GoogleChatNode } from "@/features/executions/components/google-chat/node";
import { MattermostNode } from "@/features/executions/components/mattermost/node";
import { SlackNode } from "@/features/executions/components/slack/node";
import { TelegramNode } from "@/features/executions/components/telegram/node";
import { WhatsappNode } from "@/features/executions/components/whatsapp/node";
import { GoogleFormTriggerNode } from "@/features/triggers/components/google-form-trigger/node";
import { ManualTriggerNode } from "@/features/triggers/components/manual-trigger/node";
import { StripeTriggerNode } from "@/features/triggers/components/stripe-trigger/node";
import { webhookTriggerNode } from "@/features/triggers/components/webhook-trigger/node";
import { FilterNode } from "@/features/flow-controls/components/filter/node";
import { IfNode } from "@/features/flow-controls/components/if/node";
import { SwitchNode } from "@/features/flow-controls/components/switch/node";
import { NodeType } from "@/generated/prisma";
import type { NodeTypes } from "@xyflow/react";
import { GmailTriggerNode } from "@/features/triggers/components/gmail-trigger/node";
import { ScheduleTriggerNode } from "@/features/triggers/components/schedule-trigger/node";

export const nodeComponents = {
    [NodeType.INITIAL]: InitialNode,
    [NodeType.MANUAL_TRIGGER]: ManualTriggerNode, 
    [NodeType.HTTP_REQUEST]: HttpRequestNode, 
    [NodeType.GOOGLE_FORM_TRIGGER]: GoogleFormTriggerNode,
    [NodeType.STRIPE_TRIGGER]: StripeTriggerNode,
    [NodeType.GEMINI]: GeminiNode,
    [NodeType.OPENAI]: OpenAiNode,
    [NodeType.ANTHROPIC]: AnthropicNode,
    [NodeType.DISCORD]: DiscordNode,
    [NodeType.WHATSAPP]: WhatsappNode,
    [NodeType.SLACK]: SlackNode,
    [NodeType.TELEGRAM]: TelegramNode,
    [NodeType.GOOGLE_CHAT]: GoogleChatNode,
    [NodeType.MATTERMOST]: MattermostNode,
    [NodeType.WEBHOOK_TRIGGER]: webhookTriggerNode,
    [NodeType.IF]: IfNode,
    [NodeType.FILTER]: FilterNode,
    [NodeType.SWITCH]: SwitchNode,
    [NodeType.GMAIL_TRIGGER]: GmailTriggerNode,
    [NodeType.SCHEDULE_TRIGGER]: ScheduleTriggerNode,
    [NodeType.DEEPSEEK]: DeepSeekNode,
    [NodeType.XAI]: XaiNode,
    [NodeType.MOONSHOT]: MoonshotNode,
    [NodeType.QWEN]: QwenNode,
    [NodeType.META]: MetaNode,
} as const satisfies NodeTypes;

export type RegisteredNodeTypes = keyof typeof nodeComponents;