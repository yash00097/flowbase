import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FILTER_DROP_HANDLE,
  FILTER_PASS_HANDLE,
  IF_FALSE_HANDLE,
  IF_TRUE_HANDLE,
  pruneSwitchEdges,
  SWITCH_FALLBACK_HANDLE,
  SWITCH_NONE_HANDLE,
  switchOutputIds,
  switchRuleHandle,
} from "./handles";

const rule = (id: string) => ({
  id,
  conditions: {
    combinator: "and" as const,
    conditions: [],
    ignoreCase: false,
    convertTypes: false,
  },
});

describe("handle constants", () => {
  it("keep saved ids", () => {
    assert.equal(IF_TRUE_HANDLE, "source-true");
    assert.equal(IF_FALSE_HANDLE, "source-false");
    assert.equal(FILTER_PASS_HANDLE, "source-1");
    assert.equal(FILTER_DROP_HANDLE, "source-filtered");
    assert.equal(SWITCH_FALLBACK_HANDLE, "source-fallback");
    assert.equal(SWITCH_NONE_HANDLE, "source-none");
    assert.equal(switchRuleHandle("r1"), "source-r1");
  });
});

describe("switchOutputIds", () => {
  const rules = [rule("r1"), rule("r2")];
  it("adds fallback when extra", () => {
    assert.deepEqual(switchOutputIds({ rules, fallback: "extra" }), [
      "source-r1",
      "source-r2",
      "source-fallback",
    ]);
  });
  it("omits fallback when none", () => {
    assert.deepEqual(switchOutputIds({ rules, fallback: "none" }), [
      "source-r1",
      "source-r2",
    ]);
  });
});

describe("pruneSwitchEdges", () => {
  const edges = [
    { id: "a", source: "sw", sourceHandle: "source-gone" },
    { id: "b", source: "sw", sourceHandle: "source-r1" },
    { id: "c", source: "other", sourceHandle: "source-gone" },
    { id: "d", source: "sw", sourceHandle: null },
  ];
  it("drops invalid handles of the node, keeps the rest", () => {
    const out = pruneSwitchEdges(edges, "sw", new Set(["source-r1"]));
    assert.deepEqual(
      out.map((e) => e.id),
      ["b", "c"],
    );
  });
});
