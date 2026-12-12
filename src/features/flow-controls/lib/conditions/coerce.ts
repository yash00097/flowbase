export type CoerceTarget =
  | "string"
  | "number"
  | "dateTime"
  | "boolean"
  | "array"
  | "object";

type Parsed = { ok: true; value: unknown } | { ok: false };
type Coerced =
  | { ok: true; value: unknown }
  | { ok: false; reason: "empty" | "mismatch" | "unconvertible" };

const ISO =
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;
const HAS_OFFSET = /(Z|[+-]\d{2}:?\d{2})$/;
const EPOCH_MS = /^-?\d+$/;
// Short digit strings ("2026") are years/ids, not epoch ms; only accept ms-scale literals.
const EPOCH_MS_LITERAL = /^-?\d{10,}$/;

const ok = (value: unknown) => ({ ok: true as const, value });
const FAIL = { ok: false as const };
const fail = (reason: "empty" | "mismatch" | "unconvertible") => ({
  ok: false as const,
  reason,
});

const validDate = (d: Date) => (Number.isNaN(d.getTime()) ? undefined : d);

const fromEpochString = (s: string) =>
  EPOCH_MS.test(s) ? validDate(new Date(Number(s))) : undefined;

const isPlainObject = (v: unknown): v is Record<string, unknown> => {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function parseBool(raw: string): boolean | undefined {
  const s = raw.trim().toLowerCase();
  return s === "true" ? true : s === "false" ? false : undefined;
}

function parseNumber(raw: string): number | undefined {
  const s = raw.trim();
  const n = Number(s);
  return s !== "" && Number.isFinite(n) ? n : undefined;
}

// Offset-less ISO strings are read as UTC so server and client agree.
function parseIso(s: string): Date | undefined {
  const [date, time] = s.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
    return undefined;
  }
  return validDate(new Date(time && !HAS_OFFSET.test(time) ? `${s}Z` : s));
}

export function toDate(value: unknown, loose: boolean): Date | undefined {
  if (value instanceof Date) return validDate(value);
  if (typeof value === "number") {
    return Number.isFinite(value) ? validDate(new Date(value)) : undefined;
  }
  if (typeof value !== "string") return undefined;
  const s = value.trim();
  if (ISO.test(s)) return parseIso(s);
  if (!loose) return undefined;
  return fromEpochString(s) ?? validDate(new Date(Date.parse(s)));
}

export function isEmptyValue(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0) ||
    (isPlainObject(value) && Object.keys(value).length === 0)
  );
}

export function parseLiteral(raw: string, target: CoerceTarget): Parsed {
  switch (target) {
    case "string":
      return ok(raw);
    case "number": {
      const n = parseNumber(raw);
      return n === undefined ? FAIL : ok(n);
    }
    case "boolean": {
      const b = parseBool(raw);
      return b === undefined ? FAIL : ok(b);
    }
    case "dateTime": {
      const s = raw.trim();
      const d =
        toDate(s, false) ??
        (EPOCH_MS_LITERAL.test(s) ? fromEpochString(s) : undefined);
      return d ? ok(d) : FAIL;
    }
    case "array": {
      const v = parseJson(raw);
      return Array.isArray(v) ? ok(v) : FAIL;
    }
    case "object": {
      const v = parseJson(raw);
      return isPlainObject(v) ? ok(v) : FAIL;
    }
  }
}

function asNative(value: unknown, target: CoerceTarget): Parsed {
  switch (target) {
    case "string":
      return typeof value === "string" ? ok(value) : FAIL;
    case "number":
      return typeof value === "number" && Number.isFinite(value)
        ? ok(value)
        : FAIL;
    case "boolean":
      return typeof value === "boolean" ? ok(value) : FAIL;
    case "dateTime": {
      const d = toDate(value, false);
      return d ? ok(d) : FAIL;
    }
    case "array":
      return Array.isArray(value) ? ok(value) : FAIL;
    case "object":
      return isPlainObject(value) ? ok(value) : FAIL;
  }
}

function convert(value: unknown, target: CoerceTarget): Parsed {
  if (target === "string") {
    return typeof value === "number" ||
      typeof value === "boolean" ||
      typeof value === "bigint"
      ? ok(String(value))
      : FAIL;
  }
  if (target === "dateTime") {
    const d = toDate(value, true);
    return d ? ok(d) : FAIL;
  }
  return typeof value === "string" ? parseLiteral(value, target) : FAIL;
}

export function coerceResolved(
  value: unknown,
  target: CoerceTarget,
  convertTypes: boolean,
): Coerced {
  if (value === undefined || value === null) return fail("empty");
  if (value === "" && target !== "string") return fail("empty");
  const native = asNative(value, target);
  if (native.ok) return native;
  if (!convertTypes) return fail("mismatch");
  const converted = convert(value, target);
  return converted.ok ? converted : fail("unconvertible");
}
