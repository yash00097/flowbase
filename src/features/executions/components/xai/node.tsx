"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { XAI_CHANNEL_NAME } from "@/inngest/channels/xai";
import type { AiNodeData } from "../../lib/ai-providers";
import { AiNode } from "../ai/ai-node";
import { fetchXaiRealtimeToken } from "./actions";

export const XaiNode = memo((props: NodeProps<Node<AiNodeData>>) => (
  <AiNode
    {...props}
    provider="xai"
    channelName={XAI_CHANNEL_NAME}
    refreshToken={fetchXaiRealtimeToken}
  />
));

XaiNode.displayName = "XaiNode";
