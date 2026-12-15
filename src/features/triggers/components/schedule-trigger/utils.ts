import {
  compilePreset,
  defaultScheduleData,
  describeSchedule,
  nextRuns,
  type ScheduleData,
  type SchedulePreset,
  scheduleDataSchema,
} from "./schedule";

export type PresetKind = SchedulePreset["kind"];
type MinutesPreset = Extract<SchedulePreset, { kind: "minutes" }>;
type HoursPreset = Extract<SchedulePreset, { kind: "hours" }>;

export const MINUTE_STEPS = [
  1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30,
] as const satisfies readonly MinutesPreset["every"][];
export const HOUR_STEPS = [
  1, 2, 3, 4, 6, 8, 12,
] as const satisfies readonly HoursPreset["every"][];
export const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const PRESET_TABS: { kind: PresetKind; label: string }[] = [
  { kind: "minutes", label: "Minutes" },
  { kind: "hours", label: "Hours" },
  { kind: "daily", label: "Daily" },
  { kind: "weekly", label: "Weekly" },
  { kind: "custom", label: "Custom" },
];

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const isDay = (d: number) => Number.isInteger(d) && d >= 0 && d <= 6;

// compilePreset trusts its input: an empty weekly day list or a cleared time
// input would compile to a malformed cron, so gate every call on this.
export function isPresetComplete(p: SchedulePreset): boolean {
  switch (p.kind) {
    case "minutes":
      return (MINUTE_STEPS as readonly number[]).includes(p.every);
    case "hours":
      return (
        (HOUR_STEPS as readonly number[]).includes(p.every) &&
        Number.isInteger(p.minute) &&
        p.minute >= 0 &&
        p.minute <= 59
      );
    case "daily":
      return TIME_RE.test(p.time);
    case "weekly":
      return p.days.length > 0 && p.days.every(isDay) && TIME_RE.test(p.time);
    case "custom":
      return false;
  }
}

// Incomplete presets keep the previous cron; the form validation flags them.
export function applyPreset(
  preset: SchedulePreset,
  currentCron: string,
): Pick<ScheduleData, "preset" | "cron"> {
  const cron =
    preset.kind !== "custom" && isPresetComplete(preset)
      ? compilePreset(preset)
      : currentCron;
  return { preset, cron };
}

export function presetForKind(
  kind: PresetKind,
  prev?: SchedulePreset,
): SchedulePreset {
  if (prev?.kind === kind) return prev;
  const time =
    (prev?.kind === "daily" || prev?.kind === "weekly") &&
    TIME_RE.test(prev.time)
      ? prev.time
      : "09:00";
  switch (kind) {
    case "minutes":
      return { kind, every: 15 };
    case "hours":
      return { kind, every: 1, minute: 0 };
    case "daily":
      return { kind, time };
    case "weekly":
      return { kind, days: [1, 2, 3, 4, 5], time };
    case "custom":
      return { kind };
  }
}

export const switchPresetKind = (
  kind: PresetKind,
  prev: SchedulePreset | undefined,
  currentCron: string,
) => applyPreset(presetForKind(kind, prev), currentCron);

// Option list for the timezone combobox: the supported zones, "UTC", and the
// current value (it may be an alias or an unsupported id that Intl accepts).
export function timezoneOptions(current: string): string[] {
  const zones =
    typeof Intl.supportedValuesOf === "function"
      ? Intl.supportedValuesOf("timeZone")
      : [];
  return [...new Set([...zones, "UTC", current].filter(Boolean))].sort();
}

// V8 lists the legacy id (Asia/Calcutta) and not the modern one (Asia/Kolkata),
// so searching the modern name must still find the listed zone.
const TIMEZONE_ALIASES: Record<string, string[]> = {
  "Asia/Calcutta": ["Kolkata"],
  "Asia/Katmandu": ["Kathmandu"],
  "Asia/Rangoon": ["Yangon"],
  "Asia/Saigon": ["Ho Chi Minh"],
  "Europe/Kiev": ["Kyiv"],
  "America/Godthab": ["Nuuk"],
  "Atlantic/Faeroe": ["Faroe"],
  "Pacific/Enderbury": ["Kanton"],
};

export const timezoneAliases = (zone: string): string[] =>
  TIMEZONE_ALIASES[zone] ?? [];

const normalizeZone = (text: string) =>
  text
    .toLowerCase()
    .replace(/[_/\s]+/g, " ")
    .trim();

// cmdk filter: 0 hides, higher sorts first. Case-insensitive substring over the
// whole id, with "_" and "/" treated as spaces ("york" and "new york" both
// find America/New_York); a match on the city part ranks above a region match.
export function timezoneMatchScore(
  zone: string,
  search: string,
  aliases: readonly string[] = [],
): number {
  const query = normalizeZone(search);
  if (!query) return 1;
  const names = [zone, ...aliases].map(normalizeZone);
  if (!names.some((name) => name.includes(query))) return 0;
  const city = normalizeZone(zone.slice(zone.lastIndexOf("/") + 1));
  return [city, ...aliases.map(normalizeZone)].some((name) =>
    name.startsWith(query),
  )
    ? 2
    : 1;
}

// Node data that fails validation still opens in the dialog: keep any raw
// cron/timezone as a custom schedule so the user can fix it, otherwise reset.
export function toFormValues(data: unknown, browserTz?: string): ScheduleData {
  const parsed = scheduleDataSchema.safeParse(data);
  if (parsed.success) return parsed.data;
  const base = defaultScheduleData(browserTz);
  const raw =
    typeof data === "object" && data !== null
      ? (data as Record<string, unknown>)
      : {};
  if (typeof raw.cron !== "string" || !raw.cron.trim()) return base;
  return {
    cron: raw.cron,
    timezone:
      typeof raw.timezone === "string" && raw.timezone
        ? raw.timezone
        : base.timezone,
    active: raw.active === true,
    preset: { kind: "custom" },
  };
}

const ISSUE_MESSAGES: Record<string, string> = {
  "preset.days": "Pick at least one day.",
  "preset.time": "Pick a time.",
  "preset.minute": "Minute must be between 0 and 59.",
};

export type RunsPreview = { runs: string[] } | { error: string };

// Never throws: validates first, then guards nextRuns, which throws on a cron
// that parses but can never fire (e.g. Feb 31).
export function previewRuns(
  values: ScheduleData,
  from: Date,
  count = 5,
  locale?: string,
): RunsPreview {
  const parsed = scheduleDataSchema.safeParse(values);
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    const path = issue.path.join(".");
    return {
      error:
        ISSUE_MESSAGES[path] ??
        (path.startsWith("preset")
          ? "Check the schedule settings."
          : issue.message),
    };
  }
  try {
    const dates = nextRuns(parsed.data, from, count);
    if (dates.length === 0) return { error: "This schedule never fires." };
    const format = new Intl.DateTimeFormat(locale, {
      timeZone: parsed.data.timezone,
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
    return { runs: dates.map((date) => format.format(date)) };
  } catch {
    return { error: "This schedule never fires." };
  }
}

export type ScheduleStatus = {
  state: "pending" | "active" | "paused-failures" | "limited";
  limitedUntil: Date | string | null;
};

// Only the two blocking states have a label; pending/active show nothing.
export function stateLabel(status?: ScheduleStatus): string | null {
  if (status?.state === "paused-failures") return "Paused after 3 failed runs";
  if (status?.state !== "limited") return null;
  return status.limitedUntil
    ? `Monthly limit reached · resumes ${new Date(status.limitedUntil).toLocaleDateString()}`
    : "Monthly limit reached";
}

// The canvas caption is one truncated line (~28 chars), so the state leads and
// the summary trails; an appended state would be cut off.
export function describeNode(data: unknown, status?: ScheduleStatus): string {
  const parsed = scheduleDataSchema.safeParse(data);
  if (!parsed.success) return "Invalid schedule";
  const summary = describeSchedule(parsed.data);
  const state = parsed.data.active ? stateLabel(status) : "Off";
  return state ? `${state} · ${summary}` : summary;
}
