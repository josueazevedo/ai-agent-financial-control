import type {
  ExecutionHistoryRecord,
  ExecutionHistoryUpdate,
  NewExecutionHistory,
} from "../out/execution-history-repository.ts";

export abstract class ExecutionHistoryUseCases {
  abstract create(history: NewExecutionHistory): Promise<ExecutionHistoryRecord>;
  abstract findById(id: number): Promise<ExecutionHistoryRecord | null>;
  abstract findAll(): Promise<ExecutionHistoryRecord[]>;
  abstract update(id: number, history: ExecutionHistoryUpdate): Promise<ExecutionHistoryRecord>;
  abstract delete(id: number): Promise<void>;
}
