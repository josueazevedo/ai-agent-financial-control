import { ExpenseRepository, type NewExpense } from "../../../application/out/expense-repository.ts";
import type { PrismaClient } from "../../../../../generated/prisma/client.ts";

const MAX_SQLITE_INTEGER = 9_223_372_036_854_775_807n;
const MIN_SQLITE_INTEGER = -9_223_372_036_854_775_808n;

function toCents(amount: number | string): bigint {
  const normalizedAmount = typeof amount === "number" ? amount.toString() : amount.trim();
  const parsedAmount = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(normalizedAmount);

  if (!parsedAmount) {
    throw new RangeError("Expense amount must have at most two decimal places");
  }

  const [, sign, whole, fraction = ""] = parsedAmount;
  const absoluteCents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  const cents = sign === "-" ? -absoluteCents : absoluteCents;

  if (cents < MIN_SQLITE_INTEGER || cents > MAX_SQLITE_INTEGER) {
    throw new RangeError("Expense amount is outside the SQLite integer range");
  }

  return cents;
}

export class PrismaExpenseRepository extends ExpenseRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
  }

  async createMany(userId: number, expenses: NewExpense[]): Promise<number> {
    if (expenses.length === 0) {
      return 0;
    }

    return this.prisma.$transaction(async (transaction) => {
      const result = await transaction.expense.createMany({
        data: expenses.map((expense) => ({
          categoryId: expense.categoryId,
          amountInCents: toCents(expense.amount),
          date: expense.date,
          description: expense.description,
          paymentMethod: expense.paymentMethod,
          userId,
        })),
      });

      return result.count;
    });
  }
}
