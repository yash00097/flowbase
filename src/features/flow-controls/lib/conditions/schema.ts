import { createId } from "@paralleldrive/cuid2";
import { z } from "zod";
import { type CoerceTarget, parseLiteral } from "./coerce";
import { isTemplate } from "./template";

export const CONDITION_TYPES = [
  "string",
  "number",
  "dateTime",
  "boolean",
  "array",
  "object",
] as const;
export type ConditionType = (typeof CONDITION_TYPES)[number];

export type RightType = "none" | "same" | "number" | "element";

const op = (label: string, rightType: RightType = "same") => ({
  label,
  rightType,
});

const UNARY = {
  exists: op("exists", "none"),
  notExists: op("does not exist", "none"),
  isEmpty: op("is empty", "none"),
  isNotEmpty: op("is not empty", "none"),
};
const EQUALITY = {
  equals: op("is equal to"),
  notEquals: op("is not equal to"),
};

export const OPERATORS: Record<
  ConditionType,
  Record<string, { label: string; rightType: RightType }>
> = {
  string: {
    ...UNARY,
    ...EQUALITY,
    contains: op("contains"),
    notContains: op("does not contain"),
    startsWith: op("starts with"),
    notStartsWith: op("does not start with"),
    endsWith: op("ends with"),
    notEndsWith: op("does not end with"),
  },
  number: {
    ...UNARY,
    ...EQUALITY,
    gt: op("is greater than"),
    lt: op("is less than"),
    gte: op("is greater than or equal to"),
    lte: op("is less than or equal to"),
  },
  dateTime: {
    ...UNARY,
    ...EQUALITY,
    after: op("is after"),
    before: op("is before"),
    afterOrEquals: op("is after or equal to"),
    beforeOrEquals: op("is before or equal to"),
  },
  boolean: {
    ...UNARY,
    isTrue: op("is true", "none"),
    isFalse: op("is false", "none"),
    ...EQUALITY,
  },
  array: {
    ...UNARY,
    contains: op("contains", "element"),
    notContains: op("does not contain", "element"),
    lengthEquals: op("length equal to", "number"),
    lengthNotEquals: op("length not equal to", "number"),
    lengthGt: op("length greater than", "number"),
    lengthLt: op("length less than", "number"),
    lengthGte: op("length greater than or equal to", "number"),
    lengthLte: op("length less than or equal to", "number"),
  },
  object: { ...UNARY },
};

const NOT_PARSEABLE: Record<CoerceTarget, string> = {
  string: "",
  number: "is not a number",
  dateTime: "is not a valid date",
  boolean: "is not true or false",
  array: "is not a JSON array",
  object: "is not a JSON object",
};

function literalError(value: string, target: CoerceTarget) {
  if (isTemplate(value) || parseLiteral(value, target).ok) return undefined;
  return `${JSON.stringify(value)} ${NOT_PARSEABLE[target]}`;
}

export const conditionSchema = z.object({
  id: z.string(),
  leftValue: z.string(),
  type: z.enum(CONDITION_TYPES),
  operator: z.string(),
  rightValue: z.string().optional(),
});

export const conditionGroupSchema = z
  .object(
    {
      combinator: z.enum(["and", "or"]),
      conditions: z
        .array(conditionSchema, { error: "Add at least one condition" })
        .min(1, "Add at least one condition"),
      ignoreCase: z.boolean().default(false),
      convertTypes: z.boolean().default(false),
    },
    { error: "No conditions configured" },
  )
  .superRefine((group, ctx) => {
    for (const [i, c] of group.conditions.entries()) {
      const report = (
        field: "operator" | "leftValue" | "rightValue",
        message: string,
      ) =>
        ctx.addIssue({
          code: "custom",
          message: `Condition ${i + 1}: ${message}`,
          path: ["conditions", i, field],
        });

      const spec = Object.hasOwn(OPERATORS[c.type], c.operator)
        ? OPERATORS[c.type][c.operator]
        : undefined;
      if (!spec) {
        report(
          "operator",
          `unknown operator ${JSON.stringify(c.operator)} for ${c.type}`,
        );
        continue;
      }

      const leftError =
        c.leftValue === ""
          ? "value to compare is required"
          : literalError(c.leftValue, c.type);
      if (leftError) report("leftValue", leftError);

      if (spec.rightType === "none") continue;
      const right = c.rightValue ?? "";
      if (right === "") {
        report("rightValue", "value is required");
        continue;
      }
      const target: CoerceTarget | undefined =
        spec.rightType === "same"
          ? c.type
          : spec.rightType === "number"
            ? "number"
            : undefined;
      const rightError = target && literalError(right, target);
      if (rightError) report("rightValue", rightError);
    }
  });

export const switchRuleSchema = z.object({
  id: z.string().min(1),
  outputName: z.string().optional(),
  conditions: conditionGroupSchema,
});

export const filterDataSchema = z.object({ conditions: conditionGroupSchema });
export const ifConditionsDataSchema = z.object({
  conditions: conditionGroupSchema,
});

export const switchDataSchema = z.object({
  rules: z
    .array(switchRuleSchema, { error: "Add at least one rule" })
    .min(1, "Add at least one rule"),
  fallback: z.enum(["none", "extra"]).default("none"),
  fallbackName: z.string().optional(),
});

export type Condition = z.infer<typeof conditionSchema>;
export type ConditionGroup = z.infer<typeof conditionGroupSchema>;
export type SwitchRule = z.infer<typeof switchRuleSchema>;
export type SwitchData = z.infer<typeof switchDataSchema>;

export const newCondition = (): Condition => ({
  id: createId(),
  leftValue: "",
  type: "string",
  operator: "equals",
  rightValue: "",
});

export const newConditionGroup = (): ConditionGroup => ({
  combinator: "and",
  conditions: [newCondition()],
  ignoreCase: false,
  convertTypes: false,
});

export const newSwitchRule = (
  toggles: Pick<ConditionGroup, "ignoreCase" | "convertTypes">,
): SwitchRule => ({
  id: createId(),
  conditions: { ...newConditionGroup(), ...toggles },
});
