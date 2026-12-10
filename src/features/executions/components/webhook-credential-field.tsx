"use client";

import Image from "next/image";
import Link from "next/link";
import type { Control, FieldValues, Path } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCredentialsByType } from "@/features/credentials/hooks/use-credentials";
import { CREDENTIAL_TYPES } from "@/features/credentials/lib/credential-types";
import type { CredentialType } from "@/generated/prisma";

type Props<TFieldValues extends FieldValues & { credentialId: string }> = {
  control: Control<TFieldValues>;
  type: CredentialType;
  legacyWebhookUrl?: string;
};

export const WebhookCredentialField = <
  TFieldValues extends FieldValues & { credentialId: string },
>({
  control,
  type,
  legacyWebhookUrl,
}: Props<TFieldValues>) => {
  const { data: credentials, isLoading } = useCredentialsByType(type);
  const { label, logo } = CREDENTIAL_TYPES[type];
  const isEmptyList = !credentials?.length;

  return (
    <FormField
      control={control}
      name={"credentialId" as Path<TFieldValues>}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{`${label} Credential`}</FormLabel>
          <Select
            onValueChange={field.onChange}
            value={field.value || undefined}
            disabled={isLoading || isEmptyList}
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
                    <Image src={logo} alt={label} width={16} height={16} />
                    {credential.name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormDescription>
            {!isLoading && isEmptyList ? (
              // New tab: the workflow editor may hold unsaved changes.
              <Link
                href="/credentials/new"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                Add a webhook credential
              </Link>
            ) : (
              "Choose the saved webhook URL to post to."
            )}
          </FormDescription>
          {legacyWebhookUrl && !field.value && (
            <p className="text-sm text-muted-foreground">
              This node still uses an inline webhook URL. Pick a credential to
              move it.
            </p>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
};
