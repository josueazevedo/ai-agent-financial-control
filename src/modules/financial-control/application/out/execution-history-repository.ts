export type NewExecutionHistory = {
  userId: number | null;
  state: string;
};

export type ExecutionHistoryRecord = NewExecutionHistory & {
  id: number;
  createdAt: Date;
  updatedAt: Date;
};

export type ExecutionHistoryUpdate = Partial<NewExecutionHistory>;

export abstract class ExecutionHistoryRepository {
  abstract create(history: NewExecutionHistory): Promise<ExecutionHistoryRecord>;
  abstract findById(id: number): Promise<ExecutionHistoryRecord | null>;
  abstract findAll(): Promise<ExecutionHistoryRecord[]>;
  abstract update(id: number, history: ExecutionHistoryUpdate): Promise<ExecutionHistoryRecord>;
  abstract delete(id: number): Promise<void>;
}
