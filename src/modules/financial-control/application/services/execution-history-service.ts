import { ExecutionHistoryUseCases } from "../in/execution-history-use-cases.ts";
import type {
  ExecutionHistoryRepository,
  ExecutionHistoryUpdate,
  NewExecutionHistory,
} from "../out/execution-history-repository.ts";

export class ExecutionHistoryService extends ExecutionHistoryUseCases {
  private readonly repository: ExecutionHistoryRepository;

  constructor(repository: ExecutionHistoryRepository) {
    super();
    this.repository = repository;
  }

  create(history: NewExecutionHistory) {
    return this.repository.create(history);
  }

  findById(id: number) {
    return this.repository.findById(id);
  }

  findAll() {
    return this.repository.findAll();
  }

  update(id: number, history: ExecutionHistoryUpdate) {
    return this.repository.update(id, history);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }
}
