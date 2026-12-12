import {
  ExpenseRepository,
  type ExpenseRecord,
  type ExpenseUpdate,
  type NewExpense,
  type NewExpenseRecord,
} from "../../../application/out/expense-repository.ts";
import type { PrismaClient } from "../../../../../generated/prisma/client.ts";
import { translatePrismaErrors } from "./translate-prisma-errors.ts";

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

function fromCents(cents: bigint): string {
  const absoluteCents = cents < 0n ? -cents : cents;
  const sign = cents < 0n ? "-" : "";
  return `${sign}${absoluteCents / 100n}.${String(absoluteCents % 100n).padStart(2, "0")}`;
}

function toRecord(expense: { amountInCents: bigint } & Omit<ExpenseRecord, "amount">): ExpenseRecord {
  const { amountInCents, ...record } = expense;
  return { ...record, amount: fromCents(amountInCents) };
}

function toPrismaData(expense: ExpenseUpdate) {
  const { amount, ...data } = expense;
  return amount === undefined ? data : { ...data, amountInCents: toCents(amount) };
}

export class PrismaExpenseRepository extends ExpenseRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
  }

  async create(expense: NewExpenseRecord): Promise<ExpenseRecord> {
    return translatePrismaErrors(async () =>
      toRecord(await this.prisma.expense.create({
        data: {
          userId: expense.userId,
          categoryId: expense.categoryId,
          amountInCents: toCents(expense.amount),
          date: expense.date,
          description: expense.description,
          paymentMethod: expense.paymentMethod,
        },
      })),
    );
  }

  async findById(id: number): Promise<ExpenseRecord | null> {
    return translatePrismaErrors(async () => {
      const expense = await this.prisma.expense.findUnique({ where: { id } });
      return expense ? toRecord(expense) : null;
    });
  }

  async findAll(): Promise<ExpenseRecord[]> {
    return translatePrismaErrors(async () =>
      (await this.prisma.expense.findMany({ orderBy: { id: "asc" } })).map(toRecord),
    );
  }

  async update(id: number, expense: ExpenseUpdate): Promise<ExpenseRecord> {
    return translatePrismaErrors(async () =>
      toRecord(await this.prisma.expense.update({ where: { id }, data: toPrismaData(expense) })),
    );
  }

  delete(id: number): Promise<void> {
    return translatePrismaErrors(async () => {
      await this.prisma.expense.delete({ where: { id } });
    });
  }

  async createMany(userId: number, expenses: NewExpense[]): Promise<number> {
    if (expenses.length === 0) {
      return 0;
    }

    return translatePrismaErrors(() => this.prisma.$transaction(async (transaction) => {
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
    }));
  }
}
