export type RunHistoryRow = {
  status: "RUNNING" | "SUCCESS" | "FAILED";
  startedAt: Date;
};

export type GateDecision =
  | { kind: "skip-overlap" }
  | { kind: "pause-failures" }
  | { kind: "skip-limited" }
  | { kind: "fire"; clearLimit: boolean }
  | { kind: "meter" };

const OVERLAP_WINDOW_MS = 24 * 60 * 60 * 1000;
const FAILURE_PAUSE_STREAK = 3;

export function gateFire({
  history,
  now,
  failuresSince,
  isPro,
  limitedUntil,
}: {
  history: RunHistoryRow[];
  now: Date;
  failuresSince: Date;
  isPro: boolean;
  limitedUntil: Date | null;
}): GateDecision {
  if (
    history.some(
      (r) =>
        r.status === "RUNNING" &&
        now.getTime() - r.startedAt.getTime() < OVERLAP_WINDOW_MS,
    )
  ) {
    return { kind: "skip-overlap" };
  }

  const newestCompleted = history
    .filter(
      (r) =>
        r.status !== "RUNNING" &&
        r.startedAt.getTime() > failuresSince.getTime(),
    )
    .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
    .slice(0, FAILURE_PAUSE_STREAK);
  if (
    newestCompleted.length === FAILURE_PAUSE_STREAK &&
    newestCompleted.every((r) => r.status === "FAILED")
  ) {
    return { kind: "pause-failures" };
  }

  if (isPro) return { kind: "fire", clearLimit: limitedUntil !== null };
  if (limitedUntil && limitedUntil.getTime() > now.getTime()) {
    return { kind: "skip-limited" };
  }
  return { kind: "meter" };
}
