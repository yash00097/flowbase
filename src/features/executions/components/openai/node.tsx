"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { OPENAI_CHANNEL_NAME } from "@/inngest/channels/openai";
import type { AiNodeData } from "../../lib/ai-providers";
import { AiNode } from "../ai/ai-node";
import { fetchOpenAiRealtimeToken } from "./actions";

export const OpenAiNode = memo((props: NodeProps<Node<AiNodeData>>) => (
  <AiNode
    {...props}
    provider="openai"
    channelName={OPENAI_CHANNEL_NAME}
    refreshToken={fetchOpenAiRealtimeToken}
  />
));

OpenAiNode.displayName = "OpenAiNode";
