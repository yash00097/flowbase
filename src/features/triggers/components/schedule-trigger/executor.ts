import type { NodeExecutor } from "@/features/executions/types";
import { scheduleTriggerChannel } from "@/inngest/channels/schedule-trigger";
import type { ScheduleData } from "./schedule";

export const scheduleTriggerExecutor: NodeExecutor<ScheduleData> = async ({
  data,
  nodeId,
  context,
  step,
  publish,
}) => {
  await publish(
    scheduleTriggerChannel().status({
      nodeId,
      status: "loading",
    }),
  );

  const result = await step.run("schedule-trigger", async () => {
    const schedule = context.schedule as { nodeId?: unknown } | undefined;
    if (schedule?.nodeId === nodeId) return context;

    // Not fired by this schedule (editor run or another root trigger): "not-scheduled" is always correct here.
    return {
      ...context,
      schedule: {
        nodeId,
        source: "not-scheduled",
        scheduledFor: null,
        firedAt: new Date().toISOString(),
        previousRunAt: null,
        cron: data.cron ?? "",
        timezone: data.timezone ?? "",
      },
    };
  });

  await publish(
    scheduleTriggerChannel().status({
      nodeId,
      status: "success",
    }),
  );

  return { context: result, activeHandle: "source-1" };
};
