import { END, START, StateGraph } from "@langchain/langgraph";
import type { CategoryRepository } from "../../../modules/agent/application/out/category-repository.ts";
import type { ExpenseRepository } from "../../../modules/agent/application/out/expense-repository.ts";
import { createSendMessageNode } from "../nodes/sendMessageNode.ts";
import type { Message } from "../../../modules/agent/domain/entities/message.ts";
import type { MessageSender } from "../../../modules/agent/application/out/message-sender.ts";
import type { UserRepository } from "../../../modules/agent/application/out/user-repository.ts";
import { createIdentifyIntentNode } from "../nodes/identifyIntentNode.ts";
import type { LlmClient } from "../../../modules/agent/application/out/llm-client.ts";
import { createSecurityNode } from "../nodes/securityNode.ts";
import { z } from "zod/v4";
import { createExtractExpenseNode } from "../nodes/extractExpenseNode.ts";
import { createSendMembersNode } from "../nodes/sendMembersNode.ts";

const FinanceStateAnnotation = z.object({
  chatId: z.string(),
  userId: z.string(),
  username: z.string(),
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
  datetime: z.string().optional(),
  actionSuccess: z.boolean().optional(),
  error: z.string().optional(),
});

export type GraphState = z.infer<typeof FinanceStateAnnotation>;

export function financeGraph(
  llmClient: LlmClient,
  messageSender: MessageSender,
  userRepository: UserRepository,
  categoryRepository: CategoryRepository,
  expenseRepository: ExpenseRepository,
) {
  const workflow = new StateGraph({
    stateSchema: FinanceStateAnnotation,
  })
    .addNode("security", createSecurityNode(userRepository))
    .addNode("identifyIntent", createIdentifyIntentNode(llmClient))
    .addNode(
      "extractExpense",
      createExtractExpenseNode(
        llmClient,
        categoryRepository,
        expenseRepository,
      ),
    )
    .addNode("messageSender", createSendMessageNode(messageSender))
    .addNode(
      "sendMembers",
      createSendMembersNode(messageSender, userRepository),
    )
    .addEdge(START, "security")
    .addConditionalEdges("security", securityValidation, {
      identifyIntent: "identifyIntent",
      messageSender: "messageSender",
    })
    .addConditionalEdges("identifyIntent", intentValidation, {
      new_expense: "extractExpense",
      data_query: END,
      unknown: "messageSender",
    })
    .addEdge("extractExpense", "messageSender")
    .addConditionalEdges(
      "messageSender",
      (state) => (state.error ? "done" : "sendMembers"),
      {
        sendMembers: "sendMembers",
        done: END,
      },
    )
    .addEdge("sendMembers", END);

  return workflow.compile();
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
