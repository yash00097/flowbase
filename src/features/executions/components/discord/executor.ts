import type { NodeExecutor } from "@/features/executions/types";
import { decode } from "html-entities";
import { NonRetriableError } from "inngest";
import Handlebars from "handlebars";
import { discordChannel } from "@/inngest/channels/discord";
import { CredentialType } from "@/generated/prisma";
import { postWebhook } from "@/features/executions/lib/post-webhook";
import { resolveWebhookUrl } from "@/features/executions/lib/resolve-webhook-url";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const SafeString = new Handlebars.SafeString(jsonString);
  return SafeString;
});

type DiscordData = {
  variableName?: string;
  credentialId?: string;
  webhookUrl?: string;
  content?: string;
  username?: string;
}

export const discordExecutor: NodeExecutor<DiscordData> = async ({
  data,
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  await publish(
    discordChannel().status({
      nodeId,
      status: "loading",
    }),
  );

  if (!data.content) {
    await publish(
      discordChannel().status({
        nodeId,
        status: "error",
      })
    );
    throw new NonRetriableError("Discord node: Content is missing");
  }

  const rawContent = Handlebars.compile(data.content)(context);
  const content = decode(rawContent);
  const username = data.username
    ? decode(Handlebars.compile(data.username)(context))
    : undefined;

  try {
    const url = await resolveWebhookUrl({
      credentialId: data.credentialId,
      legacyUrl: data.webhookUrl,
      type: CredentialType.DISCORD,
      userId,
      step,
      nodeName: "Discord",
      onError: () =>
        publish(
          discordChannel().status({
            nodeId,
            status: "error",
          }),
        ),
    });

    const result = await step.run("discord-webhook", async () => {
      await postWebhook({
        url,
        json: {
          content: content.slice(0, 2000), // Discord's max message length
          username,
        },
        nodeName: "Discord",
      });

      if (!data.variableName) {
        await publish(
          discordChannel().status({
            nodeId,
            status: "error",
          })
        );
        throw new NonRetriableError("Discord node: Variable name is missing");
      }

      return {
        ...context,
        [data.variableName]: {
          messageContent: content.slice(0, 2000),
        },
      };
    });


    await publish(
      discordChannel().status({
        nodeId,
        status: "success",
      }),
    );

    return { context: result, activeHandle: "source-1" };
  } catch (error) {
      await publish(
        discordChannel().status({
          nodeId,
          status: "error",
        }),
      );
      throw error;
    }
};