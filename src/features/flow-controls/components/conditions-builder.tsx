"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { get, useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  CONDITION_TYPES,
  type ConditionType,
  newCondition,
  OPERATORS,
  type RightType,
} from "../lib/conditions/schema";

const TYPE_LABELS: Record<ConditionType, string> = {
  string: "String",
  number: "Number",
  dateTime: "Date & Time",
  boolean: "Boolean",
  array: "Array",
  object: "Object",
};

const COMBINATOR_ITEM_CLASS =
  "text-xs data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary/90 data-[state=on]:hover:text-primary-foreground";

const specOf = (type: ConditionType, operator: string) =>
  OPERATORS[type] && Object.hasOwn(OPERATORS[type], operator)
    ? OPERATORS[type][operator]
    : undefined;

function rightPlaceholder(type: ConditionType, rightType: RightType) {
  const target = rightType === "same" ? type : rightType;
  if (target === "number") return "100";
  if (target === "dateTime") return "2026-12-12T10:00:00Z";
  if (target === "element") return "value in the list";
  return "value or {{variable}}";
}

function ConditionRow({
  base,
  canRemove,
  onRemove,
}: {
  base: string;
  canRemove: boolean;
  onRemove: () => void;
}) {
  const { control, setValue, trigger, formState } = useFormContext();
  const type = useWatch({ control, name: `${base}.type` }) as ConditionType;
  const operator = useWatch({ control, name: `${base}.operator` }) as string;
  const spec = specOf(type, operator);

  const pick = (value: string) => {
    const [nextType, nextOperator] = value.split(":") as [
      ConditionType,
      string,
    ];
    setValue(`${base}.type`, nextType, { shouldDirty: true });
    setValue(`${base}.operator`, nextOperator, { shouldDirty: true });
    if (specOf(nextType, nextOperator)?.rightType === "none") {
      setValue(`${base}.rightValue`, "", { shouldDirty: true });
    }
    // A type/operator change can flip validity of both values, so refresh errors once the user has already seen them.
    if (formState.isSubmitted) void trigger(base);
  };

  // DOM order is left, operator, right, delete (tab order); the grid places delete beside the left value.
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-md border p-2">
      <FormField
        control={control}
        name={`${base}.leftValue`}
        render={({ field }) => (
          <FormItem className="col-start-1 row-start-1 min-w-0 gap-1">
            <FormControl>
              <Input
                aria-label="Value to compare"
                placeholder="{{webhook.payload.amount}}"
                className="font-mono"
                {...field}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <div className="col-start-1 row-start-2 flex items-start gap-2">
        <FormField
          control={control}
          name={`${base}.operator`}
          render={({ field }) => (
            <FormItem className="min-w-0 flex-1 gap-1">
              <Select value={`${type}:${operator}`} onValueChange={pick}>
                <FormControl>
                  <SelectTrigger
                    aria-label="Operator"
                    className="w-full"
                    onBlur={field.onBlur}
                  >
                    <SelectValue placeholder="Select operator">
                      {spec && `${TYPE_LABELS[type]} · ${spec.label}`}
                    </SelectValue>
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {CONDITION_TYPES.map((t) => (
                    <SelectGroup key={t}>
                      <SelectLabel>{TYPE_LABELS[t]}</SelectLabel>
                      {Object.entries(OPERATORS[t]).map(([op, { label }]) => (
                        <SelectItem key={op} value={`${t}:${op}`}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        {spec?.rightType !== "none" && (
          <FormField
            control={control}
            name={`${base}.rightValue`}
            render={({ field }) => (
              <FormItem className="min-w-0 flex-1 gap-1">
                <FormControl>
                  <Input
                    aria-label="Compare against"
                    placeholder={rightPlaceholder(
                      type,
                      spec?.rightType ?? "same",
                    )}
                    className="font-mono"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Remove condition"
        className="col-start-2 row-start-1"
        disabled={!canRemove}
        onClick={onRemove}
      >
        <Trash2Icon />
      </Button>
    </div>
  );
}

function ToggleSwitch({ name, label }: { name: string; label: string }) {
  const { control } = useFormContext();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex items-center gap-2">
          <FormControl>
            <Switch
              checked={field.value ?? false}
              onCheckedChange={field.onChange}
            />
          </FormControl>
          <FormLabel className="font-normal">{label}</FormLabel>
        </FormItem>
      )}
    />
  );
}

export function ConditionsBuilder({
  name,
  showToggles = true,
}: {
  name: string;
  showToggles?: boolean;
}) {
  const {
    control,
    formState: { errors },
  } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name: `${name}.conditions`,
    keyName: "_key",
  });

  // Array-level issues land on `.conditions.root` (rows also have errors) or `.conditions` (no rows).
  const groupError = (get(errors, `${name}.conditions.root`) ??
    get(errors, `${name}.conditions`) ??
    get(errors, name)) as { message?: string } | undefined;

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {fields.map((field, i) => (
          <ConditionRow
            key={field._key}
            base={`${name}.conditions.${i}`}
            canRemove={fields.length > 1}
            onRemove={() => remove(i)}
          />
        ))}
      </div>
      {groupError?.message && (
        <p role="alert" className="text-destructive text-sm">
          {groupError.message}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append(newCondition())}
        >
          <PlusIcon />
          Add condition
        </Button>
        <FormField
          control={control}
          name={`${name}.combinator`}
          render={({ field }) => (
            <FormItem className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs">
                Combine with
              </span>
              <ToggleGroup
                type="single"
                variant="outline"
                size="sm"
                aria-label="Combine conditions with"
                value={field.value}
                onValueChange={(v) => v && field.onChange(v)}
              >
                <ToggleGroupItem value="and" className={COMBINATOR_ITEM_CLASS}>
                  AND
                </ToggleGroupItem>
                <ToggleGroupItem value="or" className={COMBINATOR_ITEM_CLASS}>
                  OR
                </ToggleGroupItem>
              </ToggleGroup>
            </FormItem>
          )}
        />
      </div>
      {showToggles && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ToggleSwitch name={`${name}.ignoreCase`} label="Ignore case" />
          <ToggleSwitch name={`${name}.convertTypes`} label="Convert types" />
        </div>
      )}
    </div>
  );
}
