import { z } from "zod";
import prisma from "@/lib/db";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const schedulesRouter = createTRPCRouter({
  getStatus: protectedProcedure
    .input(z.object({ nodeId: z.string() }))
    .query(async ({ ctx, input }) => {
      const row = await prisma.scheduleTrigger.findFirst({
        where: { nodeId: input.nodeId, userId: ctx.auth.user.id },
        select: { pausedReason: true, limitedUntil: true, lastFiredAt: true },
      });
      if (!row)
        return {
          state: "pending" as const,
          limitedUntil: null,
          lastFiredAt: null,
        };

      // The tick leaves a stale limitedUntil on the row after a metered fire, so only a future value counts.
      const limitedUntil =
        row.limitedUntil && row.limitedUntil > new Date()
          ? row.limitedUntil
          : null;
      const state =
        row.pausedReason === "failures"
          ? ("paused-failures" as const)
          : limitedUntil
            ? ("limited" as const)
            : ("active" as const);
      return { state, limitedUntil, lastFiredAt: row.lastFiredAt };
    }),

  resume: protectedProcedure
    .input(z.object({ nodeId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      await prisma.scheduleTrigger.updateMany({
        where: { nodeId: input.nodeId, userId: ctx.auth.user.id },
        data: { pausedReason: null, failuresSince: new Date() },
      });
    }),
});
