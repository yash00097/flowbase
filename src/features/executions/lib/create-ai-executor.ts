import type { Realtime } from "@inngest/realtime";
import { generateText } from "ai";
import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import { createAiModel } from "@/features/executions/lib/ai-models";
import {
  AI_PROVIDERS,
  type AiNodeData,
  type AiProviderId,
  modelIdSchema,
  resolveModel,
} from "@/features/executions/lib/ai-providers";
import { extractText } from "@/features/executions/lib/ai-text";
import type { NodeExecutor } from "@/features/executions/types";
import prisma from "@/lib/db";
import { decrypt } from "@/lib/encryption";

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  return new Handlebars.SafeString(jsonString);
});

type AiStatus = "loading" | "success" | "error";

type AiChannel = () => {
  status: (d: {
    nodeId: string;
    status: AiStatus;
  }) => Parameters<Realtime.PublishFn>[0];
};

export const createAiExecutor = (
  provider: AiProviderId,
  channel: AiChannel,
): NodeExecutor<AiNodeData> => {
  const { label } = AI_PROVIDERS[provider];

  return async ({ data, nodeId, userId, context, step, publish }) => {
    const publishStatus = (status: AiStatus) =>
      publish(channel().status({ nodeId, status }));

    const fail = async (message: string): Promise<never> => {
      await publishStatus("error");
      throw new NonRetriableError(`${label} node: ${message}`);
    };

    await publishStatus("loading");

    if (!data.variableName) return fail("Variable name is missing");
    if (!data.credentialId) return fail("Credential is missing");
    if (!data.userPrompt) return fail("User prompt is missing");

    const parsedModel = modelIdSchema.safeParse(
      resolveModel(provider, data.model),
    );
    if (!parsedModel.success) return fail("Invalid model ID");

    const { variableName, credentialId } = data;

    const systemPrompt = data.systemPrompt
      ? Handlebars.compile(data.systemPrompt)(context)
      : "You are a helpful assistant.";
    const userPrompt = Handlebars.compile(data.userPrompt)(context);

    const credential = await step.run("get-credential", () =>
      prisma.credential.findUnique({
        where: {
          id: credentialId,
          userId,
          type: AI_PROVIDERS[provider].credentialType,
        },
      }),
    );
    if (!credential) return fail("Credential is missing");

    try {
      const model = createAiModel(
        provider,
        decrypt(credential.value),
        parsedModel.data,
      );

      const { steps } = await step.ai.wrap(
        `${provider}-generate-text`,
        generateText,
        {
          model,
          system: systemPrompt,
          prompt: userPrompt,
          experimental_telemetry: {
            isEnabled: true,
            recordInputs: true,
            recordOutputs: true,
          },
        },
      );

      const text = extractText(steps);

      await publishStatus("success");

      return {
        context: {
          ...context,
          [variableName]: { text },
        },
        activeHandle: "source-1",
      };
    } catch (error) {
      await publishStatus("error");
      throw error;
    }
  };
};
