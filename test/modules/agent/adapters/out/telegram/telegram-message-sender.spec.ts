import { jest } from "@jest/globals";
import { TelegramSendMessage } from "../../../../../../src/modules/agent/adapters/out/telegram/telegram-send-message.ts";
import { Message } from "../../../../../../src/modules/agent/domain/entities/message.ts";
import type { TelegramClient } from "../../../../../../src/infrastructure/telegram/telegram-client.ts";

describe("TelegramSendMessage", () => {
    const sendMessage = jest.fn<TelegramClient["sendMessage"]>();
    const sender = new TelegramSendMessage({ sendMessage } as unknown as TelegramClient);

    beforeEach(() => {
        sendMessage.mockReset().mockResolvedValue(undefined);
    });

    it("sends text blocks in order to the associated chat and skips media", async () => {
        await sender.execute(Message.createAssistantMessage("-987", [
            { fileType: "text", data: "Primeira resposta" },
            { fileType: "image", data: "AQID" },
            { fileType: "text", data: "Segunda resposta" },
        ]));

        expect(sendMessage.mock.calls).toEqual([
            [-987, "Primeira resposta"],
            [-987, "Segunda resposta"],
        ]);
    });

    it.each([
        { description: "empty content", message: Message.createAssistantMessage("987") },
        { description: "omitted content", message: { chatId: "987", user: "assistant", role: "assistant" } as const },
    ])("makes no send request for $description", async ({ message }) => {
        await sender.execute(message);

        expect(sendMessage).not.toHaveBeenCalled();
    });

    it("uses an empty string for a text block without data", async () => {
        await sender.execute(Message.createAssistantMessage("987", [{ fileType: "text" }]));

        expect(sendMessage).toHaveBeenCalledWith(987, "");
    });

    it("propagates Telegram send errors", async () => {
        const error = new Error("send failed");
        sendMessage.mockRejectedValueOnce(error);

        await expect(sender.execute(Message.createAssistantMessage("456", [
            { fileType: "text", data: "Primeira resposta" },
            { fileType: "text", data: "Segunda resposta" },
        ]))).rejects.toBe(error);
        expect(sendMessage.mock.calls).toEqual([[456, "Primeira resposta"]]);
    });
});
