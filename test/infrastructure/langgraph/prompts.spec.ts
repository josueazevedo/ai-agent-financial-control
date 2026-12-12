import {
    extractExpenseSchema,
    getSystemPrompt as getExpenseSystemPrompt,
    getUserPromptTemplate as getExpenseUserPrompt,
} from "../../../src/infrastructure/langgraph/prompts/extractExpense.ts";
import {
    getSystemPrompt as getIntentSystemPrompt,
    getUserPromptTemplate as getIntentUserPrompt,
    IntentSchema,
} from "../../../src/infrastructure/langgraph/prompts/identifyIntent.ts";
import { PAYMENT_METHODS } from "../../../src/modules/financial-control/domain/value-object/payment-method.ts";

describe("Intent prompt and schema", () => {
    it("serializes the user's text and describes the three intent categories", () => {
        const question = 'Quanto gastei na padaria "Central"?';

        expect(JSON.parse(getIntentUserPrompt(question))).toMatchObject({ question });
        expect(Object.keys(JSON.parse(getIntentSystemPrompt()).intents)).toEqual([
            "new_expense", "data_query", "unknown",
        ]);
    });

    it.each(["new_expense", "data_query", "unknown"])("accepts the %s classification", (intent) => {
        expect(IntentSchema.safeParse({ intent })).toMatchObject({ success: true, data: { intent } });
    });

    it.each([{}, { intent: "transfer" }])("rejects invalid classifications %j", (result) => {
        expect(IntentSchema.safeParse(result).success).toBe(false);
    });
});

describe("Expense prompt and schema", () => {
    const expense = {
        categoryId: 3,
        categoryName: "Saúde",
        amount: 32.5,
        date: "2026-06-15",
        description: "Farmácia",
        paymentMethod: "CARTAO_CREDITO",
    };

    it("uses the supplied categories and includes the user, date and timezone", () => {
        const categories = [{ id: 3, name: "Saúde" }, { id: 5, name: "Lazer" }];
        const userMessage = 'Pix de R$ 32,50 na farmácia "Central"';

        expect(JSON.parse(getExpenseSystemPrompt(categories))).toMatchObject({ categories, paymentMethods: PAYMENT_METHODS });
        expect(JSON.parse(getExpenseUserPrompt(userMessage, "ana", "2026-06-15"))).toMatchObject({
            context: { username: "ana", currentDate: "2026-06-15", timezone: "America/Fortaleza" },
            userMessage,
        });
    });

    it.each(PAYMENT_METHODS)("accepts payment method %s with positive amounts and an ISO date", (paymentMethod) => {
        const validExpense = { ...expense, paymentMethod };
        const result = { success: true, message: "Despesa identificada", membersMessage: "Notificação", expenses: [validExpense] };

        expect(extractExpenseSchema.safeParse(result)).toMatchObject({ success: true, data: result });
    });

    it("allows an empty list when no expense is identified", () => {
        const result = { success: false, message: "Nenhuma despesa identificada", membersMessage: "", expenses: [] };

        expect(extractExpenseSchema.safeParse(result)).toMatchObject({ success: true, data: result });
    });

    it.each([
        { categoryId: 0 },
        { categoryId: 1.5 },
        { amount: 0 },
        { amount: "32,50" },
        { date: "15/06/2026" },
        { date: "2026-02-30" },
        { description: "" },
        { paymentMethod: undefined },
        { paymentMethod: "Pix" },
    ])("rejects an expense with invalid fields %j", (invalidFields) => {
        const result = { success: true, message: "Despesa identificada", expenses: [{ ...expense, ...invalidFields }] };

        expect(extractExpenseSchema.safeParse(result).success).toBe(false);
    });
});
