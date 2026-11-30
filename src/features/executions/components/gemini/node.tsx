"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { GEMINI_CHANNEL_NAME } from "@/inngest/channels/gemini";
import type { AiNodeData } from "../../lib/ai-providers";
import { AiNode } from "../ai/ai-node";
import { fetchGeminiRealtimeToken } from "./actions";

export const GeminiNode = memo((props: NodeProps<Node<AiNodeData>>) => (
  <AiNode
    {...props}
    provider="gemini"
    channelName={GEMINI_CHANNEL_NAME}
    refreshToken={fetchGeminiRealtimeToken}
  />
));

GeminiNode.displayName = "GeminiNode";
