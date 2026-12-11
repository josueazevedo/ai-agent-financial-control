import type { LlmClient } from "../../../modules/agent/application/out/llm-client.ts";
import type { CategoryRepository } from "../../../modules/agent/application/out/category-repository.ts";
import {
  Message,
  type ContentType,
} from "../../../modules/agent/domain/entities/message.ts";
import type { GraphState } from "../graph/financeGraph.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";
import {
  extractExpenseSchema,
  getSystemPrompt,
  getUserPromptTemplate,
} from "../prompts/extractExpense.ts";
import type { ExpenseRepository } from "../../../modules/agent/application/out/expense-repository.ts";

export function createExtractExpenseNode(
  llmClient: LlmClient,
  categoryRepository: CategoryRepository,
  expenseRepository: ExpenseRepository,
) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Running extractExpense node");
    const input = state.messages.at(-1)!;

    const textInput = input.content?.find((item) => item.fileType === "text");
    const textData = textInput?.data ?? "";

    try {
      const categories = await categoryRepository.findAll();
      const systemPrompt = getSystemPrompt(categories);
      const userPrompt = getUserPromptTemplate(
        textData ?? "",
        state.username!,
        state.datetime!,
      );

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
        structuredOutput: extractExpenseSchema,
      });

      if (!result.success || !result.structuredOutput) {
        return stopGraphExecution(state);
      }

      const expenseData = result.structuredOutput;
      await expenseRepository.createMany(
        Number(state.userId!),
        expenseData.expenses,
      );

      const messageContent: ContentType = {
        fileType: "text",
        data: expenseData.message,
        mimeType: "text/plain",
      };
      const assistanteMessage = Message.createAssistantMessage(state.chatId, [
        messageContent,
      ]);

      return {
        messages: [...state.messages, assistanteMessage],
        expenseExtracted: expenseData.success,
        expenses: expenseData.expenses,
        expenseMessage: expenseData.message,
        membersMessage: expenseData.membersMessage,
        actionSuccess: true,
      };
    } catch (error) {
      console.error("❌ Error in extractExpense node:", error);
      return stopGraphExecution(state);
    }
  };
}
