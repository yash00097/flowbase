"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { memo, useState } from "react";
import { GOOGLE_CHAT_CHANNEL_NAME } from "@/inngest/channels/google-chat";
import { useNodeStatus } from "../../hooks/use-node-status";
import { BaseExecutionNode } from "../base-execution-node";
import { fetchGoogleChatRealtimeToken } from "./actions";
import { GoogleChatDialog, type GoogleChatFormValues } from "./dialog";

type GoogleChatNodeData = {
  variableName?: string;
  credentialId?: string;
  webhookUrl?: string;
  content?: string;
};

type GoogleChatNodeType = Node<GoogleChatNodeData>;

export const GoogleChatNode = memo((props: NodeProps<GoogleChatNodeType>) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { setNodes } = useReactFlow();

  const NodeStatus = useNodeStatus({
    nodeId: props.id,
    channel: GOOGLE_CHAT_CHANNEL_NAME,
    topic: "status",
    refreshToken: fetchGoogleChatRealtimeToken,
  });
  const handleOpenSettings = () => {
    setDialogOpen(true);
  };

  const handleSubmit = (values: GoogleChatFormValues) => {
    setNodes((nodes) =>
      nodes.map((node) => {
        if (node.id === props.id) {
          return {
            ...node,
            data: {
              ...node.data,
              ...values,
              webhookUrl: undefined,
            },
          };
        }

        return node;
      }),
    );
  };

  const nodeData = props.data;
  const description = nodeData?.content
    ? `Send: ${nodeData.content.slice(0, 50)}...`
    : "Not configured";

  return (
    <>
      <GoogleChatDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        defaultValues={nodeData}
        legacyWebhookUrl={nodeData.webhookUrl}
      />
      <BaseExecutionNode
        {...props}
        id={props.id}
        icon="/logos/google-chat.svg"
        name="Google Chat"
        status={NodeStatus}
        description={description}
        onSettings={handleOpenSettings}
        onDoubleClick={handleOpenSettings}
      />
    </>
  );
});

GoogleChatNode.displayName = "GoogleChatNode";
