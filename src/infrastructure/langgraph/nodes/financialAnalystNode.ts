import type { LlmClient } from "../../../modules/agent/application/out/llm-client.ts";
import { Message } from "../../../modules/agent/domain/entities/message.ts";
import type { GraphState } from "../graph/financeGraph.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";
import {
  getSystemPrompt,
  getUserPromptTemplate,
} from "../prompts/financialAnalyst.ts";

export function createFinancialAnalystNode(llmClient: LlmClient) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("FinancialAnalystNode state:");
    const input = state.messages.at(-1)!;
    const textInput = input.content?.find((item) => item.fileType === "text");
    const textData = textInput?.data ?? "";

    const systemPrompt = getSystemPrompt();
    const userPrompt = getUserPromptTemplate(
      textData,
      state.displayName ?? "",
      state.queryResults ?? [],
    );

    const message = Message.createUserMessage(
      state.chatId ?? "",
      state.username ?? "",
      [{ fileType: "text", data: userPrompt, mimeType: "text/plain" }],
    );

    try {
      const result = await llmClient.generateResponse({
        systemPrompt,
        message,
      });

      if (!result.success) {
        return stopGraphExecution(state);
      }

      return {
        actionSuccess: true,
        messages: [...state.messages, result.message!],
      };
    } catch (error) {
      return stopGraphExecution(state);
    }
  };
}
