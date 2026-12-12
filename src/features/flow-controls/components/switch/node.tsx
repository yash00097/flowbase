"use client";

import {
  type Node,
  type NodeProps,
  useReactFlow,
  useUpdateNodeInternals,
} from "@xyflow/react";
import { memo, useCallback, useEffect, useState } from "react";
import { useNodeStatus } from "@/features/executions/hooks/use-node-status";
import { SWITCH_CHANNEL_NAME } from "@/inngest/channels/switch";
import type { SwitchData } from "../../lib/conditions/schema";
import { describeSwitch } from "../../lib/describe";
import {
  pruneSwitchEdges,
  SWITCH_FALLBACK_HANDLE,
  switchOutputIds,
} from "../../lib/handles";
import { BaseFlowControlNode } from "../base-flow-control-node";
import { fetchSwitchRealtimeToken } from "./actions";
import { SwitchDialog } from "./dialog";

type SwitchNodeData = Partial<SwitchData>;

type SwitchNodeType = Node<SwitchNodeData>;

export const SwitchNode = memo((props: NodeProps<SwitchNodeType>) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { setNodes, setEdges } = useReactFlow();
  const updateNodeInternals = useUpdateNodeInternals();

  const status = useNodeStatus({
    nodeId: props.id,
    channel: SWITCH_CHANNEL_NAME,
    topic: "status",
    refreshToken: fetchSwitchRealtimeToken,
  });

  const rules = props.data?.rules ?? [];
  const outputs = switchOutputIds({
    rules,
    fallback: props.data?.fallback ?? "none",
  }).map((id, i) =>
    id === SWITCH_FALLBACK_HANDLE
      ? { id, label: props.data?.fallbackName || "Fallback" }
      : { id, label: rules[i]?.outputName || `Rule ${i + 1}` },
  );
  const outputIdsKey = outputs.map((o) => o.id).join(",");

  // biome-ignore lint/correctness/useExhaustiveDependencies: outputIdsKey is the trigger; handles must be re-measured when the output set changes.
  useEffect(() => {
    updateNodeInternals(props.id);
  }, [props.id, outputIdsKey, updateNodeInternals]);

  const handleOpenSettings = useCallback(() => setDialogOpen(true), []);

  const handleSubmit = useCallback(
    (values: SwitchData) => {
      setNodes((nodes) =>
        nodes.map((node) =>
          node.id === props.id
            ? { ...node, data: { ...node.data, ...values } }
            : node,
        ),
      );
      setEdges((edges) =>
        pruneSwitchEdges(edges, props.id, new Set(switchOutputIds(values))),
      );
    },
    [props.id, setNodes, setEdges],
  );

  return (
    <>
      <SwitchDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        defaultValues={props.data}
      />
      <BaseFlowControlNode
        {...props}
        icon="/logos/switch.svg"
        name="Switch"
        status={status}
        description={describeSwitch(props.data)}
        outputs={outputs}
        onSettings={handleOpenSettings}
        onDoubleClick={handleOpenSettings}
      />
    </>
  );
});

SwitchNode.displayName = "SwitchNode";
