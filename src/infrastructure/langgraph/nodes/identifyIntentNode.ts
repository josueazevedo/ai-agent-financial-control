import type { LlmClient } from "../../../modules/agent/application/out/llm-client.ts";
import type { GraphState } from "../graph/financeGraph.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";
import {
  getSystemPrompt,
  getUserPromptTemplate,
  IntentSchema,
} from "../prompts/identifyIntent.ts";
import { Message } from "../../../modules/agent/domain/entities/message.ts";

export function createIdentifyIntentNode(llmClient: LlmClient) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Running identifyIntent node");
    const input = state.messages.at(-1)!;

    const textInput = input.content?.find((item) => item.fileType === "text");
    const textData = textInput?.data ?? "";

    try {
      const systemPrompt = getSystemPrompt();
      const userPrompt = getUserPromptTemplate(textData ?? "");

      const promptMessage: Message = Message.createUserMessage(
        state.chatId,
        state.username!,
        [
          {
            fileType: "text",
            data: userPrompt,
            mimeType: "text/plain",
          },
          ...(input.content?.filter((item) => item.fileType !== "text") ?? []),
        ],
      );

      const result = await llmClient.generateResponse({
        systemPrompt,
        message: promptMessage,
        structuredOutput: IntentSchema,
      });

      if (!result.success || !result.structuredOutput) {
        return stopGraphExecution(state);
      }

      const intentData = result.structuredOutput;

      const stop = stopGraphExecution(
        state,
        "Ops! Não foi possível identificar sua intenção com as informações enviadas. Por favor, revise e tente novamente.",
      );

      return {
        ...(intentData.intent === "unknown" ? stop : {}),
        intent: intentData.intent,
      };
    } catch (error) {
      console.error("❌ Error in identifyIntent node:", error);
      return stopGraphExecution(state);
    }
  };
}
