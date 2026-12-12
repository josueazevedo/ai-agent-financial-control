import type { FastifyInstance } from "fastify";
import type { CategoryUseCases } from "../../../../financial-control/application/in/category-use-cases.ts";
import type { ExecutionHistoryUseCases } from "../../../../financial-control/application/in/execution-history-use-cases.ts";
import type { ExpenseUseCases } from "../../../../financial-control/application/in/expense-use-cases.ts";
import type { UserUseCases } from "../../../../financial-control/application/in/user-use-cases.ts";
import { CategoriesController } from "./controllers/categories-controller.ts";
import { ExecutionHistoriesController } from "./controllers/execution-histories-controller.ts";
import { HealthController } from "./controllers/health-controller.ts";
import { ExpensesController } from "./controllers/expenses-controller.ts";
import { UsersController } from "./controllers/users-controller.ts";

export type ApiUseCases = {
  users: UserUseCases;
  categories: CategoryUseCases;
  expenses: ExpenseUseCases;
  executionHistories: ExecutionHistoryUseCases;
};

export class ApiHttpAdapter {
  private readonly useCases: ApiUseCases;

  constructor(useCases: ApiUseCases) {
    this.useCases = useCases;
  }

  register(app: FastifyInstance): void {
    new HealthController().register(app);
    new UsersController(this.useCases.users).register(app);
    new CategoriesController(this.useCases.categories).register(app);
    new ExpensesController(this.useCases.expenses).register(app);
    new ExecutionHistoriesController(
      this.useCases.executionHistories,
    ).register(app);
  }
}
