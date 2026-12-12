import type { ConditionGroup, SwitchData } from "./conditions/schema";

export const LEGACY_IF_DESCRIPTION = "Legacy expression · open to rebuild";

const NOT_CONFIGURED = "Not configured";

const count = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export function describeConditions(group?: ConditionGroup): string {
  const n = group?.conditions?.length ?? 0;
  if (!group || n === 0) return NOT_CONFIGURED;
  const label = count(n, "condition");
  return n === 1
    ? label
    : `${label} · ${group.combinator?.toUpperCase() ?? "AND"}`;
}

export function describeSwitch(data?: Partial<SwitchData>): string {
  const n = data?.rules?.length ?? 0;
  if (n === 0) return NOT_CONFIGURED;
  const label = count(n, "rule");
  return data?.fallback === "extra" ? `${label} · fallback` : label;
}
