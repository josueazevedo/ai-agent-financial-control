import type { TelegramClient } from "../../../../../infrastructure/telegram/telegram-client.ts";
import type { ProcessMessage } from "../../../../agent/application/in/process-message.ts";
import { Message } from "../../../domain/entities/message.ts";

export class TelegramPollingAdapter {
    private client: TelegramClient;
    private processMessage: ProcessMessage;

    constructor(client: TelegramClient, processMessage: ProcessMessage) {
        this.client = client;
        this.processMessage = processMessage;
    }

    public async start(): Promise<void> {
        await this.client.start(async (telegramMessage) => {        
            console.log("Received telegram message:", telegramMessage);
            const message = Message.createUserMessage(
                telegramMessage.type === 'text' ? telegramMessage.text : (telegramMessage.caption ?? ''),
                telegramMessage.type,
                telegramMessage.type === 'text' ? null : telegramMessage.contentFile,
                telegramMessage.chatId,
            );

            await this.processMessage.execute(message);
        });
    }
}