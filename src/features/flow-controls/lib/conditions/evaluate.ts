import {
  type CoerceTarget,
  coerceResolved,
  isEmptyValue,
  parseLiteral,
} from "./coerce";
import { resolveValue } from "./resolve";
import {
  type Condition,
  type ConditionGroup,
  type ConditionType,
  OPERATORS,
} from "./schema";
import { isTemplate, type WorkflowContextLike } from "./template";

export class ConditionTypeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConditionTypeError";
  }
}

type Opts = { ignoreCase: boolean; convertTypes: boolean };
type Coerced = ReturnType<typeof coerceResolved>;
type Table<L, R = L> = Record<string, (l: L, r: R) => boolean>;

const PREVIEW_MAX = 40;

const STRING_OPS: Table<string> = {
  equals: (l, r) => l === r,
  notEquals: (l, r) => l !== r,
  contains: (l, r) => l.includes(r),
  notContains: (l, r) => !l.includes(r),
  startsWith: (l, r) => l.startsWith(r),
  notStartsWith: (l, r) => !l.startsWith(r),
  endsWith: (l, r) => l.endsWith(r),
  notEndsWith: (l, r) => !l.endsWith(r),
};

const BOOLEAN_OPS: Table<boolean> = {
  equals: (l, r) => l === r,
  notEquals: (l, r) => l !== r,
};

// number compare, dateTime compare (by getTime) and array length share names/semantics
const NUMERIC_OPS: Table<number> = {
  equals: (l, r) => l === r,
  notEquals: (l, r) => l !== r,
  gt: (l, r) => l > r,
  lt: (l, r) => l < r,
  gte: (l, r) => l >= r,
  lte: (l, r) => l <= r,
  after: (l, r) => l > r,
  before: (l, r) => l < r,
  afterOrEquals: (l, r) => l >= r,
  beforeOrEquals: (l, r) => l <= r,
  lengthEquals: (l, r) => l === r,
  lengthNotEquals: (l, r) => l !== r,
  lengthGt: (l, r) => l > r,
  lengthLt: (l, r) => l < r,
  lengthGte: (l, r) => l >= r,
  lengthLte: (l, r) => l <= r,
};

const isMissing = (v: unknown) => v === undefined || v === null;

function preview(value: unknown): string {
  let text: string;
  try {
    text = typeof value === "string" ? value : (JSON.stringify(value) ?? "");
  } catch {
    text = String(value);
  }
  const cut =
    text.length > PREVIEW_MAX ? `${text.slice(0, PREVIEW_MAX)}…` : text;
  return typeof value === "string" ? JSON.stringify(cut) : cut;
}

const typeName = (v: unknown) => (Array.isArray(v) ? "array" : typeof v);

function resolveSide(
  raw: string,
  context: WorkflowContextLike,
  at: string,
  side: "left" | "right",
): unknown {
  try {
    return resolveValue(raw, context);
  } catch {
    // Raw Handlebars errors are plain Errors; they would retry at function level.
    throw new ConditionTypeError(`${at}: invalid template in ${side} value`);
  }
}

function coerceSide(
  value: unknown,
  literal: boolean,
  target: CoerceTarget,
  convertTypes: boolean,
): Coerced {
  if (!literal) return coerceResolved(value, target, convertTypes);
  const parsed = parseLiteral(value as string, target);
  return parsed.ok ? parsed : { ok: false, reason: "unconvertible" };
}

function coercionError(
  at: string,
  reason: "empty" | "mismatch" | "unconvertible",
  value: unknown,
  target: CoerceTarget,
) {
  return new ConditionTypeError(
    reason === "mismatch"
      ? `${at}: expected ${target}, got ${typeName(value)} ${preview(value)}`
      : `${at}: cannot convert ${preview(value)} to ${target}`,
  );
}

function asBoolean(value: unknown, convertTypes: boolean): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (!convertTypes) return undefined;
  const coerced = coerceResolved(value, "boolean", true);
  return coerced.ok ? (coerced.value as boolean) : undefined;
}

function evaluateUnary(
  operator: string,
  left: unknown,
  convertTypes: boolean,
): boolean | undefined {
  switch (operator) {
    case "exists":
      return !isMissing(left);
    case "notExists":
      return isMissing(left);
    case "isEmpty":
      return isEmptyValue(left);
    case "isNotEmpty":
      return !isEmptyValue(left);
    case "isTrue":
      return asBoolean(left, convertTypes) === true;
    case "isFalse":
      return asBoolean(left, convertTypes) === false;
    default:
      return undefined;
  }
}

function parsedAs(right: unknown, kind: "number" | "boolean"): unknown {
  if (typeof right === kind) return right;
  if (typeof right !== "string") return undefined;
  const parsed = parseLiteral(right, kind);
  return parsed.ok ? parsed.value : undefined;
}

// R3-7: number<->number, boolean<->boolean, otherwise text compare.
const text = (v: unknown) =>
  typeof v === "object" && v !== null ? JSON.stringify(v) : String(v);

function sameElement(element: unknown, right: unknown, ignoreCase: boolean) {
  const kind =
    typeof element === "number"
      ? "number"
      : typeof element === "boolean"
        ? "boolean"
        : undefined;
  if (kind) {
    const typed = parsedAs(right, kind);
    if (typed !== undefined) return element === typed;
  }
  const [a, b] = [text(element), text(right)];
  return ignoreCase ? a.toLowerCase() === b.toLowerCase() : a === b;
}

function applyBinary(
  type: ConditionType,
  operator: string,
  l: unknown,
  r: unknown,
  ignoreCase: boolean,
): boolean | undefined {
  const pick = <T>(table: Record<string, T>) =>
    Object.hasOwn(table, operator) ? table[operator] : undefined;
  switch (type) {
    case "string": {
      const fn = pick(STRING_OPS);
      if (!fn) return undefined;
      const [a, b] = [l as string, r as string];
      return ignoreCase ? fn(a.toLowerCase(), b.toLowerCase()) : fn(a, b);
    }
    case "number": {
      return pick(NUMERIC_OPS)?.(l as number, r as number);
    }
    case "dateTime":
      return pick(NUMERIC_OPS)?.((l as Date).getTime(), (r as Date).getTime());
    case "boolean":
      return pick(BOOLEAN_OPS)?.(l as boolean, r as boolean);
    case "array": {
      const items = l as unknown[];
      if (operator === "contains" || operator === "notContains") {
        const found = items.some((el) => sameElement(el, r, ignoreCase));
        return operator === "contains" ? found : !found;
      }
      return pick(NUMERIC_OPS)?.(items.length, r as number);
    }
    case "object":
      return undefined;
  }
}

export function evaluateCondition(
  cond: Condition,
  index: number,
  context: WorkflowContextLike,
  { ignoreCase, convertTypes }: Opts,
): boolean {
  const at = `Condition ${index + 1}`;
  const unknownOperator = () =>
    new ConditionTypeError(
      `${at}: unknown operator ${JSON.stringify(cond.operator)} for ${cond.type}`,
    );

  const spec = Object.hasOwn(OPERATORS[cond.type], cond.operator)
    ? OPERATORS[cond.type][cond.operator]
    : undefined;
  if (!spec) throw unknownOperator();

  const left = resolveSide(cond.leftValue, context, at, "left");

  if (spec.rightType === "none") {
    const result = evaluateUnary(cond.operator, left, convertTypes);
    if (result === undefined) throw unknownOperator();
    return result;
  }

  const rightRaw = cond.rightValue ?? "";
  const right = resolveSide(rightRaw, context, at, "right");
  if (isMissing(left) || isMissing(right)) return false;

  const rightTarget: CoerceTarget | undefined =
    spec.rightType === "same"
      ? cond.type
      : spec.rightType === "number"
        ? "number"
        : undefined;

  const l = coerceSide(
    left,
    !isTemplate(cond.leftValue),
    cond.type,
    convertTypes,
  );
  const r = rightTarget
    ? coerceSide(right, !isTemplate(rightRaw), rightTarget, convertTypes)
    : ({ ok: true, value: right } as const);

  // Data-dependent emptiness is "false", never an error, on either side.
  if ((!l.ok && l.reason === "empty") || (!r.ok && r.reason === "empty")) {
    return false;
  }
  if (!l.ok) throw coercionError(at, l.reason, left, cond.type);
  if (!r.ok && rightTarget) {
    throw coercionError(at, r.reason, right, rightTarget);
  }

  const result = applyBinary(
    cond.type,
    cond.operator,
    l.value,
    r.ok ? r.value : right,
    ignoreCase,
  );
  if (result === undefined) throw unknownOperator();
  return result;
}

export function evaluateGroup(
  group: ConditionGroup,
  context: WorkflowContextLike,
): boolean {
  const opts = {
    ignoreCase: group.ignoreCase,
    convertTypes: group.convertTypes,
  };
  const run = (c: Condition, i: number) =>
    evaluateCondition(c, i, context, opts);
  return group.combinator === "and"
    ? group.conditions.every(run)
    : group.conditions.some(run);
}
