import { NonRetriableError } from "inngest";
import { CREDENTIAL_TYPES } from "@/features/credentials/lib/credential-types";
import type { NodeExecutorParams } from "@/features/executions/types";
import type { CredentialType } from "@/generated/prisma";
import prisma from "@/lib/db";
import { decrypt } from "@/lib/encryption";

type ResolveWebhookUrlArgs = {
  credentialId?: string;
  legacyUrl?: string;
  type: CredentialType;
  userId: string;
  step: NodeExecutorParams["step"];
  nodeName: string;
  onError: () => Promise<unknown>;
};

const safeDecrypt = (value: string) => {
  try {
    return decrypt(value);
  } catch {
    return undefined;
  }
};

export const resolveWebhookUrl = async ({
  credentialId,
  legacyUrl,
  type,
  userId,
  step,
  nodeName,
  onError,
}: ResolveWebhookUrlArgs): Promise<string> => {
  const fail = async (message: string): Promise<never> => {
    await onError();
    throw new NonRetriableError(`${nodeName} node: ${message}`);
  };

  let candidate = legacyUrl;
  if (credentialId) {
    // Only ciphertext crosses the step boundary; decrypting outside keeps the URL out of memoized step output.
    const credential = await step.run(
      `get-${type.toLowerCase().replaceAll("_", "-")}-credential`,
      () =>
        prisma.credential.findFirst({
          where: { id: credentialId, userId, type },
          select: { value: true },
        }),
    );
    candidate = credential ? safeDecrypt(credential.value) : undefined;
  }

  if (!candidate) return fail("Webhook credential is missing");

  const invalid = CREDENTIAL_TYPES[type].validateValue?.(candidate);
  if (invalid) return fail(invalid);

  return candidate.trim();
};
