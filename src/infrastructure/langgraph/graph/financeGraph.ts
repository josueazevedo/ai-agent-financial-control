import { END, START, StateGraph } from "@langchain/langgraph";
import type { CategoryUseCases } from "../../../modules/financial-control/application/in/category-use-cases.ts";
import type { ExpenseUseCases } from "../../../modules/financial-control/application/in/expense-use-cases.ts";
import { createSendMessageNode } from "../nodes/sendMessageNode.ts";
import type { Message } from "../../../modules/agent/domain/entities/message.ts";
import type { MessageSender } from "../../../modules/agent/application/out/message-sender.ts";
import type { UserUseCases } from "../../../modules/financial-control/application/in/user-use-cases.ts";
import { createIdentifyIntentNode } from "../nodes/identifyIntentNode.ts";
import type { LlmClient } from "../../../modules/agent/application/out/llm-client.ts";
import type { RunGeneratedQuery } from "../../../modules/agent/application/in/run-generated-query.ts";
import { createSecurityNode } from "../nodes/securityNode.ts";
import { z } from "zod/v4";
import { PlannedQuestionSchema } from "../prompts/queryPlanner.ts";
import { QueryResultSchema } from "../prompts/queryRunner.ts";
import { createExtractExpenseNode } from "../nodes/extractExpenseNode.ts";
import { createSendMembersNode } from "../nodes/sendMembersNode.ts";
import { createQueryPlannerNode } from "../nodes/queryPlannerNode.ts";
import { createQueryRunnerNode } from "../nodes/queryRunnerNode.ts";
import { createFinancialAnalystNode } from "../nodes/financialAnalystNode.ts";
import type { ExecutionHistoryUseCases } from "../../../modules/financial-control/application/in/execution-history-use-cases.ts";
import { createRegisterHistoryNode } from "../nodes/registerHistoryNode.ts";

const FinanceStateAnnotation = z.object({
  chatId: z.string(),
  userId: z.string(),
  username: z.string(),
  displayName: z.string(),
  isAuthenticated: z.boolean(),
  messages: z.custom<Message[]>(),
  intent: z.enum(["new_expense", "data_query", "unknown"]).optional(),
  expenseExtracted: z.boolean().optional(),
  expenseMessage: z.string().optional(),
  membersMessage: z.string().optional(),
  expenses: z.array(
    z.object({
      categoryId: z
        .number()
        .int()
        .positive()
        .describe("ID da categoria da despesa"),
      categoryName: z.string().describe("Nome da categoria da despesa"),
      amount: z.number().positive().describe("Valor da despesa"),
      date: z.string().date().describe("Data da despesa"),
      description: z.string().min(1).describe("Descrição da despesa"),
      paymentMethod: z
        .string()
        .min(1)
        .describe("Método de pagamento da despesa"),
    }),
  ),
  queryPlanners: PlannedQuestionSchema.optional(),
  currentPlanner: z.number().optional(),
  queryResults: z.array(QueryResultSchema).optional(),
  datetime: z.string().optional(),
  actionSuccess: z.boolean().optional(),
  error: z.string().optional(),
});

export type GraphState = z.infer<typeof FinanceStateAnnotation>;

export function financeGraph(
  llmClient: LlmClient,
  messageSender: MessageSender,
  userUseCases: UserUseCases,
  categoryUseCases: CategoryUseCases,
  expenseUseCases: ExpenseUseCases,
  runGeneratedQuery: RunGeneratedQuery,
  executionHistoryUseCases: ExecutionHistoryUseCases,
) {
  const workflow = new StateGraph({
    stateSchema: FinanceStateAnnotation,
  })
    .addNode("security", createSecurityNode(userUseCases))
    .addNode("identifyIntent", createIdentifyIntentNode(llmClient))
    .addNode(
      "extractExpense",
      createExtractExpenseNode(
        llmClient,
        categoryUseCases,
        expenseUseCases,
      ),
    )
    .addNode("queryPlanner", createQueryPlannerNode(llmClient))
    .addNode("queryRunner", createQueryRunnerNode(llmClient, runGeneratedQuery))
    .addNode("messageSender", createSendMessageNode(messageSender))
    .addNode("financialAnalyst", createFinancialAnalystNode(llmClient))
    .addNode(
      "sendMembers",
      createSendMembersNode(messageSender, userUseCases),
    )
    .addNode("registerHistory", createRegisterHistoryNode(executionHistoryUseCases))
    .addEdge(START, "security")
    .addConditionalEdges("security", securityValidation, {
      identifyIntent: "identifyIntent",
      messageSender: "messageSender",
    })
    .addConditionalEdges("identifyIntent", intentValidation, {
      new_expense: "extractExpense",
      data_query: "queryPlanner",
      unknown: "messageSender",
    })
    .addEdge("extractExpense", "messageSender")
    .addConditionalEdges("queryPlanner", queryPlannerValidation, {
      queryRunner: "queryRunner",
      messageSender: "messageSender",
    })
    .addConditionalEdges("queryRunner", queryRunnerValidation, {
      queryRunner: "queryRunner",
      financialAnalyst: "financialAnalyst",
      messageSender: "messageSender",
      done: "registerHistory",
    })
    .addEdge("financialAnalyst", "messageSender")
    .addConditionalEdges("messageSender", membersMessageValidation, {
      sendMembers: "sendMembers",
      done: "registerHistory",
    })
    .addEdge("sendMembers", "registerHistory")
    .addEdge("registerHistory", END);

  return workflow.compile();
}

function membersMessageValidation(state: GraphState): string {
  return state.error || !state.membersMessage ? "done" : "sendMembers";
}

function securityValidation(state: GraphState): string {
  if (state.isAuthenticated) {
    return "identifyIntent";
  }

  return "messageSender";
}

function intentValidation(state: GraphState): string {
  if (state.error || !state.intent || state.intent === "unknown") {
    return "unknown";
  }

  return state.intent;
}

function queryPlannerValidation(state: GraphState): string {
  return state.error ? "messageSender" : "queryRunner";
}

function queryRunnerValidation(state: GraphState): string {
  if (state.error) return "messageSender";

  if (!state.queryPlanners?.questions?.length) return "done";

  return (state.currentPlanner ?? 0) <
    (state.queryPlanners?.questions.length ?? 0)
    ? "queryRunner"
    : "financialAnalyst";
}
