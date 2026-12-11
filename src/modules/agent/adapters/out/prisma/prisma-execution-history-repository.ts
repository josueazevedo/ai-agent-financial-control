import {
  ExecutionHistoryRepository,
  type NewExecutionHistory,
} from "../../../application/out/execution-history-repository.ts";
import type { PrismaClient } from "../../../../../generated/prisma/client.ts";

export class PrismaExecutionHistoryRepository extends ExecutionHistoryRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
  }

  async create(history: NewExecutionHistory): Promise<void> {
    await this.prisma.executionHistory.create({ data: history });
  }
}
