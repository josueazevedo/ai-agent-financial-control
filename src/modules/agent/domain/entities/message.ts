import { v7 as uuidv7 } from "uuid";
export type MessageRole = "user" | "assistant" | "system";
export type MessageType = "text" | "image" | "audio";
export type ContentType = {
  fileType?: MessageType;
  data?: string;
  mimeType?: string;
};

export class Message {
  public readonly chatId: string;
  public readonly user: string;
  public readonly role: MessageRole;
  public readonly content?: ContentType[];

  constructor(
    chatId: string | null = null,
    user: string,
    role: MessageRole,
    content: ContentType[],
  ) {
    this.content = content ?? [];
    this.role = role;
    this.chatId = chatId ?? uuidv7();
    this.user = user;
  }

  public static createUserMessage(
    chatId: string | null = null,
    user: string,
    content: ContentType[] = [],
  ): Message {
    return new Message(chatId, user, "user", content);
  }

  public static createAssistantMessage(
    chatId: string | null = null,
    content: ContentType[] = [],
  ): Message {
    return new Message(chatId, "assistant", "assistant", content);
  }

  public static createSystemMessage(
    chatId: string | null = null,
    content: ContentType[] = [],
  ): Message {
    return new Message(chatId, "system", "system", content);
  }
}
