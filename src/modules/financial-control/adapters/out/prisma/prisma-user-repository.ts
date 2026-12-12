import { UserRepository, type NewUser, type UserRecord, type UserStatus, type UserUpdate } from "../../../application/out/user-repository.ts";
import type { PrismaClient } from "../../../../../generated/prisma/client.ts";
import { translatePrismaErrors } from "./translate-prisma-errors.ts";

export class PrismaUserRepository extends UserRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
  }

  create(user: NewUser): Promise<UserRecord> {
    return translatePrismaErrors(() =>
      this.prisma.user.create({ data: { ...user, username: user.username || null } }),
    );
  }

  findById(id: number): Promise<UserRecord | null> {
    return translatePrismaErrors(() => this.prisma.user.findUnique({ where: { id } }));
  }

  findAll(): Promise<UserRecord[]> {
    return translatePrismaErrors(() =>
      this.prisma.user.findMany({ orderBy: { id: "asc" } }),
    );
  }

  findByUsername(username: string): Promise<UserRecord | null> {
    return translatePrismaErrors(() =>
      this.prisma.user.findUnique({ where: { username } }),
    );
  }

  findByChatId(chatId: string): Promise<UserRecord[]> {
    return translatePrismaErrors(() =>
      this.prisma.user.findMany({ where: { chatId }, orderBy: { id: "asc" } }),
    );
  }

  update(id: number, user: UserUpdate): Promise<UserRecord> {
    return translatePrismaErrors(() =>
      this.prisma.user.update({ where: { id }, data: user }),
    );
  }

  delete(id: number): Promise<void> {
    return translatePrismaErrors(async () => {
      await this.prisma.user.delete({ where: { id } });
    });
  }

  updateStatus(id: number, status: UserStatus): Promise<UserRecord> {
    return this.update(id, { status });
  }

  updateChatId(id: number, chatId: string): Promise<UserRecord> {
    return this.update(id, { chatId });
  }
}
