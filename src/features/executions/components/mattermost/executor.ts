import Handlebars from "handlebars";
import { decode } from "html-entities";
import { NonRetriableError } from "inngest";
import { postWebhook } from "@/features/executions/lib/post-webhook";
import { resolveWebhookUrl } from "@/features/executions/lib/resolve-webhook-url";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import { mattermostChannel } from "@/inngest/channels/mattermost";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const SafeString = new Handlebars.SafeString(jsonString);
  return SafeString;
});

type MattermostData = {
  variableName?: string;
  credentialId?: string;
  webhookUrl?: string;
  content?: string;
};

export const mattermostExecutor: NodeExecutor<MattermostData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  await publish(
    mattermostChannel().status({
      nodeId,
      status: "loading",
    }),
  );

  if (!data.content) {
    await publish(
      mattermostChannel().status({
        nodeId,
        status: "error",
      }),
    );
    throw new NonRetriableError("Mattermost node: Content is missing");
  }

  const rawContent = Handlebars.compile(data.content)(context);
  const content = decode(rawContent);

  try {
    const url = await resolveWebhookUrl({
      credentialId: data.credentialId,
      legacyUrl: data.webhookUrl,
      type: CredentialType.MATTERMOST,
      userId,
      step,
      nodeName: "Mattermost",
      onError: () =>
        publish(
          mattermostChannel().status({
            nodeId,
            status: "error",
          }),
        ),
    });

    const result = await step.run("mattermost-webhook", async () => {
      await postWebhook({
        url,
        json: {
          text: content.slice(0, 16383),
        },
        nodeName: "Mattermost",
        blockPrivateHosts: true,
      });

      if (!data.variableName) {
        await publish(
          mattermostChannel().status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError(
          "Mattermost node: Variable name is missing",
        );
      }

      return {
        ...context,
        [data.variableName]: {
          messageContent: content.slice(0, 16383),
        },
      };
    });

    await publish(
      mattermostChannel().status({
        nodeId,
        status: "success",
      }),
    );

    return { context: result, activeHandle: "source-1" };
  } catch (error) {
    await publish(
      mattermostChannel().status({
        nodeId,
        status: "error",
      }),
    );
    throw error;
  }
};
