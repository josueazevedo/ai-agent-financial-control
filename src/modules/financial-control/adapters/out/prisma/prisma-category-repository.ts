import { CategoryRepository, type CategoryRecord, type CategoryUpdate, type NewCategory } from "../../../application/out/category-repository.ts";
import type { PrismaClient } from "../../../../../generated/prisma/client.ts";
import { translatePrismaErrors } from "./translate-prisma-errors.ts";

export class PrismaCategoryRepository extends CategoryRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
  }

  create(category: NewCategory): Promise<CategoryRecord> {
    return translatePrismaErrors(() =>
      this.prisma.category.create({ data: category }),
    );
  }

  findById(id: number): Promise<CategoryRecord | null> {
    return translatePrismaErrors(() =>
      this.prisma.category.findUnique({ where: { id } }),
    );
  }

  findAll(): Promise<CategoryRecord[]> {
    return translatePrismaErrors(() =>
      this.prisma.category.findMany({ orderBy: { id: "asc" } }),
    );
  }

  update(id: number, category: CategoryUpdate): Promise<CategoryRecord> {
    return translatePrismaErrors(() =>
      this.prisma.category.update({ where: { id }, data: category }),
    );
  }

  delete(id: number): Promise<void> {
    return translatePrismaErrors(async () => {
      await this.prisma.category.delete({ where: { id } });
    });
  }
}
