"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { ANTHROPIC_CHANNEL_NAME } from "@/inngest/channels/anthropic";
import type { AiNodeData } from "../../lib/ai-providers";
import { AiNode } from "../ai/ai-node";
import { fetchAnthropicRealtimeToken } from "./actions";

export const AnthropicNode = memo((props: NodeProps<Node<AiNodeData>>) => (
  <AiNode
    {...props}
    provider="anthropic"
    channelName={ANTHROPIC_CHANNEL_NAME}
    refreshToken={fetchAnthropicRealtimeToken}
  />
));

AnthropicNode.displayName = "AnthropicNode";
