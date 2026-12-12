"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  newSwitchRule,
  type SwitchData,
  switchDataSchema,
} from "../../lib/conditions/schema";
import { ConditionsBuilder } from "../conditions-builder";

// ignoreCase/convertTypes are node-level in the form only; they're written onto every rule at submit and never stored at node level.
const switchFormSchema = switchDataSchema.extend({
  ignoreCase: z.boolean(),
  convertTypes: z.boolean(),
});

type SwitchFormInput = z.input<typeof switchFormSchema>;
export type SwitchFormValues = z.output<typeof switchFormSchema>;

const TOGGLES = [
  { name: "ignoreCase", label: "Ignore case" },
  { name: "convertTypes", label: "Convert types" },
] as const;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: SwitchData) => void;
  defaultValues?: Partial<SwitchData>;
}

function buildDefaults(data?: Partial<SwitchData>): SwitchFormInput {
  const first = data?.rules?.[0]?.conditions;
  const toggles = {
    ignoreCase: first?.ignoreCase ?? false,
    convertTypes: first?.convertTypes ?? false,
  };
  return {
    rules: data?.rules?.length ? data.rules : [newSwitchRule(toggles)],
    fallback: data?.fallback ?? "none",
    fallbackName: data?.fallbackName ?? "",
    ...toggles,
  };
}

export const SwitchDialog = ({
  open,
  onOpenChange,
  onSubmit,
  defaultValues,
}: Props) => {
  const form = useForm<SwitchFormInput, unknown, SwitchFormValues>({
    resolver: zodResolver(switchFormSchema),
    defaultValues: buildDefaults(defaultValues),
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "rules",
    keyName: "_key",
  });
  const fallback = useWatch({ control: form.control, name: "fallback" });

  useEffect(() => {
    if (open) form.reset(buildDefaults(defaultValues));
  }, [open, defaultValues, form]);

  const handleFormSubmit = ({
    ignoreCase,
    convertTypes,
    rules,
    ...rest
  }: SwitchFormValues) => {
    onSubmit({
      ...rest,
      rules: rules.map((rule) => ({
        ...rule,
        conditions: { ...rule.conditions, ignoreCase, convertTypes },
      })),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Switch</DialogTitle>
          <DialogDescription>
            Send the workflow down the first rule that matches.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleFormSubmit)}
            className="mt-4 space-y-6"
          >
            <div className="space-y-4">
              {fields.map((field, i) => (
                <section
                  key={field._key}
                  className="space-y-3 rounded-md border p-3"
                >
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 font-medium text-sm">
                      Rule {i + 1}
                    </span>
                    <FormField
                      control={form.control}
                      name={`rules.${i}.outputName`}
                      render={({ field: nameField }) => (
                        <FormItem className="min-w-0 flex-1">
                          <FormControl>
                            <Input
                              aria-label="Output name"
                              placeholder={`Rule ${i + 1}`}
                              {...nameField}
                              value={nameField.value ?? ""}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Remove rule"
                      disabled={fields.length <= 1}
                      onClick={() => remove(i)}
                    >
                      <Trash2Icon />
                    </Button>
                  </div>
                  <ConditionsBuilder
                    name={`rules.${i}.conditions`}
                    showToggles={false}
                  />
                </section>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  append(
                    newSwitchRule({
                      ignoreCase: form.getValues("ignoreCase"),
                      convertTypes: form.getValues("convertTypes"),
                    }),
                  )
                }
              >
                <PlusIcon />
                Add rule
              </Button>
            </div>
            <div className="space-y-3 rounded-md border p-3">
              <FormField
                control={form.control}
                name="fallback"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Fallback output</FormLabel>
                    <Select
                      value={field.value ?? "none"}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">
                          None: stop when nothing matches
                        </SelectItem>
                        <SelectItem value="extra">Extra output</SelectItem>
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
              {fallback === "extra" && (
                <FormField
                  control={form.control}
                  name="fallbackName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fallback name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Fallback"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              )}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                {TOGGLES.map(({ name, label }) => (
                  <FormField
                    key={name}
                    control={form.control}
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
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
