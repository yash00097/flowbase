import Handlebars from "handlebars";
import { decode } from "html-entities";
import { NonRetriableError } from "inngest";
import ky from "ky";
import type { NodeExecutor } from "@/features/executions/types";
import { mattermostChannel } from "@/inngest/channels/mattermost";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const SafeString = new Handlebars.SafeString(jsonString);
  return SafeString;
});

type MattermostData = {
  variableName?: string;
  webhookUrl?: string;
  content?: string;
};

export const mattermostExecutor: NodeExecutor<MattermostData> = async ({
  data,
  nodeId,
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
    const result = await step.run("mattermost-webhook", async () => {
      if (!data.webhookUrl) {
        await publish(
          mattermostChannel().status({
            nodeId,
            status: "error",
          }),
        );
        throw new NonRetriableError("Mattermost node: Webhook URL is missing");
      }

      await ky.post(data.webhookUrl, {
        json: {
          text: content.slice(0, 16383),
        },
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
