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
  filterDataSchema,
  newConditionGroup,
} from "../../lib/conditions/schema";
import { ConditionsBuilder } from "../conditions-builder";

type FilterFormInput = z.input<typeof filterDataSchema>;
export type FilterFormValues = z.infer<typeof filterDataSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: FilterFormValues) => void;
  defaultValues?: Partial<FilterFormInput>;
}

export const FilterDialog = ({
  open,
  onOpenChange,
  onSubmit,
  defaultValues,
}: Props) => {
  const form = useForm<FilterFormInput, unknown, FilterFormValues>({
    resolver: zodResolver(filterDataSchema),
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

  const handleFormSubmit = (values: FilterFormValues) => {
    onSubmit(values);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Filter</DialogTitle>
          <DialogDescription>
            Continue only when these conditions match. Otherwise this branch
            stops.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleFormSubmit)}
            className="mt-4 space-y-6"
          >
            <ConditionsBuilder name="conditions" />
            <DialogFooter>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
