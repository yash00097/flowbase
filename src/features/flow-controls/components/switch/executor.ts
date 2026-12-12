import type { NodeExecutor } from "@/features/executions/types";
import { switchChannel } from "@/inngest/channels/switch";
import { parseNodeData, runConditionStep } from "../../lib/condition-executor";
import { evaluateGroup } from "../../lib/conditions/evaluate";
import { switchDataSchema } from "../../lib/conditions/schema";
import {
  SWITCH_FALLBACK_HANDLE,
  SWITCH_NONE_HANDLE,
  switchRuleHandle,
} from "../../lib/handles";

export const switchExecutor: NodeExecutor = async ({
  data,
  nodeId,
  context,
  publish,
}) => {
  const activeHandle = await runConditionStep(
    "Switch node",
    (status) => publish(switchChannel().status({ nodeId, status })),
    () => {
      const { rules, fallback } = parseNodeData(switchDataSchema, data);
      const match = rules.find((rule) =>
        evaluateGroup(rule.conditions, context),
      );
      if (match) return switchRuleHandle(match.id);
      return fallback === "extra" ? SWITCH_FALLBACK_HANDLE : SWITCH_NONE_HANDLE;
    },
  );
  return { context, activeHandle };
};
