import type {
  NewUser,
  UserRecord,
  UserUpdate,
} from "../out/user-repository.ts";

export abstract class UserUseCases {
  abstract create(user: NewUser): Promise<UserRecord>;
  abstract findById(id: number): Promise<UserRecord | null>;
  abstract findAll(): Promise<UserRecord[]>;
  abstract update(id: number, user: UserUpdate): Promise<UserRecord>;
  abstract delete(id: number): Promise<void>;
  abstract authenticateTelegramUser(
    username: string,
    chatId: string,
  ): Promise<UserRecord | null>;
  abstract activeChatIds(excludingChatId: string): Promise<string[]>;
}
