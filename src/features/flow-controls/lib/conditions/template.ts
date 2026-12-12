export type WorkflowContextLike = Record<string, unknown>;

const SEGMENT = String.raw`(?:[A-Za-z0-9_$-]+|\[[^\]]*\])`;
const PATH = String.raw`${SEGMENT}(?:\.${SEGMENT})*`;
const RAW_PATH = new RegExp(String.raw`^\s*\{\{\s*(${PATH})\s*\}\}\s*$`);
const SEGMENT_G = new RegExp(SEGMENT, "g");

export const isTemplate = (value: string) => value.includes("{{");

export function parseRawPath(value: string): string[] | undefined {
  const path = RAW_PATH.exec(value)?.[1];
  if (path === undefined) return undefined;
  const segments = path
    .match(SEGMENT_G)
    ?.map((s) => (s.startsWith("[") ? s.slice(1, -1) : s));
  return segments?.[0] === "this" && segments.length > 1
    ? segments.slice(1)
    : segments;
}
