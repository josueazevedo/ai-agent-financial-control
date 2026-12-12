import type {
  ExpenseRecord,
  ExpenseUpdate,
  NewExpense,
  NewExpenseRecord,
} from "../out/expense-repository.ts";

export abstract class ExpenseUseCases {
  abstract create(expense: NewExpenseRecord): Promise<ExpenseRecord>;
  abstract findById(id: number): Promise<ExpenseRecord | null>;
  abstract findAll(): Promise<ExpenseRecord[]>;
  abstract update(id: number, expense: ExpenseUpdate): Promise<ExpenseRecord>;
  abstract delete(id: number): Promise<void>;
  abstract createMany(userId: number, expenses: NewExpense[]): Promise<number>;
}
