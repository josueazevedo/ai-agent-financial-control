import type { LlmClient } from "../../../modules/agent/application/out/llm-client.ts";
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
  mockCategories,
} from "../prompts/extractExpense.ts";

export function createExtractExpenseNode(llmClient: LlmClient) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Extracting expenses...");
    const input = state.messages.at(-1)!;

    const textInput =
      input.content?.findIndex((item) => item.fileType === "text") ?? -1;
    const textData = textInput !== -1 ? input.content?.[textInput]?.data : "";

    try {
      const systemPrompt = getSystemPrompt(mockCategories);
      const userPrompt = getUserPromptTemplate(
        textData ?? "",
        state.username!,
        state.datetime!,
      );

      if (textInput !== -1 && input.content) {
        input.content[textInput].data = userPrompt;
      }

      const result = await llmClient.generateResponse({
        systemPrompt,
        message: input!,
        structuredOutput: extractExpenseSchema,
      });

      if (!result.success || !result.structuredOutput) {
        console.log(`⚠️  Expense extraction failed`);
        return stopGraphExecution(state);
      }

      const expenseData = result.structuredOutput;

      console.log(`✅ Expense extracted: `, expenseData.expenses.length);
      console.log(`Expense message: `, expenseData.message);
      console.log(`Expenses: `, expenseData.expenses);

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
        actionSuccess: true,
      };
    } catch (error) {
      console.error("❌ Error in extractExpense node:", error);
      return stopGraphExecution(state);
    }
  };
}
