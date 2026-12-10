import { UserRepository, type NewUser, type UserRecord, type UserStatus } from "../../../application/out/user-repository.ts";
import type { PrismaClient } from "../../../../../generated/prisma/client.ts";

export class PrismaUserRepository extends UserRepository {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
  }

  create(user: NewUser): Promise<UserRecord> {
    return this.prisma.user.create({ data: { ...user, username: user.username || null } });
  }

  findById(id: number): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findAll(): Promise<UserRecord[]> {
    return this.prisma.user.findMany({ orderBy: { id: "asc" } });
  }

  findByUsername(username: string): Promise<UserRecord | null> {
    return this.prisma.user.findUnique({ where: { username } });
  }

  findByChatId(chatId: string): Promise<UserRecord[]> {
    return this.prisma.user.findMany({ where: { chatId }, orderBy: { id: "asc" } });
  }

  updateStatus(id: number, status: UserStatus): Promise<UserRecord> {
    return this.prisma.user.update({ where: { id }, data: { status } });
  }

  updateChatId(id: number, chatId: string): Promise<UserRecord> {
    return this.prisma.user.update({ where: { id }, data: { chatId } });
  }
}
