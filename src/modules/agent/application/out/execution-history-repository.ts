export type NewExecutionHistory = {
  userId: number | null;
  state: string;
};

export abstract class ExecutionHistoryRepository {
  abstract create(history: NewExecutionHistory): Promise<void>;
}
