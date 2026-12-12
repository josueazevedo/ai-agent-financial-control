import type { PaymentMethod } from "../../domain/value-object/payment-method.ts";

export type NewExpense = {
  categoryId: number;
  amount: number | string;
  date: string;
  description: string;
  paymentMethod: PaymentMethod;
};

export type NewExpenseRecord = NewExpense & { userId: number };
export type ExpenseUpdate = Partial<NewExpenseRecord>;

export type ExpenseRecord = {
  id: number;
  userId: number;
  categoryId: number;
  amount: string;
  date: string;
  description: string;
  paymentMethod: PaymentMethod;
  createdAt: Date;
  updatedAt: Date;
};

export abstract class ExpenseRepository {
  abstract create(expense: NewExpenseRecord): Promise<ExpenseRecord>;
  abstract findById(id: number): Promise<ExpenseRecord | null>;
  abstract findAll(): Promise<ExpenseRecord[]>;
  abstract update(id: number, expense: ExpenseUpdate): Promise<ExpenseRecord>;
  abstract delete(id: number): Promise<void>;
  abstract createMany(userId: number, expenses: NewExpense[]): Promise<number>;
}
