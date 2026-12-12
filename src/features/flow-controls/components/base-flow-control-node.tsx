"use client";

import { type NodeProps, Position, useReactFlow } from "@xyflow/react";
import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import { Fragment, memo, type ReactNode } from "react";
import { BaseNode, BaseNodeContent } from "@/components/react-flow/base-node";
import { BaseHandle } from "@/components/react-flow/base-handle";
import { WorkflowNode } from "@/components/workflow-node";
import { type NodeStatus, NodeStatusIndicator } from "@/components/react-flow/node-status-indicator";
import { IF_FALSE_HANDLE, IF_TRUE_HANDLE } from "../lib/handles";

export type FlowControlOutput = {
  id: string;
  label?: string;
  className?: string;
  top?: string;
};

const DEFAULT_OUTPUTS: FlowControlOutput[] = [
  {
    id: IF_TRUE_HANDLE,
    top: "30%",
    className: "border-emerald-500! bg-emerald-100!",
  },
  {
    id: IF_FALSE_HANDLE,
    top: "70%",
    className: "border-red-400! bg-red-100!",
  },
];

interface BaseFlowControlNodeProps extends NodeProps {
  icon: LucideIcon | string;
  name: string;
  description?: string;
  children?: ReactNode;
  status?: NodeStatus;
  onSettings?: () => void;
  onDoubleClick?: () => void;
  outputs?: FlowControlOutput[];
}

export const BaseFlowControlNode = memo(
  ({
    id,
    icon: Icon,
    name,
    description,
    children,
    status = "initial",
    onSettings,
    onDoubleClick,
    outputs = DEFAULT_OUTPUTS,
  }: BaseFlowControlNodeProps) => {
    const { setNodes, setEdges } = useReactFlow();

    const handleDelete = () => {
      setNodes((nodes) => nodes.filter((node) => node.id !== id));
      setEdges((edges) =>
        edges.filter((edge) => edge.source !== id && edge.target !== id),
      );
    };

    const n = outputs.length;
    const tops = outputs.map(
      (o, i) => o.top ?? `${((i + 1) / (n + 1)) * 100}%`,
    );

    return (
      <WorkflowNode
        name={name}
        description={description}
        onSettings={onSettings}
        onDelete={handleDelete}
      >
        <NodeStatusIndicator status={status} variant="border">
          <BaseNode
            onDoubleClick={onDoubleClick}
            status={status}
            style={{ minHeight: n > 3 ? n * 20 : undefined }}
          >
            <BaseNodeContent
              className={outputs.some((o) => o.label) ? "pr-18" : undefined}
            >
              {typeof Icon === "string" ? (
                <Image src={Icon} alt={name} width={16} height={16} />
              ) : (
                <Icon className="size-4 text-muted-foreground" />
              )}
              {children}

              {/* Single input — left centre (identical to BaseExecutionNode) */}
              <BaseHandle id="target-1" type="target" position={Position.Left} />

              {/*
               * Outputs sit on the right edge. style.top overrides ReactFlow's
               * default centre (If: true 30% / false 70%, green and red dots).
               */}
              {outputs.map((o, i) => (
                <Fragment key={o.id}>
                  <BaseHandle
                    id={o.id}
                    type="source"
                    position={Position.Right}
                    style={{ top: tops[i] }}
                    className={o.className}
                  />
                  {o.label && (
                    <span
                      className="pointer-events-none absolute right-3 max-w-14 -translate-y-1/2 truncate text-right text-[10px] text-muted-foreground"
                      style={{ top: tops[i] }}
                    >
                      {o.label}
                    </span>
                  )}
                </Fragment>
              ))}
            </BaseNodeContent>
          </BaseNode>
        </NodeStatusIndicator>
      </WorkflowNode>
    );
  },
);

BaseFlowControlNode.displayName = "BaseFlowControlNode";