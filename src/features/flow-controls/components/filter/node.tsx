"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { memo, useCallback, useState } from "react";
import { useNodeStatus } from "@/features/executions/hooks/use-node-status";
import { FILTER_CHANNEL_NAME } from "@/inngest/channels/filter";
import type { ConditionGroup } from "../../lib/conditions/schema";
import { describeConditions } from "../../lib/describe";
import { FILTER_PASS_HANDLE } from "../../lib/handles";
import { BaseFlowControlNode } from "../base-flow-control-node";
import { fetchFilterRealtimeToken } from "./actions";
import { FilterDialog, type FilterFormValues } from "./dialog";

type FilterNodeData = {
  conditions?: ConditionGroup;
};

type FilterNodeType = Node<FilterNodeData>;

const OUTPUTS = [{ id: FILTER_PASS_HANDLE }];

export const FilterNode = memo((props: NodeProps<FilterNodeType>) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { setNodes } = useReactFlow();

  const status = useNodeStatus({
    nodeId: props.id,
    channel: FILTER_CHANNEL_NAME,
    topic: "status",
    refreshToken: fetchFilterRealtimeToken,
  });

  const handleOpenSettings = useCallback(() => setDialogOpen(true), []);

  const handleSubmit = useCallback(
    ({ conditions }: FilterFormValues) => {
      setNodes((nodes) =>
        nodes.map((node) =>
          node.id === props.id
            ? { ...node, data: { ...node.data, conditions } }
            : node,
        ),
      );
    },
    [props.id, setNodes],
  );

  return (
    <>
      <FilterDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        defaultValues={props.data}
      />
      <BaseFlowControlNode
        {...props}
        icon="/logos/filter.svg"
        name="Filter"
        status={status}
        description={describeConditions(props.data?.conditions)}
        outputs={OUTPUTS}
        onSettings={handleOpenSettings}
        onDoubleClick={handleOpenSettings}
      />
    </>
  );
});

FilterNode.displayName = "FilterNode";
