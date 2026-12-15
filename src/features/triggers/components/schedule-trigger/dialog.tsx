"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2Icon } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useTRPC } from "@/trpc/client";
import {
  type ScheduleData,
  type SchedulePreset,
  scheduleDataSchema,
} from "./schedule";
import {
  applyPreset,
  DAY_LABELS,
  HOUR_STEPS,
  MINUTE_STEPS,
  PRESET_TABS,
  type PresetKind,
  previewRuns,
  stateLabel,
  switchPresetKind,
  timezoneOptions,
  toFormValues,
} from "./utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nodeId: string;
  data: unknown;
  onSubmit: (values: ScheduleData) => void;
}

// scheduleDataSchema is annotated ZodType<ScheduleData> (input: unknown), which
// zodResolver can't infer form fields from. The schema's real input is the
// same object shape, so narrow the input type here.
const formSchema = scheduleDataSchema as z.ZodType<ScheduleData, ScheduleData>;

const stepOf = <T extends number>(steps: readonly T[], value: string) =>
  steps.find((step) => String(step) === value);

function NextRuns({ values }: { values: ScheduleData }) {
  const preview = previewRuns(values, new Date());
  return (
    <div className="space-y-2 rounded-lg border p-3" aria-live="polite">
      <h4 className="text-sm font-medium">Next 5 runs</h4>
      {"error" in preview ? (
        <p role="alert" className="text-sm text-destructive">
          {preview.error}
        </p>
      ) : (
        <ol className="space-y-1 font-mono text-sm text-muted-foreground">
          {preview.runs.map((run) => (
            <li key={run}>{run}</li>
          ))}
        </ol>
      )}
    </div>
  );
}

export const ScheduleTriggerDialog = ({
  open,
  onOpenChange,
  nodeId,
  data,
  onSubmit,
}: Props) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const statusOptions = trpc.schedules.getStatus.queryOptions({ nodeId });

  // staleTime 0 makes the false -> true flip of `enabled` refetch on open.
  const { data: status } = useQuery({
    ...statusOptions,
    enabled: open,
    staleTime: 0,
    retry: false,
  });
  const resume = useMutation(
    trpc.schedules.resume.mutationOptions({
      onSuccess: async () => {
        toast.success("Schedule resumed");
        await queryClient.invalidateQueries(statusOptions);
      },
      onError: () => toast.error("Couldn't resume the schedule. Try again."),
    }),
  );

  const form = useForm<ScheduleData, unknown, ScheduleData>({
    resolver: zodResolver(formSchema),
    defaultValues: toFormValues(data),
    mode: "onChange",
  });

  useEffect(() => {
    if (open) form.reset(toFormValues(data));
  }, [open, data, form]);

  const values = form.watch();
  const preset: SchedulePreset = values.preset ?? { kind: "custom" };
  const zones = useMemo(
    () => timezoneOptions(values.timezone),
    [values.timezone],
  );

  const writePreset = (next: Pick<ScheduleData, "preset" | "cron">) => {
    const options = { shouldDirty: true, shouldValidate: true };
    form.setValue("preset", next.preset, options);
    form.setValue("cron", next.cron, options);
  };
  const updatePreset = (next: SchedulePreset) =>
    writePreset(applyPreset(next, form.getValues("cron")));
  const changeKind = (kind: string) =>
    writePreset(
      switchPresetKind(kind as PresetKind, preset, form.getValues("cron")),
    );

  const timeField = (time: string, onTime: (time: string) => void) => (
    <div className="space-y-1.5">
      <Label htmlFor="schedule-time">At</Label>
      <Input
        id="schedule-time"
        type="time"
        value={time}
        onChange={(event) => onTime(event.target.value)}
        className="w-32 font-mono"
      />
    </div>
  );

  const presetFields = () => {
    switch (preset.kind) {
      case "minutes":
        return (
          <div className="space-y-1.5">
            <Label htmlFor="schedule-every">Run every</Label>
            <Select
              value={String(preset.every)}
              onValueChange={(v) => {
                const every = stepOf(MINUTE_STEPS, v);
                if (every) updatePreset({ kind: "minutes", every });
              }}
            >
              <SelectTrigger id="schedule-every" className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MINUTE_STEPS.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n === 1 ? "1 minute" : `${n} minutes`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      case "hours":
        return (
          <div className="flex flex-wrap gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="schedule-every">Run every</Label>
              <Select
                value={String(preset.every)}
                onValueChange={(v) => {
                  const every = stepOf(HOUR_STEPS, v);
                  if (every) updatePreset({ ...preset, every });
                }}
              >
                <SelectTrigger id="schedule-every" className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HOUR_STEPS.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n === 1 ? "1 hour" : `${n} hours`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="schedule-minute">At minute</Label>
              <Input
                id="schedule-minute"
                type="number"
                min={0}
                max={59}
                value={Number.isNaN(preset.minute) ? "" : preset.minute}
                onChange={(event) =>
                  updatePreset({
                    ...preset,
                    minute: event.target.valueAsNumber,
                  })
                }
                className="w-24 font-mono"
              />
            </div>
          </div>
        );
      case "daily":
        return timeField(preset.time, (time) =>
          updatePreset({ ...preset, time }),
        );
      case "weekly":
        return (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label id="schedule-days">On</Label>
              <ToggleGroup
                type="multiple"
                variant="outline"
                aria-labelledby="schedule-days"
                value={preset.days.map(String)}
                onValueChange={(days) =>
                  updatePreset({ ...preset, days: days.map(Number) })
                }
              >
                {DAY_LABELS.map((label, day) => (
                  <ToggleGroupItem key={label} value={String(day)}>
                    {label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            {timeField(preset.time, (time) =>
              updatePreset({ ...preset, time }),
            )}
          </div>
        );
      case "custom":
        return (
          <FormField
            control={form.control}
            name="cron"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cron expression</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="*/15 * * * *"
                    spellCheck={false}
                    autoComplete="off"
                    className="font-mono"
                  />
                </FormControl>
                <FormDescription>
                  Five fields: minute hour day-of-month month weekday.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        );
    }
  };

  const label = stateLabel(status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Schedule Trigger</DialogTitle>
          <DialogDescription>
            Run this workflow on a timetable.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit((submitted) => {
              onSubmit(submitted);
              onOpenChange(false);
            })}
            className="space-y-5"
          >
            {label && (
              <output className="flex items-center justify-between gap-3 rounded-lg border border-destructive/40 p-3">
                <p className="text-sm">{label}</p>
                {status?.state === "paused-failures" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={resume.isPending}
                    onClick={() => resume.mutate({ nodeId })}
                  >
                    {resume.isPending && (
                      <Loader2Icon className="animate-spin motion-reduce:animate-none" />
                    )}
                    Resume
                  </Button>
                )}
              </output>
            )}

            <Tabs value={preset.kind} onValueChange={changeKind}>
              <TabsList className="grid w-full grid-cols-5">
                {PRESET_TABS.map(({ kind, label: tab }) => (
                  <TabsTrigger key={kind} value={kind}>
                    {tab}
                  </TabsTrigger>
                ))}
              </TabsList>
              <TabsContent value={preset.kind} className="pt-2">
                {presetFields()}
                {preset.kind !== "custom" && (
                  <p className="mt-3 font-mono text-xs text-muted-foreground">
                    cron: {values.cron}
                  </p>
                )}
              </TabsContent>
            </Tabs>

            <FormField
              control={form.control}
              name="timezone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Timezone</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="max-h-72">
                      {zones.map((zone) => (
                        <SelectItem key={zone} value={zone}>
                          {zone}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {open && <NextRuns values={values} />}

            <FormField
              control={form.control}
              name="active"
              render={({ field }) => (
                <FormItem className="flex items-center justify-between gap-4 rounded-lg border p-3">
                  <div className="space-y-0.5">
                    <FormLabel>Active</FormLabel>
                    <FormDescription>
                      Takes effect when you save the workflow.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <p className="text-xs text-muted-foreground">
              <code className="rounded bg-muted px-1 py-0.5 font-mono">
                {"{{schedule.previousRunAt}}"}
              </code>{" "}
              is the previous fired time. It is empty on the first run after
              turning on or editing the schedule.
            </p>

            <DialogFooter>
              <Button type="submit">Save Schedule</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
