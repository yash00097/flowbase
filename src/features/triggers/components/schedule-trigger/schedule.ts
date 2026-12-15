import { type CronExpression, CronExpressionParser } from "cron-parser";
import { z } from "zod";

// Isomorphic: runs in the browser (dialog, node) and in the Inngest tick.
// Only zod and cron-parser may be imported here.

const MINUTE_STEPS = [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30] as const;
const HOUR_STEPS = [1, 2, 3, 4, 6, 8, 12] as const;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type SchedulePreset =
  | { kind: "minutes"; every: (typeof MINUTE_STEPS)[number] }
  | { kind: "hours"; every: (typeof HOUR_STEPS)[number]; minute: number }
  | { kind: "daily"; time: string }
  | { kind: "weekly"; days: number[]; time: string }
  | { kind: "custom" };

export type ScheduleData = {
  cron: string;
  timezone: string;
  active: boolean;
  preset?: SchedulePreset;
};

export type ScheduleState = {
  lastSlotAt: Date;
  lastFiredAt: Date | null;
  configKey: string;
  pausedReason: "failures" | null;
};

export type ScheduleDecision =
  | { kind: "invalid"; error: string }
  | { kind: "baseline"; lastSlotAt: Date; configKey: string }
  | { kind: "idle" }
  | { kind: "paused"; slot: Date }
  | { kind: "skip"; slot: Date; reason: "dst" }
  | { kind: "due"; slot: Date };

type CronConfig = Pick<ScheduleData, "cron" | "timezone">;

export function isValidTimezone(tz: string): boolean {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const cronFields = (cron: string) => cron.trim().split(/\s+/);

const parseCron = ({ cron, timezone }: CronConfig, currentDate: Date) =>
  CronExpressionParser.parse(cron.trim(), { tz: timezone, currentDate });

const cronError = (config: CronConfig): string | null => {
  if (cronFields(config.cron).length !== 5)
    return "Cron must have exactly 5 fields (minute hour day month weekday)";
  try {
    parseCron(config, new Date());
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : "Invalid cron expression";
  }
};

const timeSchema = z.string().regex(TIME_RE, "Use HH:mm");

const presetSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("minutes"), every: z.literal(MINUTE_STEPS) }),
  z.object({
    kind: z.literal("hours"),
    every: z.literal(HOUR_STEPS),
    minute: z.number().int().min(0).max(59),
  }),
  z.object({ kind: z.literal("daily"), time: timeSchema }),
  z.object({
    kind: z.literal("weekly"),
    days: z.array(z.number().int().min(0).max(6)).min(1),
    time: timeSchema,
  }),
  z.object({ kind: z.literal("custom") }),
]);

export const scheduleDataSchema: z.ZodType<ScheduleData> = z
  .object({
    cron: z.string(),
    timezone: z.string().refine(isValidTimezone, "Unknown timezone"),
    active: z.boolean(),
    preset: presetSchema.optional(),
  })
  .superRefine((data, ctx) => {
    const error = cronError(data);
    if (error) ctx.addIssue({ code: "custom", path: ["cron"], message: error });
  });

const sortedDays = (days: number[]) => [...new Set(days)].sort((a, b) => a - b);

export function compilePreset(
  p: Exclude<SchedulePreset, { kind: "custom" }>,
): string {
  const at = (time: string) => {
    const [hour, minute] = time.split(":").map(Number);
    return `${minute} ${hour}`;
  };
  switch (p.kind) {
    case "minutes":
      return `*/${p.every} * * * *`;
    case "hours":
      return `${p.minute} */${p.every} * * *`;
    case "daily":
      return `${at(p.time)} * * *`;
    case "weekly":
      return `${at(p.time)} * * ${sortedDays(p.days).join(",")}`;
  }
}

export function defaultScheduleData(browserTz?: string): ScheduleData {
  const tz = browserTz ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const preset = { kind: "daily" as const, time: "09:00" };
  return {
    cron: compilePreset(preset),
    timezone: isValidTimezone(tz) ? tz : "UTC",
    active: false,
    preset,
  };
}

export const configKey = ({ cron, timezone }: CronConfig): string =>
  `${cron}|${timezone}`;

// Interval-style (minute or hour field has `*` or a step) follows absolute
// time; anything else is fixed wall-clock and follows local time.
const isIntervalStyle = (cron: string) =>
  cronFields(cron)
    .slice(0, 2)
    .some((field) => /[*/]/.test(field));

const formatters = new Map<string, Intl.DateTimeFormat>();
const localTime = (date: Date, timeZone: string) => {
  let fmt = formatters.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(timeZone, fmt);
  }
  const p = Object.fromEntries(
    fmt.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return {
    label: `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`,
    hour: Number(p.hour),
    minute: Number(p.minute),
  };
};

// Fixed wall-clock DST rules: a repeated local time fires once, and a slot
// whose local hour:minute the cron doesn't list (shifted past a spring-forward
// gap) never fires.
const failsWallClock = (
  expr: CronExpression,
  slot: Date,
  timezone: string,
  lastFiredAt: Date | null,
) => {
  const local = localTime(slot, timezone);
  if (lastFiredAt && localTime(lastFiredAt, timezone).label === local.label)
    return true;
  const hours: readonly number[] = expr.fields.hour.values;
  const minutes: readonly number[] = expr.fields.minute.values;
  return !(hours.includes(local.hour) && minutes.includes(local.minute));
};

export function nextRuns(d: CronConfig, from: Date, n: number): Date[] {
  const expr = parseCron(d, from);
  const fixed = !isIntervalStyle(d.cron);
  const runs: Date[] = [];
  // DST can drop at most a couple of slots per year; the cap guards the loop.
  for (let i = 0; runs.length < n && i < n * 2 + 8; i++) {
    const slot = expr.next().toDate();
    if (fixed && failsWallClock(expr, slot, d.timezone, runs.at(-1) ?? null))
      continue;
    runs.push(slot);
  }
  return runs;
}

const presetSummary = (p: SchedulePreset): string | null => {
  switch (p.kind) {
    case "minutes":
      return p.every === 1 ? "Every minute" : `Every ${p.every} min`;
    case "hours": {
      const mm = `:${String(p.minute).padStart(2, "0")}`;
      return p.every === 1 ? `Hourly at ${mm}` : `Every ${p.every} h at ${mm}`;
    }
    case "daily":
      return `Daily at ${p.time}`;
    case "weekly":
      return `${sortedDays(p.days)
        .map((day) => DAY_NAMES[day])
        .join(", ")} at ${p.time}`;
    case "custom":
      return null;
  }
};

export function describeSchedule(d: ScheduleData): string {
  const { preset } = d;
  // A preset that no longer compiles to the saved cron is stale; show the cron.
  const summary =
    preset && preset.kind !== "custom" && compilePreset(preset) === d.cron
      ? presetSummary(preset)
      : null;
  return `${summary ?? d.cron} · ${d.timezone}`;
}

export function evaluateSchedule({
  data,
  nodeCreatedAt,
  now,
  state,
}: {
  data: unknown;
  nodeCreatedAt: Date;
  now: Date;
  state: ScheduleState | null;
}): ScheduleDecision {
  const parsed = scheduleDataSchema.safeParse(data);
  if (!parsed.success)
    return {
      kind: "invalid",
      error: parsed.error.issues.map((issue) => issue.message).join("; "),
    };
  const d = parsed.data;
  const key = configKey(d);
  try {
    if (!state || state.configKey !== key)
      return {
        kind: "baseline",
        lastSlotAt: parseCron(d, nodeCreatedAt).prev().toDate(),
        configKey: key,
      };
    // +1 ms so a slot exactly at `now` counts as passed.
    const expr = parseCron(d, new Date(now.getTime() + 1));
    const slot = expr.prev().toDate();
    if (slot.getTime() <= state.lastSlotAt.getTime()) return { kind: "idle" };
    if (state.pausedReason === "failures") return { kind: "paused", slot };
    if (
      !isIntervalStyle(d.cron) &&
      failsWallClock(expr, slot, d.timezone, state.lastFiredAt)
    )
      return { kind: "skip", slot, reason: "dst" };
    return { kind: "due", slot };
  } catch (error) {
    return {
      kind: "invalid",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
