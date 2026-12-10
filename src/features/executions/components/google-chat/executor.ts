import Handlebars from "handlebars";
import { decode } from "html-entities";
import { NonRetriableError } from "inngest";
import { postWebhook } from "@/features/executions/lib/post-webhook";
import { resolveWebhookUrl } from "@/features/executions/lib/resolve-webhook-url";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import { googleChatChannel } from "@/inngest/channels/google-chat";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const SafeString = new Handlebars.SafeString(jsonString);
  return SafeString;
});

type GoogleChatData = {
  variableName?: string;
  credentialId?: string;
  webhookUrl?: string;
  content?: string;
};

export const googleChatExecutor: NodeExecutor<GoogleChatData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  await publish(
    googleChatChannel().status({
      nodeId,
      status: "loading",
    }),
  );

  if (!data.content) {
    await publish(
      googleChatChannel().status({
        nodeId,
        status: "error",
      }),
    );
    throw new NonRetriableError("Google Chat node: Content is missing");
  }

  const rawContent = Handlebars.compile(data.content)(context);
  const content = decode(rawContent);

  try {
    const url = await resolveWebhookUrl({
      credentialId: data.credentialId,
      legacyUrl: data.webhookUrl,
      type: CredentialType.GOOGLE_CHAT,
      userId,
      step,
      nodeName: "Google Chat",
      onError: () =>
        publish(
          googleChatChannel().status({
            nodeId,
            status: "error",
          }),
        ),
    });

    const result = await step.run("google-chat-webhook", async () => {
      await postWebhook({
        url,
        json: {
          text: content.slice(0, 4096),
        },
        nodeName: "Google Chat",
      });

      if (!data.variableName) {
        await publish(
          googleChatChannel().status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError(
          "Google Chat node: Variable name is missing",
        );
      }

      return {
        ...context,
        [data.variableName]: {
          messageContent: content.slice(0, 4096),
        },
      };
    });

    await publish(
      googleChatChannel().status({
        nodeId,
        status: "success",
      }),
    );

    return { context: result, activeHandle: "source-1" };
  } catch (error) {
    await publish(
      googleChatChannel().status({
        nodeId,
        status: "error",
      }),
    );
    throw error;
  }
};
