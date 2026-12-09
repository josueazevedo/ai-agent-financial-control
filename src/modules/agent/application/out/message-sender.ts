import type { Message } from "../../domain/entities/message.ts";

export abstract class MessageSender {
  public abstract execute(message: Message): Promise<void>;
}
