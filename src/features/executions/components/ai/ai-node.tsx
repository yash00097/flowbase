"use client";

import type { Realtime } from "@inngest/realtime";
import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { memo, useCallback, useState } from "react";
import { useNodeStatus } from "../../hooks/use-node-status";
import {
  AI_PROVIDERS,
  type AiNodeData,
  type AiProviderId,
  resolveModel,
} from "../../lib/ai-providers";
import { BaseExecutionNode } from "../base-execution-node";
import { AiDialog, type AiFormValues } from "./ai-dialog";

type AiNodeProps = NodeProps<Node<AiNodeData>> & {
  provider: AiProviderId;
  channelName: string;
  refreshToken: () => Promise<Realtime.Subscribe.Token>;
};

export const AiNode = memo(
  ({ provider, channelName, refreshToken, ...props }: AiNodeProps) => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const { setNodes } = useReactFlow();
    const { label, logo } = AI_PROVIDERS[provider];

    const nodeStatus = useNodeStatus({
      nodeId: props.id,
      channel: channelName,
      topic: "status",
      refreshToken,
    });

    const handleOpenSettings = useCallback(() => setDialogOpen(true), []);

    const handleSubmit = useCallback(
      (values: AiFormValues) => {
        setNodes((nodes) =>
          nodes.map((node) =>
            node.id === props.id
              ? { ...node, data: { ...node.data, ...values } }
              : node,
          ),
        );
      },
      [props.id, setNodes],
    );

    const nodeData = props.data;
    const description = nodeData?.userPrompt
      ? `${resolveModel(provider, nodeData.model)}: ${nodeData.userPrompt.slice(0, 50)}...`
      : "Not configured";

    return (
      <>
        <AiDialog
          provider={provider}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onSubmit={handleSubmit}
          defaultValues={nodeData}
        />
        <BaseExecutionNode
          {...props}
          id={props.id}
          icon={logo}
          name={label}
          status={nodeStatus}
          description={description}
          onSettings={handleOpenSettings}
          onDoubleClick={handleOpenSettings}
        />
      </>
    );
  },
);

AiNode.displayName = "AiNode";
