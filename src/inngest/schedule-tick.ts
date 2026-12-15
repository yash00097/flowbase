import {
  evaluateSchedule,
  type ScheduleState,
  scheduleDataSchema,
} from "@/features/triggers/components/schedule-trigger/schedule";
import { NodeType } from "@/generated/prisma";
import prisma from "@/lib/db";
import { incrementExecutionUsage } from "@/lib/execution-usage";
import { hasActiveSubscription } from "@/lib/subscription";
import { inngest } from "./client";
import { gateFire } from "./schedule-gate";

type ScheduleEvent = {
  name: "workflows/execute.workflow";
  id: string;
  data: {
    workflowId: string;
    initialData: {
      schedule: {
        nodeId: string;
        source: "schedule";
        scheduledFor: string;
        firedAt: string;
        previousRunAt: string | null;
        cron: string;
        timezone: string;
      };
    };
  };
};

type ActiveNode = {
  id: string;
  workflowId: string;
  data: unknown;
  createdAt: Date;
  workflow: { userId: string };
};

type StateRow = {
  lastSlotAt: Date;
  lastFiredAt: Date | null;
  configKey: string;
  pausedReason: string | null;
  failuresSince: Date;
  limitedUntil: Date | null;
};

const toState = (row: StateRow): ScheduleState => ({
  lastSlotAt: row.lastSlotAt,
  lastFiredAt: row.lastFiredAt,
  configKey: row.configKey,
  pausedReason: row.pausedReason === "failures" ? "failures" : null,
});

async function processNode({
  node,
  row,
  now,
  isPro,
}: {
  node: ActiveNode;
  row: StateRow | undefined;
  now: Date;
  isPro: (userId: string) => Promise<boolean>;
}): Promise<ScheduleEvent | null> {
  const { id: nodeId, workflowId } = node;
  const { userId } = node.workflow;
  const evaluate = (r: StateRow | undefined) =>
    evaluateSchedule({
      data: node.data,
      nodeCreatedAt: node.createdAt,
      now,
      state: r ? toState(r) : null,
    });

  let current = row;
  let decision = evaluate(current);

  if (decision.kind === "baseline") {
    const baseline = {
      workflowId,
      userId,
      configKey: decision.configKey,
      lastSlotAt: decision.lastSlotAt,
      lastFiredAt: null,
      pausedReason: null,
      failuresSince: now,
      limitedUntil: null,
    };
    current = await prisma.scheduleTrigger.upsert({
      where: { nodeId },
      create: { nodeId, ...baseline },
      update: baseline,
    });
    decision = evaluate(current);
  }

  if (decision.kind === "invalid") {
    console.error("[schedule-tick]", nodeId, decision.error);
    return null;
  }
  if (decision.kind === "paused" || decision.kind === "skip") {
    await prisma.scheduleTrigger.update({
      where: { nodeId },
      data: { lastSlotAt: decision.slot },
    });
    return null;
  }
  if (decision.kind !== "due" || !current) return null;

  const { slot } = decision;
  const claim = await prisma.scheduleTrigger.updateMany({
    where: { nodeId, lastSlotAt: current.lastSlotAt },
    data: { lastSlotAt: slot, workflowId, userId },
  });
  if (claim.count !== 1) return null;

  const history = await prisma.execution.findMany({
    where: {
      workflowId,
      inngestEventId: { startsWith: `schedule-${nodeId}-` },
      startedAt: { gt: current.failuresSince },
    },
    orderBy: { startedAt: "desc" },
    take: 10,
    select: { status: true, startedAt: true },
  });

  const gate = gateFire({
    history,
    now,
    isPro: await isPro(userId),
    limitedUntil: current.limitedUntil,
  });

  let clearLimit = false;
  switch (gate.kind) {
    case "skip-overlap":
    case "skip-limited":
      return null;
    case "pause-failures":
      await prisma.scheduleTrigger.update({
        where: { nodeId },
        data: { pausedReason: "failures" },
      });
      return null;
    case "meter": {
      const { overLimit, resetsAt } = await incrementExecutionUsage(userId);
      if (overLimit) {
        await prisma.scheduleTrigger.update({
          where: { nodeId },
          data: { limitedUntil: resetsAt },
        });
        return null;
      }
      break;
    }
    case "fire":
      clearLimit = gate.clearLimit;
      break;
  }

  await prisma.scheduleTrigger.update({
    where: { nodeId },
    data: { lastFiredAt: slot, ...(clearLimit && { limitedUntil: null }) },
  });

  const { cron, timezone } = scheduleDataSchema.parse(node.data);
  return {
    name: "workflows/execute.workflow",
    id: `schedule-${nodeId}-${slot.toISOString()}`,
    data: {
      workflowId,
      initialData: {
        schedule: {
          nodeId,
          source: "schedule",
          scheduledFor: slot.toISOString(),
          firedAt: now.toISOString(),
          previousRunAt: current.lastFiredAt?.toISOString() ?? null,
          cron,
          timezone,
        },
      },
    },
  };
}

async function evaluateSchedules(): Promise<ScheduleEvent[]> {
  const now = new Date();

  // WHY: deliberate cross-user system query, the documented exception to userId scoping.
  const nodes = await prisma.node.findMany({
    where: {
      type: NodeType.SCHEDULE_TRIGGER,
      data: { path: ["active"], equals: true },
    },
    select: {
      id: true,
      workflowId: true,
      data: true,
      createdAt: true,
      workflow: { select: { userId: true } },
    },
  });
  const activeIds = nodes.map((n) => n.id);

  await prisma.scheduleTrigger.deleteMany({
    where: { nodeId: { notIn: activeIds } },
  });

  const rows = await prisma.scheduleTrigger.findMany({
    where: { nodeId: { in: activeIds } },
  });
  const rowByNode = new Map(rows.map((r) => [r.nodeId, r]));

  const proByUser = new Map<string, Promise<boolean>>();
  const isPro = (userId: string) => {
    const cached = proByUser.get(userId);
    if (cached) return cached;
    const lookup = hasActiveSubscription(userId);
    proByUser.set(userId, lookup);
    return lookup;
  };

  const events: ScheduleEvent[] = [];
  for (const node of nodes) {
    try {
      const event = await processNode({
        node,
        row: rowByNode.get(node.id),
        now,
        isPro,
      });
      if (event) events.push(event);
    } catch (err) {
      console.error("[schedule-tick]", node.id, err);
    }
  }
  return events;
}

export const scheduleTick = inngest.createFunction(
  { id: "schedule-tick", concurrency: { limit: 1 } },
  { cron: "* * * * *" },
  async ({ step }) => {
    const events = await step.run("evaluate-schedules", evaluateSchedules);
    if (events.length) await step.sendEvent("fire-schedules", events);
    return { fired: events.length };
  },
);
