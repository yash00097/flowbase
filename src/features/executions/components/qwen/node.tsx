"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { QWEN_CHANNEL_NAME } from "@/inngest/channels/qwen";
import type { AiNodeData } from "../../lib/ai-providers";
import { AiNode } from "../ai/ai-node";
import { fetchQwenRealtimeToken } from "./actions";

export const QwenNode = memo((props: NodeProps<Node<AiNodeData>>) => (
  <AiNode
    {...props}
    provider="qwen"
    channelName={QWEN_CHANNEL_NAME}
    refreshToken={fetchQwenRealtimeToken}
  />
));

QwenNode.displayName = "QwenNode";
