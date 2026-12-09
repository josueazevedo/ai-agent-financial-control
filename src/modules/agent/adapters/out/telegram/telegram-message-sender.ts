import type { Message } from "../../../domain/entities/message.ts";
import { MessageSender } from "../../../../agent/application/out/message-sender.ts";
import type { TelegramClient } from "../../../../../infrastructure/telegram/telegram-client.ts";

export class TelegramMessageSender extends MessageSender {
  private client: TelegramClient;

  constructor(client: TelegramClient) {
    super();
    this.client = client;
  }

  public async execute(message: Message): Promise<void> {
    const content = message.content || [];
    for (const item of content) {
      if (item.fileType === "text") {
        await this.client.sendMessage(Number(message.chatId), item.data || "");
      }
    }
  }
}
