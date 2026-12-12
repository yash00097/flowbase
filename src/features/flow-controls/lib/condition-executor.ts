import { NonRetriableError } from "inngest";
import type { z } from "zod";
import { ConditionTypeError } from "./conditions/evaluate";

export type StatusPublisher = (
  status: "loading" | "success" | "error",
) => Promise<unknown>;

export function parseNodeData<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const [root, index] = issue?.path ?? [];
  const rule = root === "rules" && typeof index === "number";
  throw new ConditionTypeError(
    `${rule ? `Rule ${index + 1}: ` : ""}${issue?.message ?? "Invalid node data"}`,
  );
}

// Evaluation is pure, so no step.run: Inngest retries can't re-hit config errors.
export async function runConditionStep(
  nodeLabel: string,
  publishStatus: StatusPublisher,
  decide: () => string,
): Promise<string> {
  await publishStatus("loading");
  let handle: string;
  try {
    handle = decide();
  } catch (error) {
    await publishStatus("error");
    if (error instanceof ConditionTypeError)
      throw new NonRetriableError(`${nodeLabel}: ${error.message}`);
    throw error;
  }
  await publishStatus("success");
  return handle;
}
