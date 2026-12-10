import type { LlmClient } from "../../../modules/agent/application/out/llm-client.ts";
import type { GraphState } from "../graph/financeGraph.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";
import {
  getSystemPrompt,
  getUserPromptTemplate,
  IntentSchema,
} from "../prompts/identifyIntent.ts";

export function createIdentifyIntentNode(llmClient: LlmClient) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    const input = state.messages.at(-1)!;

    const textInput =
      input.content?.findIndex((item) => item.fileType === "text") ?? -1;
    const textData = textInput !== -1 ? input.content?.[textInput]?.data : "";

    try {
      const systemPrompt = getSystemPrompt();
      const userPrompt = getUserPromptTemplate(textData ?? "");

      if (textInput !== -1 && input.content) {
        input.content[textInput].data = userPrompt;
      }

      const result = await llmClient.generateResponse({
        systemPrompt,
        message: input!,
        structuredOutput: IntentSchema,
      });

      if (!result.success || !result.structuredOutput) {
        return stopGraphExecution(state);
      }

      const intentData = result.structuredOutput;

      const stop = stopGraphExecution(
        state,
        "Não foi possível identificar a despesa com as informações enviadas. Você pode revisar os dados e tentar novamente.",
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
