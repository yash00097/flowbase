import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CONDITION_TYPES,
  conditionGroupSchema,
  filterDataSchema,
  ifConditionsDataSchema,
  newCondition,
  newConditionGroup,
  newSwitchRule,
  OPERATORS,
  switchDataSchema,
  switchRuleSchema,
} from "./schema";

const cond = (
  type: (typeof CONDITION_TYPES)[number],
  operator: string,
  leftValue: string,
  rightValue = "",
) => ({ id: "c", leftValue, type, operator, rightValue });

const group = (...conditions: ReturnType<typeof cond>[]) => ({
  combinator: "and" as const,
  conditions,
  ignoreCase: false,
  convertTypes: false,
});

const firstMessage = (r: {
  success: boolean;
  error?: { issues: { message: string }[] };
}) => {
  assert.equal(r.success, false);
  return r.error?.issues[0]?.message;
};

describe("operator table", () => {
  it("lists condition types in spec order", () => {
    assert.deepEqual(
      [...CONDITION_TYPES],
      ["string", "number", "dateTime", "boolean", "array", "object"],
    );
  });

  it("has the expected operator keys in order", () => {
    const u = ["exists", "notExists", "isEmpty", "isNotEmpty"];
    const keys = (t: (typeof CONDITION_TYPES)[number]) =>
      Object.keys(OPERATORS[t]);
    assert.deepEqual(keys("string"), [
      ...u,
      "equals",
      "notEquals",
      "contains",
      "notContains",
      "startsWith",
      "notStartsWith",
      "endsWith",
      "notEndsWith",
    ]);
    assert.deepEqual(keys("number"), [
      ...u,
      "equals",
      "notEquals",
      "gt",
      "lt",
      "gte",
      "lte",
    ]);
    assert.deepEqual(keys("dateTime"), [
      ...u,
      "equals",
      "notEquals",
      "after",
      "before",
      "afterOrEquals",
      "beforeOrEquals",
    ]);
    assert.deepEqual(keys("boolean"), [
      ...u,
      "isTrue",
      "isFalse",
      "equals",
      "notEquals",
    ]);
    assert.deepEqual(keys("array"), [
      ...u,
      "contains",
      "notContains",
      "lengthEquals",
      "lengthNotEquals",
      "lengthGt",
      "lengthLt",
      "lengthGte",
      "lengthLte",
    ]);
    assert.deepEqual(keys("object"), u);
  });

  it("assigns right types", () => {
    const none = [
      "exists",
      "notExists",
      "isEmpty",
      "isNotEmpty",
      "isTrue",
      "isFalse",
    ];
    for (const type of CONDITION_TYPES) {
      for (const [op, { rightType }] of Object.entries(OPERATORS[type])) {
        const expected = none.includes(op)
          ? "none"
          : type === "array" && op.startsWith("length")
            ? "number"
            : type === "array"
              ? "element"
              : "same";
        assert.equal(rightType, expected, `${type}.${op}`);
      }
    }
  });

  it("uses n8n labels", () => {
    assert.equal(OPERATORS.string.equals?.label, "is equal to");
    assert.equal(OPERATORS.number.gt?.label, "is greater than");
    assert.equal(OPERATORS.array.lengthGt?.label, "length greater than");
    assert.equal(
      OPERATORS.dateTime.afterOrEquals?.label,
      "is after or equal to",
    );
  });
});

describe("conditionGroupSchema", () => {
  it("accepts a valid group", () => {
    const r = conditionGroupSchema.safeParse(
      group(
        cond("number", "gt", "{{a}}", "100"),
        cond("string", "isEmpty", "{{b}}"),
      ),
    );
    assert.equal(r.success, true);
  });

  it("reports an unparseable right literal with its 1-based index", () => {
    const r = conditionGroupSchema.safeParse(
      group(
        cond("string", "equals", "x", "y"),
        cond("number", "gt", "{{a}}", "abc"),
      ),
    );
    assert.equal(firstMessage(r), 'Condition 2: "abc" is not a number');
  });

  it("requires a right value for binary operators", () => {
    const r = conditionGroupSchema.safeParse(
      group(cond("string", "equals", "x", "")),
    );
    assert.equal(firstMessage(r), "Condition 1: value is required");
    const elem = conditionGroupSchema.safeParse(
      group(cond("array", "contains", "{{a}}", "")),
    );
    assert.equal(firstMessage(elem), "Condition 1: value is required");
  });

  it("does not require a right value for unary operators", () => {
    const r = conditionGroupSchema.safeParse(
      group(cond("boolean", "isTrue", "{{a}}", "")),
    );
    assert.equal(r.success, true);
  });

  it("requires a left value", () => {
    const r = conditionGroupSchema.safeParse(
      group(cond("string", "equals", "", "x")),
    );
    assert.equal(firstMessage(r), "Condition 1: value to compare is required");
  });

  it("validates literal left values against the type", () => {
    const r = conditionGroupSchema.safeParse(
      group(cond("number", "gt", "abc", "1")),
    );
    assert.equal(firstMessage(r), 'Condition 1: "abc" is not a number');
  });

  it("validates literal right values for each right type", () => {
    const bool = conditionGroupSchema.safeParse(
      group(cond("boolean", "equals", "{{a}}", "yes")),
    );
    assert.equal(firstMessage(bool), 'Condition 1: "yes" is not true or false');
    const date = conditionGroupSchema.safeParse(
      group(cond("dateTime", "after", "{{a}}", "tomorrow")),
    );
    assert.equal(
      firstMessage(date),
      'Condition 1: "tomorrow" is not a valid date',
    );
    const len = conditionGroupSchema.safeParse(
      group(cond("array", "lengthGt", "{{a}}", "x")),
    );
    assert.equal(firstMessage(len), 'Condition 1: "x" is not a number');
    const elem = conditionGroupSchema.safeParse(
      group(cond("array", "contains", "{{a}}", "anything")),
    );
    assert.equal(elem.success, true);
    const arr = conditionGroupSchema.safeParse(
      group(cond("array", "isEmpty", "{{a}}")),
    );
    assert.equal(arr.success, true);
    const leftArr = conditionGroupSchema.safeParse(
      group(cond("array", "isEmpty", "oops")),
    );
    assert.equal(
      firstMessage(leftArr),
      'Condition 1: "oops" is not a JSON array',
    );
    const leftObj = conditionGroupSchema.safeParse(
      group(cond("object", "exists", "oops")),
    );
    assert.equal(
      firstMessage(leftObj),
      'Condition 1: "oops" is not a JSON object',
    );
  });

  it("skips literal checks for templated values", () => {
    const r = conditionGroupSchema.safeParse(
      group(
        cond("number", "gt", "{{a}}", "{{b}}"),
        cond("number", "lt", "x{{a}}", "1"),
      ),
    );
    assert.equal(r.success, true);
  });

  it("rejects unknown operators for the type", () => {
    const r = conditionGroupSchema.safeParse(
      group(cond("object", "gt", "{{a}}", "1")),
    );
    assert.equal(
      firstMessage(r),
      'Condition 1: unknown operator "gt" for object',
    );
    const proto = conditionGroupSchema.safeParse(
      group(cond("string", "toString", "{{a}}", "1")),
    );
    assert.equal(
      firstMessage(proto),
      'Condition 1: unknown operator "toString" for string',
    );
  });

  it("requires at least one condition", () => {
    const r = conditionGroupSchema.safeParse({ ...group(), conditions: [] });
    assert.equal(firstMessage(r), "Add at least one condition");
  });

  it("defaults the toggles to false", () => {
    const r = conditionGroupSchema.safeParse({
      combinator: "or",
      conditions: [cond("string", "isEmpty", "{{a}}")],
    });
    assert.equal(r.success && r.data.ignoreCase, false);
    assert.equal(r.success && r.data.convertTypes, false);
  });

  it("puts issues on the offending field path", () => {
    const r = conditionGroupSchema.safeParse(
      group(cond("number", "gt", "{{a}}", "abc")),
    );
    assert.deepEqual(r.error?.issues[0]?.path, ["conditions", 0, "rightValue"]);
  });
});

describe("filter and if data schemas", () => {
  it("report a missing conditions key", () => {
    assert.equal(
      firstMessage(filterDataSchema.safeParse({})),
      "No conditions configured",
    );
    assert.equal(
      firstMessage(ifConditionsDataSchema.safeParse({})),
      "No conditions configured",
    );
  });

  it("parse valid data", () => {
    const data = { conditions: group(cond("string", "isNotEmpty", "{{a}}")) };
    assert.equal(filterDataSchema.safeParse(data).success, true);
    assert.equal(ifConditionsDataSchema.safeParse(data).success, true);
  });

  it("surface nested condition messages", () => {
    const r = filterDataSchema.safeParse({
      conditions: group(cond("number", "gt", "abc", "1")),
    });
    assert.equal(firstMessage(r), 'Condition 1: "abc" is not a number');
  });
});

describe("switch data schema", () => {
  const rule = {
    id: "r1",
    conditions: group(cond("number", "lt", "{{x}}", "10")),
  };

  it("requires at least one rule", () => {
    assert.equal(
      firstMessage(switchDataSchema.safeParse({ rules: [] })),
      "Add at least one rule",
    );
    assert.equal(
      firstMessage(switchDataSchema.safeParse({})),
      "Add at least one rule",
    );
  });

  it("defaults fallback to none", () => {
    const r = switchDataSchema.safeParse({ rules: [rule] });
    assert.equal(r.success && r.data.fallback, "none");
  });

  it("keeps outputName and fallback fields", () => {
    const r = switchDataSchema.safeParse({
      rules: [{ ...rule, outputName: "Small" }],
      fallback: "extra",
      fallbackName: "Other",
    });
    assert.equal(r.success, true);
    assert.equal(r.success && r.data.rules[0]?.outputName, "Small");
  });

  it("rejects invalid conditions inside a rule", () => {
    const r = switchDataSchema.safeParse({
      rules: [
        { ...rule, conditions: group(cond("number", "lt", "{{x}}", "abc")) },
      ],
    });
    assert.equal(firstMessage(r), 'Condition 1: "abc" is not a number');
  });

  it("requires a rule id", () => {
    assert.equal(
      switchRuleSchema.safeParse({ conditions: rule.conditions }).success,
      false,
    );
  });
});

describe("factories", () => {
  it("newCondition", () => {
    const c = newCondition();
    assert.ok(c.id.length > 0);
    assert.deepEqual(
      { ...c, id: "" },
      {
        id: "",
        leftValue: "",
        type: "string",
        operator: "equals",
        rightValue: "",
      },
    );
    assert.notEqual(newCondition().id, c.id);
  });

  it("newConditionGroup", () => {
    const g = newConditionGroup();
    assert.equal(g.combinator, "and");
    assert.equal(g.conditions.length, 1);
    assert.equal(g.ignoreCase, false);
    assert.equal(g.convertTypes, false);
  });

  it("newSwitchRule inherits toggles", () => {
    const r = newSwitchRule({ ignoreCase: true, convertTypes: false });
    assert.ok(r.id.length > 0);
    assert.equal(r.conditions.ignoreCase, true);
    assert.equal(r.conditions.convertTypes, false);
    assert.equal(r.conditions.conditions.length, 1);
    assert.notEqual(
      newSwitchRule({ ignoreCase: true, convertTypes: false }).id,
      r.id,
    );
  });
});
