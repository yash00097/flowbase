import type { SwitchData } from "./conditions/schema";

export const IF_TRUE_HANDLE = "source-true";
export const IF_FALSE_HANDLE = "source-false";
export const FILTER_PASS_HANDLE = "source-1";
export const FILTER_DROP_HANDLE = "source-filtered";
export const SWITCH_FALLBACK_HANDLE = "source-fallback";
export const SWITCH_NONE_HANDLE = "source-none";

export const switchRuleHandle = (ruleId: string) => `source-${ruleId}`;

export const switchOutputIds = ({
  rules,
  fallback,
}: Pick<SwitchData, "rules" | "fallback">): string[] => [
  ...rules.map((r) => switchRuleHandle(r.id)),
  ...(fallback === "extra" ? [SWITCH_FALLBACK_HANDLE] : []),
];

export const pruneSwitchEdges = <
  E extends { source: string; sourceHandle?: string | null },
>(
  edges: E[],
  nodeId: string,
  validHandles: ReadonlySet<string>,
): E[] =>
  edges.filter(
    (e) =>
      e.source !== nodeId ||
      (e.sourceHandle != null && validHandles.has(e.sourceHandle)),
  );
