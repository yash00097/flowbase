import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NonRetriableError } from "inngest";
import type { NodeExecutorParams } from "@/features/executions/types";
import { switchExecutor } from "./executor";

const run = async (data: Record<string, unknown>, context = {}) => {
  const statuses: string[] = [];
  const publish = (async (m: Promise<{ data: { status: string } }>) => {
    const msg = await m;
    statuses.push(msg.data.status);
    return msg.data;
  }) as unknown as NodeExecutorParams["publish"];
  const params: NodeExecutorParams = {
    data,
    nodeId: "n1",
    userId: "u1",
    context,
    step: {} as NodeExecutorParams["step"],
    publish,
  };
  return { statuses, promise: switchExecutor(params) };
};

const rule = (
  id: string,
  operator: string,
  rightValue: string,
  leftValue = "{{x}}",
) => ({
  id,
  conditions: {
    combinator: "and",
    conditions: [
      {
        id: `c-${id}`,
        leftValue,
        type: "number",
        operator,
        rightValue,
      },
    ],
  },
});

const R1 = rule("r1", "lt", "10");
const R2 = rule("r2", "lt", "100");
const R3 = rule("r3", "gte", "100");

describe("switchExecutor", () => {
  it("first matching rule wins even when later rules also match", async () => {
    const context = { x: 5 };
    const { statuses, promise } = await run({ rules: [R1, R2, R3] }, context);
    const out = await promise;
    assert.equal(out.activeHandle, "source-r1");
    assert.equal(out.context, context);
    assert.deepEqual(statuses, ["loading", "success"]);
  });

  it("routes to a later rule", async () => {
    assert.equal(
      (await (await run({ rules: [R1, R2, R3] }, { x: 50 })).promise)
        .activeHandle,
      "source-r2",
    );
    assert.equal(
      (await (await run({ rules: [R1, R2, R3] }, { x: 500 })).promise)
        .activeHandle,
      "source-r3",
    );
  });

  it("uses the fallback output when nothing matches and fallback is extra", async () => {
    const { statuses, promise } = await run(
      { rules: [R1, R2], fallback: "extra" },
      { x: 500 },
    );
    assert.equal((await promise).activeHandle, "source-fallback");
    assert.deepEqual(statuses, ["loading", "success"]);
  });

  it("stops (source-none) when nothing matches and fallback is none", async () => {
    const { promise } = await run(
      { rules: [R1, R2], fallback: "none" },
      { x: 500 },
    );
    assert.equal((await promise).activeHandle, "source-none");
  });

  it("defaults fallback to none when omitted", async () => {
    const { promise } = await run({ rules: [R1, R2] }, { x: 500 });
    assert.equal((await promise).activeHandle, "source-none");
  });

  it("falls back when the field is missing", async () => {
    const { statuses, promise } = await run(
      { rules: [R1, R2, R3], fallback: "extra" },
      {},
    );
    assert.equal((await promise).activeHandle, "source-fallback");
    assert.deepEqual(statuses, ["loading", "success"]);
  });

  it("names the failing rule when a rule errors at evaluation", async () => {
    const { statuses, promise } = await run(
      { rules: [R1, rule("r2", "lt", "10", "{{y}}"), R3] },
      { x: 500, y: "text" },
    );
    await assert.rejects(
      promise,
      (e: unknown) =>
        e instanceof NonRetriableError &&
        e.message ===
          'Switch node: Rule 2: Condition 1: expected number, got string "text"',
    );
    assert.deepEqual(statuses, ["loading", "error"]);
  });

  it("names the failing rule when a rule is invalid at parse time", async () => {
    const { promise } = await run({ rules: [R1, rule("r2", "lt", "abc")] });
    await assert.rejects(
      promise,
      (e: unknown) =>
        e instanceof NonRetriableError &&
        e.message === 'Switch node: Rule 2: Condition 1: "abc" is not a number',
    );
  });

  it("rejects with NonRetriableError when no rules are configured", async () => {
    const { statuses, promise } = await run({});
    await assert.rejects(
      promise,
      (e: unknown) =>
        e instanceof NonRetriableError &&
        e.message === "Switch node: Add at least one rule",
    );
    assert.deepEqual(statuses, ["loading", "error"]);
  });
});
