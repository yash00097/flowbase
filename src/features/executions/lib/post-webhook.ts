import { NonRetriableError } from "inngest";
import ky, { HTTPError, TimeoutError } from "ky";
import { checkPublicHost } from "@/features/executions/lib/public-host";

type PostWebhookArgs = {
  url: string;
  json: unknown;
  nodeName: string;
  blockPrivateHosts?: boolean;
};

// Every error is rebuilt from fixed copy: ky/fetch errors embed the webhook URL,
// and the URL carries the secret token.
const isRetriableStatus = (status: number) =>
  status === 408 || status === 429 || status >= 500;

const toWebhookError = (error: unknown, nodeName: string): Error => {
  if (error instanceof HTTPError) {
    const { status } = error.response;
    const message = `${nodeName} node: Webhook request failed (HTTP ${status})`;
    return isRetriableStatus(status)
      ? new Error(message)
      : new NonRetriableError(message);
  }
  if (error instanceof TimeoutError) {
    return new Error(`${nodeName} node: Webhook request timed out`);
  }
  return new Error(`${nodeName} node: Webhook request failed`);
};

const assertPublicHost = async (url: string, nodeName: string) => {
  let hostname: string;
  try {
    hostname = new URL(url).hostname;
  } catch {
    throw new Error(`${nodeName} node: Webhook request failed`);
  }
  const result = await checkPublicHost(hostname);
  if (result.ok) return;
  throw result.reason === "private-address"
    ? new NonRetriableError(`${nodeName} node: Webhook host is not allowed`)
    : new Error(`${nodeName} node: Webhook request failed`);
};

export const postWebhook = async ({
  url,
  json,
  nodeName,
  blockPrivateHosts,
}: PostWebhookArgs): Promise<void> => {
  if (blockPrivateHosts) await assertPublicHost(url, nodeName);
  try {
    await ky.post(url, { json, redirect: "error", retry: 0 });
  } catch (error) {
    throw toWebhookError(error, nodeName);
  }
};
