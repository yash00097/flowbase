import Handlebars from "handlebars";
import { isTemplate, parseRawPath, type WorkflowContextLike } from "./template";

const hb = Handlebars.create();
hb.registerHelper("json", (v: unknown) => JSON.stringify(v, null, 2));

const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

function walk(context: WorkflowContextLike, path: string[]): unknown {
  let current: unknown = context;
  for (const segment of path) {
    if (
      FORBIDDEN.has(segment) ||
      typeof current !== "object" ||
      current === null ||
      !Object.hasOwn(current, segment)
    ) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

export function resolveValue(
  value: string,
  context: WorkflowContextLike,
): unknown {
  const path = parseRawPath(value);
  if (path) return walk(context, path);
  if (!isTemplate(value)) return value;
  return hb.compile(value, { noEscape: true })(context);
}
