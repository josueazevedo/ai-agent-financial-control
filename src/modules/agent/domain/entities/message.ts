import { v7 as uuidv7 } from "uuid";
export type MessageRole = "user" | "assistant" | "system";
export type MessageType = "text" | "image" | "audio" | "voice";

export class Message {
  public readonly chatId: string;
  public text: string;
  public readonly content: string | null;
  public readonly role: MessageRole;
  public readonly contentType: MessageType;
  public readonly mineType: string | null;

  constructor(
    chatId: string | null = null,
    message: string,
    role: MessageRole,
    contentType: MessageType = "text",
    content: string | null = null,
    mineType: string | null = null,
  ) {
    this.text = message;
    this.content = content ?? null;
    this.role = role;
    this.contentType = contentType;
    this.chatId = chatId ?? uuidv7();
    this.mineType = mineType;
  }

  public static createUserMessage(
    chatId: string | null = null,
    text: string,
    contentType: MessageType = "text",
    content: string | null = null,
    mineType: string | null = null,
  ): Message {
    return new Message(chatId, text, "user", contentType, content, mineType);
  }

  public static createAssistantMessage(
    chatId: string | null = null,
    text: string,
    contentType: MessageType = "text",
    content: string | null = null,
    mineType: string | null = null,
  ): Message {
    return new Message(
      chatId,
      text,
      "assistant",
      contentType,
      content,
      mineType,
    );
  }

  public static createSystemMessage(
    chatId: string | null = null,
    text: string,
    contentType: MessageType = "text",
    content: string | null = null,
    mineType: string | null = null,
  ): Message {
    return new Message(chatId, text, "system", contentType, content, mineType);
  }
}
