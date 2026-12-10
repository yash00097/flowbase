import Handlebars from "handlebars";
import { decode } from "html-entities";
import { NonRetriableError } from "inngest";
import ky from "ky";
import type { NodeExecutor } from "@/features/executions/types";
import { googleChatChannel } from "@/inngest/channels/google-chat";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const SafeString = new Handlebars.SafeString(jsonString);
  return SafeString;
});

type GoogleChatData = {
  variableName?: string;
  webhookUrl?: string;
  content?: string;
};

export const googleChatExecutor: NodeExecutor<GoogleChatData> = async ({
  data,
  nodeId,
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
    const result = await step.run("google-chat-webhook", async () => {
      if (!data.webhookUrl) {
        await publish(
          googleChatChannel().status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError("Google Chat node: Webhook URL is missing");
      }

      await ky.post(data.webhookUrl, {
        json: {
          text: content.slice(0, 4096),
        },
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
