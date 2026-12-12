import { UserUseCases } from "../in/user-use-cases.ts";
import type {
  NewUser,
  UserRecord,
  UserRepository,
  UserUpdate,
} from "../out/user-repository.ts";

export class UserService extends UserUseCases {
  private readonly repository: UserRepository;

  constructor(repository: UserRepository) {
    super();
    this.repository = repository;
  }

  create(user: NewUser) {
    return this.repository.create(user);
  }

  findById(id: number) {
    return this.repository.findById(id);
  }

  findAll() {
    return this.repository.findAll();
  }

  update(id: number, user: UserUpdate) {
    return this.repository.update(id, user);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }

  async authenticateTelegramUser(
    username: string,
    chatId: string,
  ): Promise<UserRecord | null> {
    const user = await this.repository.findByUsername(username);
    if (!user || user.status !== "ATIVO") return null;

    await this.repository.updateChatId(user.id, chatId);
    return user;
  }

  async activeChatIds(excludingChatId: string): Promise<string[]> {
    const users = await this.repository.findAll();
    return [...new Set(users
      .filter((user) => user.status === "ATIVO" && user.chatId !== excludingChatId)
      .map((user) => user.chatId))];
  }
}
