import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NonRetriableError } from "inngest";
import { z } from "zod";
import { parseNodeData, runConditionStep } from "./condition-executor";
import { ConditionTypeError } from "./conditions/evaluate";
import { filterDataSchema } from "./conditions/schema";

const recorder = () => {
  const statuses: string[] = [];
  return {
    statuses,
    publish: async (status: "loading" | "success" | "error") => {
      statuses.push(status);
    },
  };
};

describe("runConditionStep", () => {
  it("returns the handle and publishes loading, success", async () => {
    const r = recorder();
    const out = await runConditionStep(
      "Filter node",
      r.publish,
      () => "source-1",
    );
    assert.equal(out, "source-1");
    assert.deepEqual(r.statuses, ["loading", "success"]);
  });

  it("wraps ConditionTypeError as NonRetriableError", async () => {
    const r = recorder();
    await assert.rejects(
      runConditionStep("Filter node", r.publish, () => {
        throw new ConditionTypeError("Condition 1: x");
      }),
      (e: unknown) =>
        e instanceof NonRetriableError &&
        e.message === "Filter node: Condition 1: x",
    );
    assert.deepEqual(r.statuses, ["loading", "error"]);
  });

  it("rethrows other errors unchanged", async () => {
    const r = recorder();
    const boom = new Error("boom");
    await assert.rejects(
      runConditionStep("Filter node", r.publish, () => {
        throw boom;
      }),
      (e: unknown) => e === boom,
    );
    assert.deepEqual(r.statuses, ["loading", "error"]);
  });
});

describe("parseNodeData", () => {
  it("returns parsed data", () => {
    const data = {
      conditions: {
        combinator: "and",
        conditions: [
          {
            id: "c1",
            leftValue: "a",
            type: "string",
            operator: "equals",
            rightValue: "b",
          },
        ],
      },
    };
    const out = parseNodeData(filterDataSchema, data);
    assert.equal(out.conditions.ignoreCase, false);
    assert.equal(out.conditions.conditions.length, 1);
  });

  it("wraps a Zod failure as ConditionTypeError with the issue message", () => {
    assert.throws(
      () => parseNodeData(filterDataSchema, {}),
      (e: unknown) =>
        e instanceof ConditionTypeError &&
        e.message === "No conditions configured",
    );
  });

  it("carries superRefine message verbatim", () => {
    const data = {
      conditions: {
        combinator: "and",
        conditions: [
          {
            id: "c1",
            leftValue: "a",
            type: "number",
            operator: "gt",
            rightValue: "abc",
          },
        ],
      },
    };
    assert.throws(
      () => parseNodeData(filterDataSchema, data),
      (e: unknown) =>
        e instanceof ConditionTypeError &&
        e.message.startsWith("Condition 1: "),
    );
  });

  it("works with any zod schema", () => {
    assert.throws(
      () => parseNodeData(z.object({ a: z.string("need a") }), {}),
      ConditionTypeError,
    );
  });
});
