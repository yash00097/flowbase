"use client";

import { CredentialType } from "@/generated/prisma";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ExternalLinkIcon } from "lucide-react";
import {
    useCreateCredential,
    useUpdateCredential,
    useSuspenseCredential,
} from "../hooks/use-credentials";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { CREDENTIAL_TYPES } from "../lib/credential-types";
import { CredentialTypePicker } from "./credential-type-picker";

// Required checks live in one superRefine: Zod skips object refinements once a field check fails,
// so field-level .min(1) would hide the second error.
const createFormSchema = (isEdit: boolean) =>
    z
        .object({
            name: z.string(),
            type: z.enum(CredentialType),
            value: z.string(),
        })
        .superRefine(({ name, type, value }, ctx) => {
            if (!name.trim()) {
                ctx.addIssue({ code: "custom", path: ["name"], message: "Name is required" });
            }
            if (!isEdit && !value.trim()) {
                ctx.addIssue({
                    code: "custom",
                    path: ["value"],
                    message: `${CREDENTIAL_TYPES[type].valueLabel} is required`,
                });
            }
            const message = value.trim() ? CREDENTIAL_TYPES[type].validateValue?.(value) : null;
            if (message) {
                ctx.addIssue({ code: "custom", path: ["value"], message });
            }
        });

type FormValues = z.infer<ReturnType<typeof createFormSchema>>;

const normalizeSecret = (value: string) => value.trim() || undefined;

interface CredentialFormProps {
  initialData?: {
    id?: string;
    name: string;
    type: CredentialType;
  };
}

export const CredentialForm = ({ initialData }: CredentialFormProps) => {
    const router = useRouter();
    const createCredential = useCreateCredential();
    const updateCredential = useUpdateCredential();
    const { handleError, modal } = useUpgradeModal();

    const isEdit = !!initialData?.id;
    const schema = useMemo(() => createFormSchema(isEdit), [isEdit]);

    const form = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: initialData
            ? { ...initialData, value: "" }
            : {
                name: CREDENTIAL_TYPES.OPENAI.defaultName,
                type: CredentialType.OPENAI,
                value: "",
            },
    });

    const type = form.watch("type");
    const config = CREDENTIAL_TYPES[type];
    // Read during render to subscribe to dirtyFields.
    const { dirtyFields } = form.formState;

    const handleTypeChange = (next: CredentialType) => {
        form.setValue("type", next);
        if (!dirtyFields.name) {
            // No shouldDirty: only user typing marks the name as theirs.
            form.setValue("name", CREDENTIAL_TYPES[next].defaultName);
        }
    };

    const onSubmit = async (values: FormValues) => {
        const value = normalizeSecret(values.value);

        if (isEdit && initialData?.id) {
            await updateCredential.mutateAsync({
                id: initialData.id,
                name: values.name,
                type: values.type,
                ...(value && { value }),
            });
        } else {
            await createCredential.mutateAsync(
                { name: values.name, type: values.type, value: value ?? "" },
                {
                    onSuccess: (data) => {
                        router.push(`/credentials/${data.id}`);
                    },
                    onError: (error) => {
                        handleError(error);
                    },
                },
            );
        }
    };

    return(
        <>
            {modal}
            <Card className="shadow-none">
                <CardHeader>
                    <CardTitle>
                        {isEdit ? "Edit Credential" : "Create Credential"}
                    </CardTitle>
                    <CardDescription>
                        {isEdit
                            ? "Update your API key or credential details"
                            : "Add a new API key or credential to your account"}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form
                            onSubmit={form.handleSubmit(onSubmit)}
                            className="space-y-6"
                        >
                        <CredentialTypePicker
                            value={type}
                            onChange={handleTypeChange}
                            locked={isEdit}
                        />
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder={config.defaultName} {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="value"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>{config.valueLabel}</FormLabel>
                                    <FormControl>
                                        <Input
                                            type="password"
                                            autoComplete="off"
                                            placeholder={
                                                isEdit
                                                    ? `Leave blank to keep the current ${config.valueLabel}`
                                                    : config.valuePlaceholder
                                            }
                                            {...field}
                                        />
                                    </FormControl>
                                    {config.docs && (
                                        <a
                                            href={config.docs.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-muted-foreground hover:text-foreground inline-flex w-fit items-center gap-1 text-xs underline-offset-4 hover:underline"
                                        >
                                            {config.docs.text}
                                            <ExternalLinkIcon className="size-3" />
                                        </a>
                                    )}
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="flex gap-4">
                            <Button
                                type="submit"
                                disabled={
                                createCredential.isPending ||
                                updateCredential.isPending
                                }
                            >
                                {isEdit ? "Update" : "Create"}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                asChild
                            >
                                <Link href="/credentials" prefetch>Cancel</Link>
                            </Button>
                        </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </>
    );
};

export const CredentialView = ({credentialId,}: {credentialId: string}) => {
  const { data: credential } = useSuspenseCredential(credentialId);

  return <CredentialForm initialData={credential} />;
};