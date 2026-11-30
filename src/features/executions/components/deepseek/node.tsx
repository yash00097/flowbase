"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { DEEPSEEK_CHANNEL_NAME } from "@/inngest/channels/deepseek";
import type { AiNodeData } from "../../lib/ai-providers";
import { AiNode } from "../ai/ai-node";
import { fetchDeepSeekRealtimeToken } from "./actions";

export const DeepSeekNode = memo((props: NodeProps<Node<AiNodeData>>) => (
  <AiNode
    {...props}
    provider="deepseek"
    channelName={DEEPSEEK_CHANNEL_NAME}
    refreshToken={fetchDeepSeekRealtimeToken}
  />
));

DeepSeekNode.displayName = "DeepSeekNode";
