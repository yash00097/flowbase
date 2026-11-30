"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { META_CHANNEL_NAME } from "@/inngest/channels/meta";
import type { AiNodeData } from "../../lib/ai-providers";
import { AiNode } from "../ai/ai-node";
import { fetchMetaRealtimeToken } from "./actions";

export const MetaNode = memo((props: NodeProps<Node<AiNodeData>>) => (
  <AiNode
    {...props}
    provider="meta"
    channelName={META_CHANNEL_NAME}
    refreshToken={fetchMetaRealtimeToken}
  />
));

MetaNode.displayName = "MetaNode";
