import { FREE_TIER_LIMITS } from "@/config/constants";
import prisma from "@/lib/db";

// Atomic increment-then-check. Upsert guarantees one row per (userId, yearMonth);
// `increment` is a DB-level atomic op, so concurrent dispatches cannot both pass
// the limit by racing on a read-then-write.
export async function incrementExecutionUsage(
  userId: string,
): Promise<{ count: number; overLimit: boolean; resetsAt: Date }> {
  const now = new Date();
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const resetsAt = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const { count } = await prisma.executionUsage.upsert({
    where: { userId_yearMonth: { userId, yearMonth } },
    create: { userId, yearMonth, count: 1 },
    update: { count: { increment: 1 } },
  });

  return {
    count,
    overLimit: count > FREE_TIER_LIMITS.executionsPerMonth,
    resetsAt,
  };
}
