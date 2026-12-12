import type { NodeExecutor } from "@/features/executions/types";
import { ifChannel } from "@/inngest/channels/if";
import { parseNodeData, runConditionStep } from "../../lib/condition-executor";
import {
  ConditionTypeError,
  evaluateGroup,
} from "../../lib/conditions/evaluate";
import { ifConditionsDataSchema } from "../../lib/conditions/schema";
import { IF_FALSE_HANDLE, IF_TRUE_HANDLE } from "../../lib/handles";

export const ifExecutor: NodeExecutor = async ({
  data,
  nodeId,
  context,
  publish,
}) => {
  const activeHandle = await runConditionStep(
    "If node",
    (status) => publish(ifChannel().status({ nodeId, status })),
    () => {
      // Legacy `condition` strings were eval'd as JS; they are never executed now.
      if (data.conditions == null) {
        throw new ConditionTypeError(
          data.condition
            ? "this condition uses the old expression format. Open the node and rebuild it with the condition builder."
            : "no conditions configured",
        );
      }
      const { conditions } = parseNodeData(ifConditionsDataSchema, data);
      return evaluateGroup(conditions, context)
        ? IF_TRUE_HANDLE
        : IF_FALSE_HANDLE;
    },
  );
  return { context, activeHandle };
};
