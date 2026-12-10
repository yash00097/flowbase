"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { memo, useState } from "react";
import { MATTERMOST_CHANNEL_NAME } from "@/inngest/channels/mattermost";
import { useNodeStatus } from "../../hooks/use-node-status";
import { BaseExecutionNode } from "../base-execution-node";
import { fetchMattermostRealtimeToken } from "./actions";
import { MattermostDialog, type MattermostFormValues } from "./dialog";

type MattermostNodeData = {
  variableName?: string;
  credentialId?: string;
  webhookUrl?: string;
  content?: string;
};

type MattermostNodeType = Node<MattermostNodeData>;

export const MattermostNode = memo((props: NodeProps<MattermostNodeType>) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { setNodes } = useReactFlow();

  const NodeStatus = useNodeStatus({
    nodeId: props.id,
    channel: MATTERMOST_CHANNEL_NAME,
    topic: "status",
    refreshToken: fetchMattermostRealtimeToken,
  });
  const handleOpenSettings = () => {
    setDialogOpen(true);
  };

  const handleSubmit = (values: MattermostFormValues) => {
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
      <MattermostDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        defaultValues={nodeData}
        legacyWebhookUrl={nodeData.webhookUrl}
      />
      <BaseExecutionNode
        {...props}
        id={props.id}
        icon="/logos/mattermost.svg"
        name="Mattermost"
        status={NodeStatus}
        description={description}
        onSettings={handleOpenSettings}
        onDoubleClick={handleOpenSettings}
      />
    </>
  );
});

MattermostNode.displayName = "MattermostNode";
