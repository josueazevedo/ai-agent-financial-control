import type { LlmClient } from "../../../modules/agent/application/out/llm-client.ts";
import { Message } from "../../../modules/agent/domain/entities/message.ts";
import type { GraphState } from "../graph/financeGraph.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";
import {
  getSystemPrompt,
  getUserPromptTemplate,
  PlannedQuestionSchema,
} from "../prompts/queryPlanner.ts";

export function createQueryPlannerNode(llmClient: LlmClient) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Query Planner Node");
    const input = state.messages.at(-1)!;

    const textInput = input.content?.find((item) => item.fileType === "text");
    const textData = textInput?.data ?? "";

    try {
      const systemPrompt = getSystemPrompt();
      const userPrompt = getUserPromptTemplate(
        textData ?? "",
        state.username,
        state.datetime!,
      );

      const promptMessage = Message.createUserMessage(
        state.chatId,
        state.username!,
        [
          {
            fileType: "text",
            data: userPrompt,
            mimeType: "text/plain",
          },
        ],
      );

      const result = await llmClient.generateResponse({
        systemPrompt,
        message: promptMessage,
        structuredOutput: PlannedQuestionSchema,
      });

      if (!result.success || !result.structuredOutput) {
        return stopGraphExecution(
          state,
          "Não foi possível identificar seu pedido. Você pode revisar os dados e tentar novamente.",
        );
      }

      const queryPlanners = result.structuredOutput;
      return {
        queryPlanners,
        currentPlanner: 0,
      };
    } catch (error) {
      console.error("❌ Error in identifyIntent node:", error);
      return stopGraphExecution(state);
    }
  };
}
