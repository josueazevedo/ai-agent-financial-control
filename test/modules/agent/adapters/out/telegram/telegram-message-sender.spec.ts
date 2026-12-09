import { TelegramMessageSender } from "../../../../../../src/modules/agent/adapters/out/telegram/telegram-message-sender.ts";
import { Message } from "../../../../../../src/modules/agent/domain/entities/message.ts";
import type { TelegramClient } from "../../../../../../src/infrastructure/telegram/telegram-client.ts";

describe("TelegramMessageSender", () => {
    it("sends a message to the chat associated with the message", async () => {
        const client = {
            sendMessage: jest.fn().mockResolvedValue(undefined),
        } as unknown as TelegramClient;
        const sender = new TelegramMessageSender(client);
        const message = Message.createAssistantMessage("Resposta", "text", null, 987);

        await sender.execute(message);

        expect(client.sendMessage).toHaveBeenCalledWith(987, "Resposta");
    });

    it("uses the fallback chat for messages without a chat ID", async () => {
        const client = {
            sendMessage: jest.fn().mockResolvedValue(undefined),
        } as unknown as TelegramClient;
        const sender = new TelegramMessageSender(client);

        await sender.execute(Message.createAssistantMessage("Resposta"));

        expect(client.sendMessage).toHaveBeenCalledWith(123, "Resposta");
    });

    it("propagates Telegram send errors", async () => {
        const error = new Error("send failed");
        const client = {
            sendMessage: jest.fn().mockRejectedValue(error),
        } as unknown as TelegramClient;
        const sender = new TelegramMessageSender(client);

        await expect(sender.execute(Message.createAssistantMessage("Erro", "text", null, 456)))
            .rejects.toBe(error);
    });
});
