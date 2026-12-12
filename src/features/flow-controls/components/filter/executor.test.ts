import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NonRetriableError } from "inngest";
import type { NodeExecutorParams } from "@/features/executions/types";
import { filterExecutor } from "./executor";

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
  return { statuses, promise: filterExecutor(params) };
};

const gtGroup = (rightValue: string) => ({
  conditions: {
    combinator: "and",
    conditions: [
      {
        id: "c1",
        leftValue: "{{webhook.payload.amount}}",
        type: "number",
        operator: "gt",
        rightValue,
      },
    ],
  },
});

const ctx = (amount?: number) => ({
  webhook: { payload: amount === undefined ? {} : { amount } },
});

describe("filterExecutor", () => {
  it("passes when the condition matches", async () => {
    const context = ctx(150);
    const { statuses, promise } = await run(gtGroup("100"), context);
    const out = await promise;
    assert.equal(out.context, context);
    assert.equal(out.activeHandle, "source-1");
    assert.deepEqual(statuses, ["loading", "success"]);
  });

  it("drops when the condition does not match", async () => {
    const { statuses, promise } = await run(gtGroup("100"), ctx(50));
    assert.equal((await promise).activeHandle, "source-filtered");
    assert.deepEqual(statuses, ["loading", "success"]);
  });

  it("drops when the field is missing", async () => {
    const { statuses, promise } = await run(gtGroup("100"), ctx());
    assert.equal((await promise).activeHandle, "source-filtered");
    assert.deepEqual(statuses, ["loading", "success"]);
  });

  it("rejects with NonRetriableError when no conditions are configured", async () => {
    const { statuses, promise } = await run({});
    await assert.rejects(
      promise,
      (e: unknown) =>
        e instanceof NonRetriableError &&
        e.message === "Filter node: No conditions configured",
    );
    assert.deepEqual(statuses, ["loading", "error"]);
  });

  it("rejects a literal right value that is not a number", async () => {
    const { statuses, promise } = await run(gtGroup("abc"), ctx(150));
    await assert.rejects(
      promise,
      (e: unknown) =>
        e instanceof NonRetriableError &&
        e.message === 'Filter node: Condition 1: "abc" is not a number',
    );
    assert.deepEqual(statuses, ["loading", "error"]);
  });
});
