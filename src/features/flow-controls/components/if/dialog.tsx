"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form } from "@/components/ui/form";
import {
  ifConditionsDataSchema,
  newConditionGroup,
} from "../../lib/conditions/schema";
import { ConditionsBuilder } from "../conditions-builder";

type IfFormInput = z.input<typeof ifConditionsDataSchema>;
export type IfFormValues = z.infer<typeof ifConditionsDataSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: IfFormValues) => void;
  defaultValues?: Partial<IfFormInput> & { condition?: string };
}

export const IfDialog = ({
  open,
  onOpenChange,
  onSubmit,
  defaultValues,
}: Props) => {
  const form = useForm<IfFormInput, unknown, IfFormValues>({
    resolver: zodResolver(ifConditionsDataSchema),
    defaultValues: {
      conditions: defaultValues?.conditions ?? newConditionGroup(),
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        conditions: defaultValues?.conditions ?? newConditionGroup(),
      });
    }
  }, [open, defaultValues, form]);

  const handleFormSubmit = (values: IfFormValues) => {
    onSubmit(values);
    onOpenChange(false);
  };

  const legacyCondition = defaultValues?.conditions
    ? undefined
    : defaultValues?.condition;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>If Configuration</DialogTitle>
          <DialogDescription>
            Branch to the True path when these conditions match, otherwise to
            the False path.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleFormSubmit)}
            className="mt-4 space-y-6"
          >
            {legacyCondition && (
              <div className="space-y-1.5">
                <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-all rounded-md bg-muted p-2 font-mono text-xs text-muted-foreground">
                  {legacyCondition}
                </pre>
                <p className="text-xs text-muted-foreground">
                  Legacy expression. It no longer runs; rebuild it with
                  conditions.
                </p>
              </div>
            )}
            <ConditionsBuilder name="conditions" />
            <DialogFooter>
              <Button type="submit">Save Condition</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
