"use client";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogFooter,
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
import { Textarea } from "@/components/ui/textarea";
import z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { WebhookCredentialField } from "@/features/executions/components/webhook-credential-field";
import { CredentialType } from "@/generated/prisma";



const formSchema = z.object({
    variableName: z
        .string()
        .min(1, { message: "Variable name is required" })
        .regex(/^[a-zA-Z_$][a-zA-Z0-9_$]*$/, { 
            message: "Variable name must start with a letter or underscore and contain only letters, numbers, and underscores",
        }),
    content: z
        .string()
        .min(1, { message: "Message content is required" })
        .max(40000, { message: "Slack messages cannot be longer than 40,000 characters" }),
    credentialId: z.string().min(1, { message: "Credential is required" }),
});

export type SlackFormValues = z.infer<typeof formSchema>
interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (value: SlackFormValues) => void;
  defaultValues?: Partial<SlackFormValues>;
  legacyWebhookUrl?: string;
}

export const SlackDialog = ({ 
    open, 
    onOpenChange, 
    onSubmit, 
    defaultValues = {},
    legacyWebhookUrl,
}: Props) => {

    const form = useForm<SlackFormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            variableName: defaultValues.variableName || "",
            content: defaultValues.content || "",
            credentialId: defaultValues.credentialId || "",
        }
    });

    // Reset form values when dialog opens with new defaults
    useEffect(() => {
    if (open) {
        form.reset({
            variableName: defaultValues.variableName || "",
            content: defaultValues.content || "",
            credentialId: defaultValues.credentialId || "",
        });
    }
    }, [open, defaultValues, form]);

    const watchVariableName = form.watch("variableName") || "mySlackMessage";

    const handleFormSubmit = (data: SlackFormValues) => {
        onSubmit(data);
        onOpenChange(false);
    }

    return(
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Slack Configuration</DialogTitle>
                    <DialogDescription>
                        Configure the Slack webhook settings for this node.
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
                                        <Input
                                            placeholder="mySlackMessage"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        Use this name to reference the result in other nodes:{""} {`{{${watchVariableName}.messageContent}}`} 
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <WebhookCredentialField
                            control={form.control}
                            type={CredentialType.SLACK}
                            legacyWebhookUrl={legacyWebhookUrl}
                        />
                        <FormField
                            control={form.control}
                            name="content"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Message Content</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Hello from Flowise! This is a message sent to Slack using an incoming webhook."
                                            className="min-h-30 font-mono text-sm"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormDescription>
                                       The message to send. Use {"{{variables}}"} for simple values or {"{{json variable}}"} to stringify objects. For Workflow Builder webhooks, name the webhook variable "content".
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        
                        <DialogFooter className="mt-4">
                            <Button type="submit">
                                Save
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}