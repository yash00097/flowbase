"use client";

import { useQuery } from "@tanstack/react-query";
import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { Clock } from "lucide-react";
import { memo, useCallback, useState } from "react";
import { useNodeStatus } from "@/features/executions/hooks/use-node-status";
import { SCHEDULE_TRIGGER_CHANNEL_NAME } from "@/inngest/channels/schedule-trigger";
import { useTRPC } from "@/trpc/client";
import { BaseTriggerNode } from "../base-trigger-node";
import { fetchScheduleTriggerRealtimeToken } from "./actions";
import { ScheduleTriggerDialog } from "./dialog";
import { type ScheduleData, scheduleDataSchema } from "./schedule";
import { describeNode } from "./utils";

type ScheduleNodeType = Node<Record<string, unknown>>;

export const ScheduleTriggerNode = memo(
  (props: NodeProps<ScheduleNodeType>) => {
    const [dialogOpen, setDialogOpen] = useState(false);
    const { setNodes } = useReactFlow();
    const trpc = useTRPC();

    const status = useNodeStatus({
      nodeId: props.id,
      channel: SCHEDULE_TRIGGER_CHANNEL_NAME,
      topic: "status",
      refreshToken: fetchScheduleTriggerRealtimeToken,
    });

    // Paused/limited only matter for a schedule that is on. An unsaved node
    // resolves to "pending", which describeNode treats as no extra state.
    const parsed = scheduleDataSchema.safeParse(props.data);
    const { data: scheduleStatus } = useQuery({
      ...trpc.schedules.getStatus.queryOptions({ nodeId: props.id }),
      enabled: parsed.success && parsed.data.active,
      retry: false,
    });

    const handleOpenSettings = useCallback(() => setDialogOpen(true), []);

    const handleSubmit = useCallback(
      (values: ScheduleData) => {
        setNodes((nodes) =>
          nodes.map((node) =>
            node.id === props.id ? { ...node, data: { ...values } } : node,
          ),
        );
      },
      [props.id, setNodes],
    );

    return (
      <>
        <ScheduleTriggerDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          nodeId={props.id}
          data={props.data}
          onSubmit={handleSubmit}
        />
        <BaseTriggerNode
          {...props}
          icon={Clock}
          name="Schedule"
          description={describeNode(props.data, scheduleStatus)}
          status={status}
          onSettings={handleOpenSettings}
          onDoubleClick={handleOpenSettings}
        />
      </>
    );
  },
);

ScheduleTriggerNode.displayName = "ScheduleTriggerNode";
