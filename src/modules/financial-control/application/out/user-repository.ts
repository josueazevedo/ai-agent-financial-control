export type UserStatus = "ATIVO" | "INATIVO";

export type UserRecord = {
  id: number;
  name: string;
  username: string | null;
  chatId: string;
  status: UserStatus;
  createdAt: Date;
  updatedAt: Date;
};

export type NewUser = {
  name: string;
  username?: string | null;
  chatId: string;
  status?: UserStatus;
};

export type UserUpdate = Partial<NewUser>;

export abstract class UserRepository {
  abstract create(user: NewUser): Promise<UserRecord>;
  abstract findById(id: number): Promise<UserRecord | null>;
  abstract findAll(): Promise<UserRecord[]>;
  abstract findByUsername(username: string): Promise<UserRecord | null>;
  abstract findByChatId(chatId: string): Promise<UserRecord[]>;
  abstract update(id: number, user: UserUpdate): Promise<UserRecord>;
  abstract delete(id: number): Promise<void>;
  abstract updateStatus(id: number, status: UserStatus): Promise<UserRecord>;
  abstract updateChatId(id: number, chatId: string): Promise<UserRecord>;
}
