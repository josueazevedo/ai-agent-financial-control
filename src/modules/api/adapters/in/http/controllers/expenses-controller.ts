import type { FastifyInstance } from "fastify";
import { PAYMENT_METHODS } from "../../../../../financial-control/domain/value-object/payment-method.ts";
import type {
  ExpenseUpdate,
  NewExpenseRecord,
} from "../../../../../financial-control/application/out/expense-repository.ts";
import type { ExpenseUseCases } from "../../../../../financial-control/application/in/expense-use-cases.ts";
import { idParamsSchema } from "../id-params-schema.ts";

const expenseProperties = {
  userId: { type: "integer", minimum: 1 },
  categoryId: { type: "integer", minimum: 1 },
  amount: { type: ["number", "string"], pattern: "^-?\\d+(?:\\.\\d{1,2})?$" },
  date: { type: "string", minLength: 1 },
  description: { type: "string", minLength: 1 },
  paymentMethod: { type: "string", enum: [...PAYMENT_METHODS] },
};

export class ExpensesController {
  private readonly expenses: ExpenseUseCases;

  constructor(expenses: ExpenseUseCases) {
    this.expenses = expenses;
  }

  register(app: FastifyInstance): void {
    app.get("/expenses", async () => this.expenses.findAll());

    app.get<{ Params: { id: number } }>(
      "/expenses/:id",
      { schema: { params: idParamsSchema } },
      async (request, reply) => {
        const expense = await this.expenses.findById(request.params.id);
        if (!expense) return reply.code(404).send({ error: "Not Found", message: "Record not found" });
        return expense;
      },
    );

    app.post<{ Body: NewExpenseRecord }>(
      "/expenses",
      {
        schema: {
          body: {
            type: "object",
            required: ["userId", "categoryId", "amount", "date", "description", "paymentMethod"],
            properties: expenseProperties,
            additionalProperties: false,
          },
        },
      },
      async (request, reply) => {
        const expense = await this.expenses.create(request.body);
        return reply.code(201).header("location", `/expenses/${expense.id}`).send(expense);
      },
    );

    app.patch<{ Params: { id: number }; Body: ExpenseUpdate }>(
      "/expenses/:id",
      {
        schema: {
          params: idParamsSchema,
          body: { type: "object", minProperties: 1, properties: expenseProperties, additionalProperties: false },
        },
      },
      async (request) => this.expenses.update(request.params.id, request.body),
    );

    app.delete<{ Params: { id: number } }>(
      "/expenses/:id",
      { schema: { params: idParamsSchema } },
      async (request, reply) => {
        await this.expenses.delete(request.params.id);
        return reply.code(204).send();
      },
    );
  }
}
