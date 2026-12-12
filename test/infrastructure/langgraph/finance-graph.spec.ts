import { jest } from "@jest/globals";
import { financeGraph } from "../../../src/infrastructure/langgraph/graph/financeGraph.ts";
import { extractExpenseSchema } from "../../../src/infrastructure/langgraph/prompts/extractExpense.ts";
import { IntentSchema } from "../../../src/infrastructure/langgraph/prompts/identifyIntent.ts";
import type { CategoryUseCases } from "../../../src/modules/financial-control/application/in/category-use-cases.ts";
import type { ExpenseUseCases } from "../../../src/modules/financial-control/application/in/expense-use-cases.ts";
import type { RunGeneratedQuery } from "../../../src/modules/agent/application/in/run-generated-query.ts";
import type { ExecutionHistoryUseCases } from "../../../src/modules/financial-control/application/in/execution-history-use-cases.ts";
import type { LlmClient, LLMRequest, LLMResponse } from "../../../src/modules/agent/application/out/llm-client.ts";
import type { MessageSender } from "../../../src/modules/agent/application/out/message-sender.ts";
import type { UserUseCases } from "../../../src/modules/financial-control/application/in/user-use-cases.ts";
import type { UserRecord } from "../../../src/modules/financial-control/application/out/user-repository.ts";
import { Message, type ContentType } from "../../../src/modules/agent/domain/entities/message.ts";

const chatId = "123";
const authorizedUser = "josueazevedo";
const mockCategories = [
    { id: 1, name: "Alimentação", createdAt: new Date(), updatedAt: new Date() },
    { id: 2, name: "Transporte", createdAt: new Date(), updatedAt: new Date() },
];
const registeredUser: UserRecord = {
    id: 1,
    name: "Josue Azevedo",
    username: authorizedUser,
    chatId,
    status: "ATIVO",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};
const memberUser: UserRecord = {
    ...registeredUser,
    id: 2,
    name: "Ana",
    username: "ana",
    chatId: "456",
};
const retryMessage = "Opa! Não conseguimos concluir sua solicitação desta vez. Que tal tentar novamente? 😊";

const modelFailures = [
    { name: "reports failure", respond: async () => ({ success: false }) },
    { name: "returns no structured result", respond: async () => ({ success: true, structuredOutput: null }) },
    { name: "rejects the request", respond: async () => { throw new Error("model failed"); } },
];

describe("financeGraph", () => {
    const generateResponse = jest.fn<(request: LLMRequest<unknown>) => Promise<LLMResponse<unknown>>>();
    const execute = jest.fn<MessageSender["execute"]>();
    const authenticateTelegramUser = jest.fn<UserUseCases["authenticateTelegramUser"]>();
    const activeChatIds = jest.fn<UserUseCases["activeChatIds"]>();
    const userUseCases = { authenticateTelegramUser, activeChatIds } as unknown as UserUseCases;
    const findAllCategories = jest.fn<CategoryUseCases["findAll"]>();
    const categoryUseCases = { findAll: findAllCategories } as unknown as CategoryUseCases;
    const createManyExpenses = jest.fn<ExpenseUseCases["createMany"]>();
    const expenseUseCases = { createMany: createManyExpenses } as unknown as ExpenseUseCases;
    const executeQuery = jest.fn<RunGeneratedQuery["execute"]>();
    const runGeneratedQuery: RunGeneratedQuery = {
        execute: executeQuery,
    };
    const createExecutionHistory = jest.fn<ExecutionHistoryUseCases["create"]>();
    const executionHistoryUseCases = { create: createExecutionHistory } as unknown as ExecutionHistoryUseCases;

    beforeEach(() => {
        generateResponse.mockReset();
        executeQuery.mockReset().mockResolvedValue([]);
        execute.mockReset().mockResolvedValue(undefined);
        createExecutionHistory.mockReset().mockResolvedValue({
            id: 1,
            userId: registeredUser.id,
            state: "{}",
            createdAt: new Date(),
            updatedAt: new Date(),
        });
        authenticateTelegramUser
            .mockReset()
            .mockImplementation(async (username) => username === authorizedUser ? registeredUser : null);
        activeChatIds.mockReset().mockResolvedValue([memberUser.chatId]);
        findAllCategories.mockReset().mockResolvedValue(mockCategories);
        createManyExpenses.mockReset().mockImplementation(async (_userId, expenses) => expenses.length);
    });

    function runGraph(user = authorizedUser, content: ContentType[] = [{ fileType: "text", data: "Almoço 25,50" }]) {
        const graph = financeGraph(
            { generateResponse } as LlmClient,
            { execute },
            userUseCases,
            categoryUseCases,
            expenseUseCases,
            runGeneratedQuery,
            executionHistoryUseCases,
        );
        return graph.invoke({
            chatId,
            messages: [Message.createUserMessage(chatId, user, content)],
            datetime: "Mon Jun 15 2026",
        });
    }

    function expectReply(data: string) {
        const message = Message.createAssistantMessage(chatId, [{ fileType: "text", mimeType: "text/plain", data }]);
        expect(execute.mock.calls).toEqual([[message]]);
        return message;
    }

    it("classifies a new expense, extracts the items and delivers the answer to the chat", async () => {
        const text = "Almoço R$ 25,50 no cartão de crédito e ônibus R$ 12 em dinheiro";
        const expenses = [
            { categoryId: 1, categoryName: "Alimentação", amount: 25.5, date: "2026-06-15", description: "Almoço", paymentMethod: "CARTAO_CREDITO" },
            { categoryId: 2, categoryName: "Transporte", amount: 12, date: "2026-06-15", description: "Ônibus", paymentMethod: "DINHEIRO" },
        ];
        const expenseMessage = "Identifiquei duas despesas, no total de R$ 37,50.";
        let classificationPrompt: string | undefined;
        generateResponse
            .mockImplementationOnce(async ({ message }) => {
                classificationPrompt = message.content?.[0].data;
                return { success: true, structuredOutput: { intent: "new_expense" } };
            })
            .mockResolvedValueOnce({ success: true, structuredOutput: { success: true, expenses, message: expenseMessage, membersMessage: "" } });

        const result = await runGraph(authorizedUser, [{ fileType: "text", data: text }]);

        expect(generateResponse.mock.calls.map(([request]) => request.structuredOutput)).toEqual([
            IntentSchema, extractExpenseSchema,
        ]);
        expect(JSON.parse(classificationPrompt!)).toMatchObject({ question: text });
        const [extractionRequest] = generateResponse.mock.calls[1];
        expect(JSON.parse(extractionRequest.systemPrompt)).toMatchObject({
            categories: mockCategories.map(({ id, name }) => ({ id, name })),
        });
        expect(JSON.parse(extractionRequest.message.content![0].data!)).toMatchObject({
            context: { username: authorizedUser, currentDate: "Mon Jun 15 2026", timezone: "America/Fortaleza" },
            userMessage: expect.stringContaining(text),
        });
        expect(result).toMatchObject({
            isAuthenticated: true,
            username: authorizedUser,
            intent: "new_expense",
            expenseExtracted: true,
            actionSuccess: true,
            expenses,
            expenseMessage,
        });
        expect(createManyExpenses).toHaveBeenCalledWith(registeredUser.id, expenses);
        expect(findAllCategories).toHaveBeenCalledTimes(1);
        expect(authenticateTelegramUser).toHaveBeenCalledWith(authorizedUser, chatId);
        expect(result.messages.at(-1)).toEqual(expectReply(expenseMessage));
    });

    it("sends a separate notification when the model provides a members message", async () => {
        const expenses = [
            { categoryId: 1, categoryName: "Alimentação", amount: 25.5, date: "2026-06-15", description: "Almoço", paymentMethod: "CARTAO_CREDITO" },
        ];
        const expenseMessage = "Despesa registrada.";
        const membersMessage = "Ana registrou um almoço de R$ 25,50.";
        generateResponse
            .mockResolvedValueOnce({ success: true, structuredOutput: { intent: "new_expense" } })
            .mockResolvedValueOnce({ success: true, structuredOutput: { success: true, expenses, message: expenseMessage, membersMessage } });

        const result = await runGraph();

        expect(result.membersMessage).toBe(membersMessage);
        expect(execute.mock.calls).toEqual([
            [Message.createAssistantMessage(chatId, [{ fileType: "text", mimeType: "text/plain", data: expenseMessage }])],
            [Message.createSystemMessage(memberUser.chatId, [{ fileType: "text", mimeType: "text/plain", data: membersMessage }])],
        ]);
    });

    it("forwards an image without a caption and delivers the model's feedback when it finds no expense", async () => {
        const image: ContentType = { fileType: "image", mimeType: "image/jpeg", data: "AQID" };
        const message = "Não encontrei uma despesa na imagem.";
        generateResponse
            .mockResolvedValueOnce({ success: true, structuredOutput: { intent: "new_expense" } })
            .mockResolvedValueOnce({ success: true, structuredOutput: { success: false, expenses: [], message, membersMessage: "" } });

        const result = await runGraph(authorizedUser, [image]);

        expect(generateResponse.mock.calls.map(([request]) => request.message.content?.slice(1))).toEqual([[image], [image]]);
        expect(result).toMatchObject({ expenseExtracted: false, expenses: [], expenseMessage: message });
        expect(result.messages.at(-1)).toEqual(expectReply(message));
    });

    it.each(["visitante", ""])("sends the access denial for username %j without contacting the model", async (user) => {
        const result = await runGraph(user);

        expect(generateResponse).not.toHaveBeenCalled();
        expect(result.isAuthenticated).toBe(false);
        expect(result.error).toBe("Você não tem permissão para acessar este recurso.");
        expect(result.messages).toEqual([expect.objectContaining({ role: "user", user }), expectReply(result.error!)]);
    });

    it("denies a user rejected by the application authentication use case", async () => {
        authenticateTelegramUser.mockResolvedValueOnce(null);

        const result = await runGraph();

        expect(generateResponse).not.toHaveBeenCalled();
        expect(result.isAuthenticated).toBe(false);
        expect(result.error).toBe("Você não tem permissão para acessar este recurso.");
    });

    it("routes financial queries through planning without saving expenses", async () => {
        generateResponse
            .mockResolvedValueOnce({ success: true, structuredOutput: { intent: "data_query" } })
            .mockResolvedValueOnce({ success: true, structuredOutput: { questions: [] } });

        const result = await runGraph();

        expect(result.intent).toBe("data_query");
        expect(generateResponse).toHaveBeenCalledTimes(2);
        expect(createManyExpenses).not.toHaveBeenCalled();
        expect(executeQuery).not.toHaveBeenCalled();
    });

    it("plans and runs dependent queries before sending the financial analysis", async () => {
        const questions = [
            {
                id: 1, description: "Total de despesas", purpose: "requested", entities: ["expenses"],
                returnValues: ["total"], filters: [], aggregations: [], groupBy: [], orderBy: [], limit: null, dependsOn: [],
            },
            {
                id: 2, description: "Despesas por categoria", purpose: "context", entities: ["expenses", "categories"],
                returnValues: ["category", "total"], filters: [], aggregations: [], groupBy: ["category"], orderBy: [], limit: null, dependsOn: ["1"],
            },
        ];
        const results = [
            { total: 125.5 },
            { category: "Alimentação", total: 100 },
        ];
        const answer = Message.createAssistantMessage(chatId, [
            { fileType: "text", mimeType: "text/plain", data: "O total foi R$ 125,50." },
        ]);
        generateResponse
            .mockResolvedValueOnce({ success: true, structuredOutput: { intent: "data_query" } })
            .mockResolvedValueOnce({ success: true, structuredOutput: { questions } })
            .mockResolvedValueOnce({ success: true, structuredOutput: { querie: {
                success: true, questionId: 1, description: questions[0].description,
                sql: "SELECT SUM(amount) AS total FROM expenses WHERE date >= ?", parameters: ["2026-06-01"],
            } } })
            .mockResolvedValueOnce({ success: true, structuredOutput: { querie: {
                success: true, questionId: 2, description: questions[1].description,
                sql: "SELECT category, SUM(amount) AS total FROM expenses GROUP BY category", parameters: [],
            } } })
            .mockResolvedValueOnce({ success: true, message: answer });
        executeQuery
            .mockResolvedValueOnce([results[0]])
            .mockResolvedValueOnce([results[1]]);

        const result = await runGraph();

        expect(executeQuery.mock.calls).toEqual([
            ["SELECT SUM(amount) AS total FROM expenses WHERE date >= ?", ["2026-06-01"]],
            ["SELECT category, SUM(amount) AS total FROM expenses GROUP BY category", []],
        ]);
        expect(JSON.parse(generateResponse.mock.calls[3][0].message.content![0].data!)).toMatchObject({
            context: { queryResults: [{ questionId: 1, results: [results[0]] }] },
        });
        expect(result.queryResults).toEqual([
            { questionId: 1, description: questions[0].description, results: [results[0]] },
            { questionId: 2, description: questions[1].description, results: [results[1]] },
        ]);
        expect(generateResponse).toHaveBeenCalledTimes(5);
        expect(result.messages.at(-1)).toEqual(answer);
        expect(execute.mock.calls).toEqual([[answer]]);
    });

    it("stops after three failed attempts to execute a planned query", async () => {
        const question = {
            id: 1, description: "Total de despesas", purpose: "requested", entities: ["expenses"],
            returnValues: ["total"], filters: [], aggregations: [], groupBy: [], orderBy: [], limit: null, dependsOn: [],
        };
        generateResponse
            .mockResolvedValueOnce({ success: true, structuredOutput: { intent: "data_query" } })
            .mockResolvedValueOnce({ success: true, structuredOutput: { questions: [question] } })
            .mockResolvedValue({ success: true, structuredOutput: { querie: {
                success: true, questionId: 1, description: question.description,
                sql: "SELECT SUM(amount) FROM expenses", parameters: [],
            } } });
        executeQuery.mockRejectedValue(new Error("database unavailable"));

        const result = await runGraph();

        expect(executeQuery).toHaveBeenCalledTimes(3);
        expect(generateResponse).toHaveBeenCalledTimes(5);
        expect(result.error).toBe(retryMessage);
        expect(result.messages.at(-1)).toEqual(expectReply(retryMessage));
    });

    it("asks the user to review the input when the intent is unknown", async () => {
        generateResponse.mockResolvedValueOnce({ success: true, structuredOutput: { intent: "unknown" } });
        const message = "Ops! Não foi possível identificar sua intenção com as informações enviadas. Por favor, revise e tente novamente.";

        const result = await runGraph();

        expect(result).toMatchObject({ intent: "unknown", error: message });
        expect(generateResponse).toHaveBeenCalledTimes(1);
        expect(result.messages.at(-1)).toEqual(expectReply(message));
    });

    it.each(modelFailures)("sends a retry message when classification $name", async ({ respond }) => {
        generateResponse.mockImplementationOnce(respond);

        const result = await runGraph();

        expect(generateResponse).toHaveBeenCalledTimes(1);
        expect(result.error).toBe(retryMessage);
        expect(result.messages.at(-1)).toEqual(expectReply(retryMessage));
    });

    it.each(modelFailures)("sends a retry message when extraction $name", async ({ respond }) => {
        generateResponse
            .mockResolvedValueOnce({ success: true, structuredOutput: { intent: "new_expense" } })
            .mockImplementationOnce(respond);

        const result = await runGraph();

        expect(generateResponse).toHaveBeenCalledTimes(2);
        expect(result.expenseExtracted).toBeUndefined();
        expect(result.error).toBe(retryMessage);
        expect(result.messages.at(-1)).toEqual(expectReply(retryMessage));
    });

    it("sends a retry message when categories cannot be loaded", async () => {
        findAllCategories.mockRejectedValueOnce(new Error("database unavailable"));
        generateResponse.mockResolvedValueOnce({ success: true, structuredOutput: { intent: "new_expense" } });

        const result = await runGraph();

        expect(generateResponse).toHaveBeenCalledTimes(1);
        expect(createManyExpenses).not.toHaveBeenCalled();
        expect(result.error).toBe(retryMessage);
        expect(result.messages.at(-1)).toEqual(expectReply(retryMessage));
    });

    it("sends a retry message when expenses cannot be persisted", async () => {
        const expenses = [
            { categoryId: 1, categoryName: "Alimentação", amount: 25.5, date: "2026-06-15", description: "Almoço", paymentMethod: "DINHEIRO" },
        ];
        generateResponse
            .mockResolvedValueOnce({ success: true, structuredOutput: { intent: "new_expense" } })
            .mockResolvedValueOnce({ success: true, structuredOutput: { success: true, expenses, message: "Despesa registrada.", membersMessage: "" } });
        createManyExpenses.mockRejectedValueOnce(new Error("database unavailable"));

        const result = await runGraph();

        expect(createManyExpenses).toHaveBeenCalledWith(registeredUser.id, expenses);
        expect(result.error).toBe(retryMessage);
        expect(result.messages.at(-1)).toEqual(expectReply(retryMessage));
    });

    it("records the failure when the answer cannot be delivered", async () => {
        execute.mockRejectedValueOnce(new Error("Telegram failed"));

        const result = await runGraph("visitante");

        expect(execute).toHaveBeenCalledTimes(1);
        expect(result.actionSuccess).toBe(false);
        expect(result.error).toBe(retryMessage);
        expect(result.messages.at(-1)).toMatchObject({
            chatId,
            role: "assistant",
            content: [{ fileType: "text", mimeType: "text/plain", data: retryMessage }],
        });
    });
});
