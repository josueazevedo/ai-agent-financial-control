import { TelegramPollingAdapter } from "../../../../../../src/modules/agent/adapters/in/telegram/TelegramPollingAdapter.ts";
import { ProcessMessage } from "../../../../../../src/modules/agent/application/in/process-message.ts";
import type { TelegramClient, TelegramMessage } from "../../../../../../src/infrastructure/telegram/telegram-client.ts";

class RecordingProcessMessage extends ProcessMessage {
    public messages: any[] = [];

    public async execute(message: any): Promise<void> {
        this.messages.push(message);
    }
}

describe("TelegramPollingAdapter", () => {
    it("starts the Telegram client and creates text user messages", async () => {
        let handler: ((message: TelegramMessage) => void | Promise<void>) | undefined;
        const client = {
            start: jest.fn(async (onMessage) => {
                handler = onMessage;
            }),
        } as unknown as TelegramClient;
        const processMessage = new RecordingProcessMessage();
        const adapter = new TelegramPollingAdapter(client, processMessage);

        await adapter.start();
        await handler?.({ chatId: 321, type: "text", text: "Saldo?" });

        expect(client.start).toHaveBeenCalled();
        expect(processMessage.messages).toHaveLength(1);
        expect(processMessage.messages[0]).toMatchObject({
            text: "Saldo?",
            content: "Saldo?",
            role: "user",
            contentType: "text",
            chatId: 321,
        });
    });

    it("creates media messages with captions and base64 content", async () => {
        let handler: ((message: TelegramMessage) => void | Promise<void>) | undefined;
        const client = {
            start: jest.fn(async (onMessage) => {
                handler = onMessage;
            }),
        } as unknown as TelegramClient;
        const processMessage = new RecordingProcessMessage();
        const adapter = new TelegramPollingAdapter(client, processMessage);

        await adapter.start();
        await handler?.({
            chatId: 654,
            type: "image",
            fileId: "photo-id",
            contentFile: "base64-image",
            caption: "Nota",
        });

        expect(processMessage.messages[0]).toMatchObject({
            text: "Nota",
            content: "base64-image",
            role: "user",
            contentType: "image",
            chatId: 654,
        });
    });

    it("propagates processing errors", async () => {
        let handler: ((message: TelegramMessage) => void | Promise<void>) | undefined;
        const client = {
            start: jest.fn(async (onMessage) => {
                handler = onMessage;
            }),
        } as unknown as TelegramClient;
        const error = new Error("processing failed");
        const processMessage = new RecordingProcessMessage();
        processMessage.execute = jest.fn().mockRejectedValue(error);
        const adapter = new TelegramPollingAdapter(client, processMessage);

        await adapter.start();
        await expect(handler?.({ chatId: 1, type: "text", text: "Erro" }))
            .rejects.toBe(error);
    });
});
