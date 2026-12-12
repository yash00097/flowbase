import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ConditionGroup } from "./conditions/schema";
import {
  describeConditions,
  describeSwitch,
  LEGACY_IF_DESCRIPTION,
} from "./describe";

const group = (n: number, combinator: "and" | "or") => ({
  combinator,
  conditions: Array.from({ length: n }, (_, i) => ({
    id: `c${i}`,
    leftValue: "a",
    type: "string" as const,
    operator: "equals",
    rightValue: "b",
  })),
  ignoreCase: false,
  convertTypes: false,
});

const rules = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: `r${i}`,
    conditions: group(1, "and"),
  }));

describe("describeConditions", () => {
  it("not configured", () => {
    assert.equal(describeConditions(undefined), "Not configured");
  });
  it("singular, no combinator", () => {
    assert.equal(describeConditions(group(1, "and")), "1 condition");
  });
  it("plural or", () => {
    assert.equal(describeConditions(group(3, "or")), "3 conditions · OR");
  });
  it("plural and", () => {
    assert.equal(describeConditions(group(2, "and")), "2 conditions · AND");
  });
  it("empty list is not configured", () => {
    assert.equal(describeConditions(group(0, "and")), "Not configured");
  });
  it("defaults to AND when the combinator is missing", () => {
    const { combinator: _combinator, ...rest } = group(2, "and");
    assert.equal(
      describeConditions(rest as unknown as ConditionGroup),
      "2 conditions · AND",
    );
  });
});

describe("describeSwitch", () => {
  it("not configured", () => {
    assert.equal(describeSwitch({}), "Not configured");
    assert.equal(describeSwitch(undefined), "Not configured");
  });
  it("one rule, no fallback", () => {
    assert.equal(
      describeSwitch({ rules: rules(1), fallback: "none" }),
      "1 rule",
    );
  });
  it("three rules with fallback", () => {
    assert.equal(
      describeSwitch({ rules: rules(3), fallback: "extra" }),
      "3 rules · fallback",
    );
  });
});

describe("LEGACY_IF_DESCRIPTION", () => {
  it("is pinned", () => {
    assert.equal(LEGACY_IF_DESCRIPTION, "Legacy expression · open to rebuild");
  });
});
