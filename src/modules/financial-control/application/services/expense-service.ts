import { ExpenseUseCases } from "../in/expense-use-cases.ts";
import type {
  ExpenseRepository,
  ExpenseUpdate,
  NewExpense,
  NewExpenseRecord,
} from "../out/expense-repository.ts";

export class ExpenseService extends ExpenseUseCases {
  private readonly repository: ExpenseRepository;

  constructor(repository: ExpenseRepository) {
    super();
    this.repository = repository;
  }

  create(expense: NewExpenseRecord) {
    return this.repository.create(expense);
  }

  findById(id: number) {
    return this.repository.findById(id);
  }

  findAll() {
    return this.repository.findAll();
  }

  update(id: number, expense: ExpenseUpdate) {
    return this.repository.update(id, expense);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }

  createMany(userId: number, expenses: NewExpense[]) {
    return this.repository.createMany(userId, expenses);
  }
}
