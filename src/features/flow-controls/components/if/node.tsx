"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { memo, useCallback, useState } from "react";
import { useNodeStatus } from "@/features/executions/hooks/use-node-status";
import { IF_CHANNEL_NAME } from "@/inngest/channels/if";
import type { ConditionGroup } from "../../lib/conditions/schema";
import { describeConditions, LEGACY_IF_DESCRIPTION } from "../../lib/describe";
import { BaseFlowControlNode } from "../base-flow-control-node";
import { fetchIfRealtimeToken } from "./actions";
import { IfDialog, type IfFormValues } from "./dialog";

type IfNodeData = {
  condition?: string;
  conditions?: ConditionGroup;
};

type IfNodeType = Node<IfNodeData>;

const describeIf = ({ condition, conditions }: IfNodeData = {}) =>
  !conditions && condition
    ? LEGACY_IF_DESCRIPTION
    : describeConditions(conditions);

export const IfNode = memo((props: NodeProps<IfNodeType>) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { setNodes } = useReactFlow();

  const status = useNodeStatus({
    nodeId: props.id,
    channel: IF_CHANNEL_NAME,
    topic: "status",
    refreshToken: fetchIfRealtimeToken,
  });

  const handleOpenSettings = useCallback(() => setDialogOpen(true), []);

  const handleSubmit = useCallback(
    (values: IfFormValues) => {
      setNodes((nodes) =>
        nodes.map((node) => {
          if (node.id !== props.id) return node;
          const { condition: _legacy, ...rest } = node.data;
          return { ...node, data: { ...rest, conditions: values.conditions } };
        }),
      );
    },
    [props.id, setNodes],
  );

  return (
    <>
      <IfDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        defaultValues={props.data}
      />
      <BaseFlowControlNode
        {...props}
        id={props.id}
        icon="/logos/if.svg"
        name="If Logic"
        status={status}
        description={describeIf(props.data)}
        onSettings={handleOpenSettings}
        onDoubleClick={handleOpenSettings}
      />
    </>
  );
});

IfNode.displayName = "IfNode";
