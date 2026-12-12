import type { NodeExecutor } from "@/features/executions/types";
import { filterChannel } from "@/inngest/channels/filter";
import { parseNodeData, runConditionStep } from "../../lib/condition-executor";
import { evaluateGroup } from "../../lib/conditions/evaluate";
import { filterDataSchema } from "../../lib/conditions/schema";
import { FILTER_DROP_HANDLE, FILTER_PASS_HANDLE } from "../../lib/handles";

export const filterExecutor: NodeExecutor = async ({
  data,
  nodeId,
  context,
  publish,
}) => {
  const activeHandle = await runConditionStep(
    "Filter node",
    (status) => publish(filterChannel().status({ nodeId, status })),
    () => {
      const { conditions } = parseNodeData(filterDataSchema, data);
      return evaluateGroup(conditions, context)
        ? FILTER_PASS_HANDLE
        : FILTER_DROP_HANDLE;
    },
  );
  return { context, activeHandle };
};
