import {
  ExecutionHistoryRepository,
  type ExecutionHistoryRecord,
  type ExecutionHistoryUpdate,
  type NewExecutionHistory,
} from "../../../application/out/execution-history-repository.ts";
import type { PrismaClient } from "../../../../../generated/prisma/client.ts";
import { translatePrismaErrors } from "./translate-prisma-errors.ts";

export class PrismaExecutionHistoryRepository extends ExecutionHistoryRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
  }

  create(history: NewExecutionHistory): Promise<ExecutionHistoryRecord> {
    return translatePrismaErrors(() =>
      this.prisma.executionHistory.create({ data: history }),
    );
  }

  findById(id: number): Promise<ExecutionHistoryRecord | null> {
    return translatePrismaErrors(() =>
      this.prisma.executionHistory.findUnique({ where: { id } }),
    );
  }

  findAll(): Promise<ExecutionHistoryRecord[]> {
    return translatePrismaErrors(() =>
      this.prisma.executionHistory.findMany({ orderBy: { id: "asc" } }),
    );
  }

  update(id: number, history: ExecutionHistoryUpdate): Promise<ExecutionHistoryRecord> {
    return translatePrismaErrors(() =>
      this.prisma.executionHistory.update({ where: { id }, data: history }),
    );
  }

  delete(id: number): Promise<void> {
    return translatePrismaErrors(async () => {
      await this.prisma.executionHistory.delete({ where: { id } });
    });
  }
}
