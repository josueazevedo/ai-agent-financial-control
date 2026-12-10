import { CategoryRepository, type CategoryRecord } from "../../../application/out/category-repository.ts";
import type { PrismaClient } from "../../../../../generated/prisma/client.ts";

export class PrismaCategoryRepository extends CategoryRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
  }

  findAll(): Promise<CategoryRecord[]> {
    return this.prisma.category.findMany({ orderBy: { id: "asc" } });
  }
}
