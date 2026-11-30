"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCredentialsByType } from "@/features/credentials/hooks/use-credentials";
import {
  AI_PROVIDERS,
  type AiNodeData,
  type AiProviderId,
  isPresetModel,
  modelIdSchema,
  resolveModel,
} from "../../lib/ai-providers";

const CUSTOM_MODEL = "__custom__";

const formSchema = z.object({
  variableName: z
    .string()
    .min(1, { message: "Variable name is required" })
    .regex(/^[a-zA-Z_$][a-zA-Z0-9_$]*$/, {
      message:
        "Variable name must start with a letter or underscore and contain only letters, numbers, and underscores",
    }),
  credentialId: z.string().min(1, { message: "Credential is required" }),
  model: modelIdSchema,
  systemPrompt: z.string().optional(),
  userPrompt: z.string().min(1, "User prompt is required"),
});

export type AiFormValues = z.infer<typeof formSchema>;

interface Props {
  provider: AiProviderId;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (value: AiFormValues) => void;
  defaultValues?: Partial<AiNodeData>;
}

const toFormValues = (
  provider: AiProviderId,
  defaults?: Partial<AiNodeData>,
): AiFormValues => ({
  variableName: defaults?.variableName || "",
  credentialId: defaults?.credentialId || "",
  model: resolveModel(provider, defaults?.model),
  systemPrompt: defaults?.systemPrompt || "",
  userPrompt: defaults?.userPrompt || "",
});

export const AiDialog = ({
  provider,
  open,
  onOpenChange,
  onSubmit,
  defaultValues,
}: Props) => {
  const { label, logo, credentialType, models } = AI_PROVIDERS[provider];
  const defaultVariableName = `my${label.replace(/\s/g, "")}Result`;

  const { data: credentials, isLoading: isLoadingCredentials } =
    useCredentialsByType(credentialType);

  const [isCustom, setIsCustom] = useState(
    () =>
      !isPresetModel(provider, resolveModel(provider, defaultValues?.model)),
  );

  const form = useForm<AiFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: toFormValues(provider, defaultValues),
  });

  // Keep the latest defaults in a ref so the reset below fires only when the
  // dialog opens, not whenever the parent passes a new object while it is open.
  const latestDefaults = useRef(defaultValues);
  useEffect(() => {
    latestDefaults.current = defaultValues;
  });

  useEffect(() => {
    if (!open) return;
    const values = toFormValues(provider, latestDefaults.current);
    form.reset(values);
    setIsCustom(!isPresetModel(provider, values.model));
  }, [open, provider, form]);

  const watchVariableName = form.watch("variableName") || defaultVariableName;

  const handleFormSubmit = (data: AiFormValues) => {
    onSubmit(data);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{label} Configuration</DialogTitle>
          <DialogDescription>
            Configure the AI model and prompt for this node.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleFormSubmit)}
            className="space-y-8 mt-4"
          >
            <FormField
              control={form.control}
              name="variableName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Variable Name</FormLabel>
                  <FormControl>
                    <Input placeholder={defaultVariableName} {...field} />
                  </FormControl>
                  <FormDescription>
                    Use this name to reference the result in other nodes:{""}{" "}
                    {`{{${watchVariableName}.text}}`}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="credentialId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{label} Credential</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                    disabled={isLoadingCredentials || !credentials?.length}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a credential" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {credentials?.map((credential) => (
                        <SelectItem key={credential.id} value={credential.id}>
                          <div className="flex items-center gap-2">
                            <Image
                              src={logo}
                              alt={label}
                              width={16}
                              height={16}
                            />
                            {credential.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="model"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Model</FormLabel>
                  <Select
                    value={isCustom ? CUSTOM_MODEL : field.value}
                    onValueChange={(value) => {
                      const custom = value === CUSTOM_MODEL;
                      setIsCustom(custom);
                      field.onChange(custom ? "" : value);
                    }}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select a model" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {models.map((model) => (
                        <SelectItem key={model} value={model}>
                          {model === models[0] ? `${model} (default)` : model}
                        </SelectItem>
                      ))}
                      <SelectItem value={CUSTOM_MODEL}>Custom…</SelectItem>
                    </SelectContent>
                  </Select>
                  {isCustom && (
                    <Input
                      aria-label="Custom model ID"
                      aria-invalid={fieldState.invalid}
                      placeholder={`e.g. ${models[0]}`}
                      {...field}
                    />
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="systemPrompt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>System Prompt (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="You are a helpful assistant that provides concise answers."
                      className="min-h-30 font-mono text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    The prompt to send to the AI. Use {"{{variables}}"} for
                    simple values or {"{{json variable}}"} to stringify objects
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="userPrompt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User Prompt</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="summarize this text: {{json httpResponse.data}}"
                      className="min-h-30 font-mono text-sm"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Sets the behavior of the assistant. Use {"{{variables}}"}{" "}
                    for simple values or {"{{json variable}}"} to stringify
                    objects
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="mt-4">
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
