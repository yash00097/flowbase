import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ConditionTypeError,
  evaluateCondition,
  evaluateGroup,
} from "./evaluate";
import {
  type Condition,
  type ConditionGroup,
  type ConditionType,
  OPERATORS,
} from "./schema";

type Opts = { ignoreCase: boolean; convertTypes: boolean };
type Row = {
  name: string;
  cond: Condition;
  expected: boolean;
  opts: Opts;
};

const OFF: Opts = { ignoreCase: false, convertTypes: false };
const IC: Opts = { ignoreCase: true, convertTypes: false };
const CT: Opts = { ignoreCase: false, convertTypes: true };

const ctx = {
  b: {
    n: 42,
    s: "Hello World",
    t: true,
    arr: [1, "two", false],
    obj: { a: 1 },
    empty: "",
    d: "2026-12-12T10:00:00Z",
    e: Date.UTC(2026, 11, 12, 10),
    f: false,
    z: 0,
    nul: null,
    ns: "42",
    abc: "abc",
    none: [],
    eobj: {},
    one: 1,
    five: 5,
    strArr: ["5"],
    objArr: [{ a: 1 }, { b: 2 }],
    jsonArr: "[1,2]",
    tstr: "true",
  },
};

const cond = (
  type: ConditionType,
  operator: string,
  leftValue: string,
  rightValue?: string,
): Condition => ({ id: "c1", type, operator, leftValue, rightValue });

const row = (
  type: ConditionType,
  operator: string,
  left: string,
  right: string | undefined,
  expected: boolean,
  opts: Opts = OFF,
): Row => ({
  name: `${type} ${operator}: ${left} ${right ?? ""} -> ${expected}${opts.ignoreCase ? " (ignoreCase)" : ""}${opts.convertTypes ? " (convertTypes)" : ""}`,
  cond: cond(type, operator, left, right),
  expected,
  opts,
});

const PRESENT: Record<ConditionType, string> = {
  string: "{{b.s}}",
  number: "{{b.n}}",
  dateTime: "{{b.d}}",
  boolean: "{{b.t}}",
  array: "{{b.arr}}",
  object: "{{b.obj}}",
};

const unaryRows = (type: ConditionType): Row[] => [
  row(type, "exists", PRESENT[type], undefined, true),
  row(type, "exists", "{{b.missing}}", undefined, false),
  row(type, "notExists", "{{b.missing}}", undefined, true),
  row(type, "notExists", PRESENT[type], undefined, false),
  row(type, "isEmpty", "{{b.missing}}", undefined, true),
  row(type, "isEmpty", PRESENT[type], undefined, false),
  row(type, "isNotEmpty", PRESENT[type], undefined, true),
  row(type, "isNotEmpty", "{{b.missing}}", undefined, false),
];

const CASES: Row[] = [
  ...(Object.keys(PRESENT) as ConditionType[]).flatMap(unaryRows),

  row("string", "equals", "{{b.s}}", "Hello World", true),
  row("string", "equals", "{{b.s}}", "hello world", false),
  row("string", "equals", "{{b.s}}", "hello world", true, IC),
  row("string", "equals", "abc", "abc", true),
  row("string", "notEquals", "{{b.s}}", "x", true),
  row("string", "notEquals", "{{b.s}}", "Hello World", false),
  row("string", "contains", "{{b.s}}", "world", false),
  row("string", "contains", "{{b.s}}", "world", true, IC),
  row("string", "contains", "{{b.s}}", "lo Wo", true),
  row("string", "notContains", "{{b.s}}", "world", true),
  row("string", "notContains", "{{b.s}}", "Hello", false),
  row("string", "startsWith", "{{b.s}}", "Hello", true),
  row("string", "startsWith", "{{b.s}}", "World", false),
  row("string", "startsWith", "Hi {{b.s}}", "Hi Hello", true),
  row("string", "notStartsWith", "{{b.s}}", "World", true),
  row("string", "notStartsWith", "{{b.s}}", "Hello", false),
  row("string", "endsWith", "{{b.s}}", "World", true),
  row("string", "endsWith", "{{b.s}}", "Hello", false),
  row("string", "notEndsWith", "{{b.s}}", "World", false),
  row("string", "notEndsWith", "{{b.s}}", "Hello", true),
  row("string", "isEmpty", "{{b.empty}}", undefined, true),
  row("string", "exists", "{{b.empty}}", undefined, true),
  row("string", "contains", "{{b.s}}", "{{b.s}}", true),
  row("string", "equals", "{{b.n}}", "42", true, CT),

  row("number", "equals", "{{b.n}}", "42", true),
  row("number", "equals", "{{b.n}}", "43", false),
  row("number", "equals", "{{b.n}}", "{{b.n}}", true),
  row("number", "notEquals", "{{b.n}}", "43", true),
  row("number", "notEquals", "{{b.n}}", "42", false),
  row("number", "gt", "{{b.n}}", "40", true),
  row("number", "gt", "{{b.n}}", "42", false),
  row("number", "lt", "{{b.n}}", "50", true),
  row("number", "lt", "{{b.n}}", "42", false),
  row("number", "gte", "{{b.n}}", "42", true),
  row("number", "gte", "{{b.n}}", "43", false),
  row("number", "lte", "{{b.n}}", "41", false),
  row("number", "lte", "{{b.n}}", "42", true),
  row("number", "gt", "7", "5", true),
  row("number", "equals", "{{b.ns}}", "42", true, CT),
  row("number", "isEmpty", "{{b.z}}", undefined, false),
  row("number", "isEmpty", "{{b.empty}}", undefined, true),

  row("dateTime", "equals", "{{b.e}}", "2026-12-12T10:00:00Z", true),
  row("dateTime", "equals", "{{b.e}}", "2026-12-12", false),
  row("dateTime", "notEquals", "{{b.e}}", "2026-12-12", true),
  row("dateTime", "notEquals", "{{b.d}}", "2026-12-12T10:00:00Z", false),
  row("dateTime", "after", "{{b.d}}", "2026-12-12", true),
  row("dateTime", "after", "{{b.d}}", "2026-12-13", false),
  row("dateTime", "before", "{{b.d}}", "2026-12-12T10:00", false),
  row("dateTime", "before", "{{b.d}}", "2026-12-13", true),
  row("dateTime", "afterOrEquals", "{{b.d}}", "2026-12-12T10:00", true),
  row("dateTime", "afterOrEquals", "{{b.d}}", "2026-12-13", false),
  row("dateTime", "beforeOrEquals", "{{b.d}}", "2026-12-12T10:00", true),
  row("dateTime", "beforeOrEquals", "{{b.d}}", "2026-12-11", false),

  row("boolean", "isTrue", "{{b.t}}", undefined, true),
  row("boolean", "isTrue", "{{b.f}}", undefined, false),
  row("boolean", "isTrue", "true", undefined, false),
  row("boolean", "isTrue", "true", undefined, true, CT),
  row("boolean", "isTrue", "{{b.tstr}}", undefined, true, CT),
  row("boolean", "isTrue", "{{b.abc}}", undefined, false, CT),
  row("boolean", "isFalse", "{{b.f}}", undefined, true),
  row("boolean", "isFalse", "{{b.t}}", undefined, false),
  row("boolean", "isFalse", "false", undefined, false),
  row("boolean", "isFalse", "false", undefined, true, CT),
  row("boolean", "isFalse", "{{b.abc}}", undefined, false, CT),
  row("boolean", "equals", "{{b.t}}", "true", true),
  row("boolean", "equals", "{{b.t}}", "false", false),
  row("boolean", "notEquals", "{{b.t}}", "false", true),
  row("boolean", "notEquals", "{{b.t}}", "true", false),

  row("array", "contains", "{{b.arr}}", "1", true),
  row("array", "contains", "{{b.arr}}", "false", true),
  row("array", "contains", "{{b.arr}}", "TWO", false),
  row("array", "contains", "{{b.arr}}", "TWO", true, IC),
  row("array", "contains", "{{b.arr}}", "nope", false),
  row("array", "contains", "{{b.arr}}", "{{b.one}}", true),
  row("array", "contains", "{{b.strArr}}", "{{b.five}}", true),
  row("array", "contains", "{{b.objArr}}", "{{b.obj}}", true),
  row("array", "contains", "{{b.objArr}}", "{{b.eobj}}", false),
  row("array", "contains", "[1,2]", "2", true),
  row("array", "notContains", "{{b.arr}}", "nope", true),
  row("array", "notContains", "{{b.arr}}", "1", false),
  row("array", "lengthEquals", "{{b.arr}}", "3", true),
  row("array", "lengthEquals", "{{b.arr}}", "2", false),
  row("array", "lengthEquals", "{{b.jsonArr}}", "2", true, CT),
  row("array", "lengthNotEquals", "{{b.arr}}", "2", true),
  row("array", "lengthNotEquals", "{{b.arr}}", "3", false),
  row("array", "lengthGt", "{{b.arr}}", "2", true),
  row("array", "lengthGt", "{{b.arr}}", "3", false),
  row("array", "lengthLt", "{{b.arr}}", "4", true),
  row("array", "lengthLt", "{{b.arr}}", "3", false),
  row("array", "lengthGte", "{{b.arr}}", "3", true),
  row("array", "lengthGte", "{{b.arr}}", "4", false),
  row("array", "lengthLte", "{{b.arr}}", "3", true),
  row("array", "lengthLte", "{{b.arr}}", "2", false),
  row("array", "isEmpty", "{{b.none}}", undefined, true),
  row("array", "isNotEmpty", "{{b.none}}", undefined, false),

  row("object", "isNotEmpty", "{{b.obj}}", undefined, true),
  row("object", "isEmpty", "{{b.missing}}", undefined, true),
  row("object", "isEmpty", "{{b.empty}}", undefined, true),
  row("object", "isEmpty", "{{b.eobj}}", undefined, true),
  row("object", "isEmpty", "{{b.nul}}", undefined, true),
  row("object", "exists", "{{b.nul}}", undefined, false),

  row("number", "gt", "{{b.missing}}", "1", false),
  row("number", "gt", "{{b.missing}}", "1", false, CT),
  row("string", "notEquals", "{{b.missing}}", "x", false),
  row("string", "notEquals", "{{b.missing}}", "x", false, CT),
  row("number", "equals", "{{b.n}}", "{{b.missing}}", false),
  row("number", "equals", "{{b.n}}", "{{b.missing}}", false, CT),
  row("number", "notEquals", "{{b.n}}", "{{b.missing}}", false),
  row("number", "notEquals", "{{b.nul}}", "1", false),
  row("array", "notContains", "{{b.arr}}", "{{b.missing}}", false),
  row("array", "lengthEquals", "{{b.arr}}", "{{b.missing}}", false),
  row("number", "gt", "{{b.empty}}", "1", false),
  row("number", "gt", "{{b.empty}}", "1", false, CT),
  row("number", "gt", "{{b.abc}}", "{{b.missing}}", false),
  row("number", "gt", "{{b.empty}}", "{{b.abc}}", false, CT),
  row("boolean", "equals", "{{b.empty}}", "true", false),
];

describe("evaluateCondition table", () => {
  for (const { name, cond: c, expected, opts } of CASES) {
    it(name, () => {
      assert.equal(evaluateCondition(c, 0, ctx, opts), expected);
    });
  }

  it("covers every (type, operator) with both true and false", () => {
    for (const [type, ops] of Object.entries(OPERATORS)) {
      for (const operator of Object.keys(ops)) {
        for (const expected of [true, false]) {
          assert.ok(
            CASES.some(
              (r) =>
                r.cond.type === type &&
                r.cond.operator === operator &&
                r.expected === expected,
            ),
            `no ${expected} case for ${type}.${operator}`,
          );
        }
      }
    }
  });
});

const fails = (c: Condition, opts: Opts, message: string, index = 0) =>
  assert.throws(
    () => evaluateCondition(c, index, ctx, opts),
    (e: unknown) => {
      assert.ok(e instanceof ConditionTypeError, `got ${String(e)}`);
      assert.equal(e.message, message);
      return true;
    },
  );

describe("evaluateCondition errors", () => {
  it("throws on a type mismatch without convertTypes", () => {
    fails(
      cond("number", "gt", "{{b.s}}", "1"),
      OFF,
      'Condition 1: expected number, got string "Hello World"',
    );
  });

  it("throws when a value cannot be converted with convertTypes", () => {
    fails(
      cond("number", "gt", "{{b.s}}", "1"),
      CT,
      'Condition 1: cannot convert "Hello World" to number',
    );
  });

  it("numbers conditions from 1 using the index", () => {
    fails(
      cond("number", "gt", "{{b.s}}", "1"),
      OFF,
      'Condition 3: expected number, got string "Hello World"',
      2,
    );
  });

  it("reports a mismatched resolved right value", () => {
    fails(
      cond("number", "gt", "{{b.n}}", "{{b.s}}"),
      OFF,
      'Condition 1: expected number, got string "Hello World"',
    );
    fails(
      cond("number", "gt", "{{b.n}}", "{{b.s}}"),
      CT,
      'Condition 1: cannot convert "Hello World" to number',
    );
  });

  it("previews non-string values as JSON", () => {
    fails(
      cond("string", "equals", "{{b.t}}", "x"),
      OFF,
      "Condition 1: expected string, got boolean true",
    );
    fails(
      cond("number", "gt", "{{b.arr}}", "1"),
      OFF,
      'Condition 1: expected number, got array [1,"two",false]',
    );
  });

  it("truncates long previews to 40 characters", () => {
    assert.throws(
      () =>
        evaluateCondition(
          cond("number", "gt", "{{long}}", "1"),
          0,
          { long: "x".repeat(60) },
          OFF,
        ),
      (e: unknown) =>
        e instanceof ConditionTypeError &&
        e.message ===
          `Condition 1: expected number, got string "${"x".repeat(40)}…"`,
    );
  });

  it("throws on an unparseable literal", () => {
    fails(
      cond("number", "gt", "{{b.n}}", "abc"),
      OFF,
      'Condition 1: cannot convert "abc" to number',
    );
    fails(
      cond("number", "gt", "abc", "1"),
      CT,
      'Condition 1: cannot convert "abc" to number',
    );
  });

  it("throws on a bare-year dateTime literal instead of reading it as epoch ms", () => {
    assert.throws(
      () =>
        evaluateCondition(
          cond("dateTime", "after", "{{b.d}}", "2026"),
          0,
          ctx,
          OFF,
        ),
      (e: unknown) => e instanceof ConditionTypeError,
    );
    assert.throws(
      () =>
        evaluateCondition(
          cond("dateTime", "after", "2026", "2020-01-01"),
          0,
          ctx,
          CT,
        ),
      (e: unknown) => e instanceof ConditionTypeError,
    );
  });

  it("does not throw when the other side is empty or missing", () => {
    assert.equal(
      evaluateCondition(
        cond("number", "gt", "{{b.s}}", "{{b.missing}}"),
        0,
        ctx,
        OFF,
      ),
      false,
    );
    assert.equal(
      evaluateCondition(
        cond("number", "gt", "{{b.empty}}", "{{b.abc}}"),
        0,
        ctx,
        OFF,
      ),
      false,
    );
  });

  it("throws ConditionTypeError for an unknown operator", () => {
    fails(
      cond("string", "toString", "{{b.s}}", "x"),
      OFF,
      'Condition 1: unknown operator "toString" for string',
    );
    fails(
      cond("object", "equals", "{{b.obj}}", "x"),
      OFF,
      'Condition 1: unknown operator "equals" for object',
    );
  });

  it("wraps malformed templates in ConditionTypeError", () => {
    for (const bad of ["{{#if a}}", "x {{"]) {
      fails(
        cond("string", "equals", bad, "x"),
        OFF,
        "Condition 1: invalid template in left value",
      );
      fails(
        cond("string", "equals", "{{b.s}}", bad),
        OFF,
        "Condition 2: invalid template in right value",
        1,
      );
    }
    fails(
      cond("string", "exists", "{{#if a}}"),
      OFF,
      "Condition 1: invalid template in left value",
    );
  });

  it("does not resolve the right value of unary operators", () => {
    assert.equal(
      evaluateCondition(
        cond("string", "exists", "{{b.s}}", "{{#if a}}"),
        0,
        ctx,
        OFF,
      ),
      true,
    );
  });
});

const group = (
  combinator: "and" | "or",
  conditions: Condition[],
  opts: Partial<Opts> = {},
): ConditionGroup => ({
  combinator,
  conditions,
  ignoreCase: false,
  convertTypes: false,
  ...opts,
});

const T = cond("number", "gt", "{{b.n}}", "40");
const F = cond("number", "lt", "{{b.n}}", "40");
const THROWS = cond("number", "gt", "{{b.s}}", "1");

describe("evaluateGroup", () => {
  it("AND requires all", () => {
    assert.equal(evaluateGroup(group("and", [T, F]), ctx), false);
    assert.equal(evaluateGroup(group("and", [T, T]), ctx), true);
  });

  it("OR requires any", () => {
    assert.equal(evaluateGroup(group("or", [T, F]), ctx), true);
    assert.equal(evaluateGroup(group("or", [F, F]), ctx), false);
  });

  it("AND short-circuits before a throwing condition", () => {
    assert.equal(evaluateGroup(group("and", [F, THROWS]), ctx), false);
  });

  it("OR short-circuits before a throwing condition", () => {
    assert.equal(evaluateGroup(group("or", [T, THROWS]), ctx), true);
  });

  it("numbers errors by position in the group", () => {
    assert.throws(
      () => evaluateGroup(group("and", [T, THROWS]), ctx),
      (e: unknown) =>
        e instanceof ConditionTypeError &&
        e.message === 'Condition 2: expected number, got string "Hello World"',
    );
  });

  it("passes the group toggles to every condition", () => {
    const c = cond("string", "contains", "{{b.s}}", "world");
    assert.equal(evaluateGroup(group("and", [c]), ctx), false);
    assert.equal(
      evaluateGroup(group("and", [c], { ignoreCase: true }), ctx),
      true,
    );
    assert.throws(
      () => evaluateGroup(group("and", [THROWS]), ctx),
      /expected number/,
    );
    assert.throws(
      () => evaluateGroup(group("and", [THROWS], { convertTypes: true }), ctx),
      /cannot convert/,
    );
  });
});
