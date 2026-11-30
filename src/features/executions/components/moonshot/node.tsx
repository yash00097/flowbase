"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { MOONSHOT_CHANNEL_NAME } from "@/inngest/channels/moonshot";
import type { AiNodeData } from "../../lib/ai-providers";
import { AiNode } from "../ai/ai-node";
import { fetchMoonshotRealtimeToken } from "./actions";

export const MoonshotNode = memo((props: NodeProps<Node<AiNodeData>>) => (
  <AiNode
    {...props}
    provider="moonshot"
    channelName={MOONSHOT_CHANNEL_NAME}
    refreshToken={fetchMoonshotRealtimeToken}
  />
));

MoonshotNode.displayName = "MoonshotNode";
