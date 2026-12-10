import type { PaymentMethod } from "../../domain/value-object/payment-method.ts";

export type NewExpense = {
  categoryId: number;
  amount: number | string;
  date: string;
  description: string;
  paymentMethod: PaymentMethod;
};

export abstract class ExpenseRepository {
  abstract createMany(userId: number, expenses: NewExpense[]): Promise<number>;
}
