import type { NodeExecutor } from "@/features/executions/types";
import { decode } from "html-entities";
import { NonRetriableError } from "inngest";
import Handlebars from "handlebars";
import { slackChannel } from "@/inngest/channels/slack";
import { CredentialType } from "@/generated/prisma";
import { postWebhook } from "@/features/executions/lib/post-webhook";
import { resolveWebhookUrl } from "@/features/executions/lib/resolve-webhook-url";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const SafeString = new Handlebars.SafeString(jsonString);
  return SafeString;
});

type SlackData = {
  variableName?: string;
  credentialId?: string;
  webhookUrl?: string;
  content?: string;
}

export const slackExecutor: NodeExecutor<SlackData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  await publish(
    slackChannel().status({
      nodeId,
      status: "loading",
    }),
  );

  if (!data.content) {
    await publish(
      slackChannel().status({
        nodeId,
        status: "error",
      })
    );
    throw new NonRetriableError("Slack node: Content is missing");
  }

  const rawContent = Handlebars.compile(data.content)(context);
  const content = decode(rawContent);

  try {
    const url = await resolveWebhookUrl({
      credentialId: data.credentialId,
      legacyUrl: data.webhookUrl,
      type: CredentialType.SLACK,
      userId,
      step,
      nodeName: "Slack",
      onError: () =>
        publish(
          slackChannel().status({
            nodeId,
            status: "error",
          }),
        ),
    });

    // Incoming webhooks require `text`; Workflow Builder webhooks read the `content` variable.
    const isIncomingWebhook = new URL(url).pathname.startsWith("/services/");

    const result = await step.run("slack-webhook", async () => {
      await postWebhook({
        url,
        json: isIncomingWebhook
          ? { text: content.slice(0, 40000) }
          : { content: content.slice(0, 40000) },
        nodeName: "Slack",
      });

      if (!data.variableName) {
        await publish(
          slackChannel().status({
            nodeId,
            status: "error",
          })
        );
        throw new NonRetriableError("Slack node: Variable name is missing");
      }

      return {
        ...context,
        [data.variableName]: {
          messageContent: content.slice(0, 40000),
        },
      };
    });


    await publish(
      slackChannel().status({
        nodeId,
        status: "success",
      }),
    );

    return { context: result, activeHandle: "source-1" };
  } catch (error) {
      await publish(
        slackChannel().status({
          nodeId,
          status: "error",
        }),
      );
      throw error;
    }
};