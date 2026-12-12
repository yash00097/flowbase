import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NonRetriableError } from "inngest";
import type { NodeExecutorParams } from "@/features/executions/types";
import { ifExecutor } from "./executor";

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
  return { statuses, promise: ifExecutor(params) };
};

const equalsGroup = (rightValue: string) => ({
  combinator: "and",
  conditions: [
    {
      id: "c1",
      leftValue: "{{a}}",
      type: "string",
      operator: "equals",
      rightValue,
    },
  ],
});

const LEGACY_MESSAGE =
  "If node: this condition uses the old expression format. Open the node and rebuild it with the condition builder.";

describe("ifExecutor", () => {
  it("routes to source-true when the condition matches", async () => {
    const context = { a: "x" };
    const { statuses, promise } = await run(
      { conditions: equalsGroup("x") },
      context,
    );
    const out = await promise;
    assert.equal(out.activeHandle, "source-true");
    assert.equal(out.context, context);
    assert.deepEqual(statuses, ["loading", "success"]);
  });

  it("routes to source-false when the condition does not match", async () => {
    const { statuses, promise } = await run(
      { conditions: equalsGroup("x") },
      { a: "y" },
    );
    assert.equal((await promise).activeHandle, "source-false");
    assert.deepEqual(statuses, ["loading", "success"]);
  });

  it("rejects a legacy-only expression without evaluating it", async () => {
    const { statuses, promise } = await run({ condition: "1 === 1" });
    await assert.rejects(
      promise,
      (e: unknown) =>
        e instanceof NonRetriableError && e.message === LEGACY_MESSAGE,
    );
    assert.deepEqual(statuses, ["loading", "error"]);
  });

  it("prefers structured conditions over a stale legacy expression", async () => {
    const { statuses, promise } = await run(
      { condition: "process.exit(1)", conditions: equalsGroup("x") },
      { a: "x" },
    );
    assert.equal((await promise).activeHandle, "source-true");
    assert.deepEqual(statuses, ["loading", "success"]);
  });

  it("rejects with NonRetriableError when nothing is configured", async () => {
    const { statuses, promise } = await run({});
    await assert.rejects(
      promise,
      (e: unknown) =>
        e instanceof NonRetriableError &&
        e.message === "If node: no conditions configured",
    );
    assert.deepEqual(statuses, ["loading", "error"]);
  });
});
