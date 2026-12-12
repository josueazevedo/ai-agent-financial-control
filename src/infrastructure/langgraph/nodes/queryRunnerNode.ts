import type { GraphState } from "../graph/financeGraph.ts";
import type { LlmClient } from "../../../modules/agent/application/out/llm-client.ts";
import type { RunGeneratedQuery } from "../../../modules/agent/application/in/run-generated-query.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";
import {
  GeneratedQuerySchema,
  getSystemPrompt,
  getUserPromptTemplate,
} from "../prompts/queryRunner.ts";
import { Message } from "../../../modules/agent/domain/entities/message.ts";

export function createQueryRunnerNode(
  llmClient: LlmClient,
  runGeneratedQuery: RunGeneratedQuery,
) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Running query runner node");

    const questions = state.queryPlanners?.questions ?? [];
    const currentPlannerIndex = state.currentPlanner ?? 0;
    const currentQuestion = questions[currentPlannerIndex];

    if (!currentQuestion) {
      return stopGraphExecution(
        state,
        "Tive um problema durante a execução, tente novamente.",
      );
    }

    const systemPrompt = getSystemPrompt();
    const userPrompt = getUserPromptTemplate(
      currentQuestion,
      state.queryResults ?? [],
    );

    const message = Message.createUserMessage(state.chatId, state.username, [
      {
        fileType: "text",
        data: userPrompt,
        mimeType: "text/plain",
      },
    ]);
    const maxRetries = 3;
    let retries = 0;
    while (retries < maxRetries) {
      try {
        const result = await llmClient.generateResponse({
          systemPrompt,
          message,
          structuredOutput: GeneratedQuerySchema,
        });

        if (!result.success || !result.structuredOutput) {
          return stopGraphExecution(
            state,
            "Tive um problema durante a execução, tente novamente.",
          );
        }

        const generatedQuery = result.structuredOutput.querie;
        if (
          !generatedQuery.success ||
          generatedQuery.questionId !== currentQuestion.id
        ) {
          return stopGraphExecution(
            state,
            "Não foi possível gerar uma consulta válida para esta solicitação.",
          );
        }

        const results = await runGeneratedQuery.execute(
          generatedQuery.sql,
          generatedQuery.parameters,
        );

        return {
          currentPlanner: currentPlannerIndex + 1,
          queryResults: [
            ...(state.queryResults ?? []),
            {
              questionId: generatedQuery.questionId,
              description: generatedQuery.description,
              results,
            },
          ],
        };
      } catch (error) {
        retries++;
        if (retries >= maxRetries) {
          return stopGraphExecution(state);
        }
      }
    }

    return {
      actionSuccess: true,
    };
  };
}
