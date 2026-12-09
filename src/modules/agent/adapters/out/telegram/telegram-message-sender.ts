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
        await this.client.sendMessage(message.chatId ?? 123, message.text);
    }
}