import { jest } from "@jest/globals";
import { TelegramPollingAdapter } from "../../../../../../src/modules/agent/adapters/in/telegram/TelegramPollingAdapter.ts";
import type { ProcessMessage } from "../../../../../../src/modules/agent/application/in/process-message.ts";
import type { TelegramClient } from "../../../../../../src/infrastructure/telegram/telegram-client.ts";

async function startAdapter() {
    const start = jest.fn<TelegramClient["start"]>().mockResolvedValue(undefined);
    const execute = jest.fn<ProcessMessage["execute"]>().mockResolvedValue(undefined);
    await new TelegramPollingAdapter({ start } as unknown as TelegramClient, { execute }).start();

    const [handler] = start.mock.calls[0];
    return { handler, execute };
}

describe("TelegramPollingAdapter", () => {
    it("forwards the sender, chat and text to the use case", async () => {
        const { handler, execute } = await startAdapter();
        await handler({ chatId: 321, user: "ana", type: "text", text: "Saldo?" });

        expect(execute).toHaveBeenCalledTimes(1);
        expect(execute).toHaveBeenCalledWith({
            chatId: "321",
            user: "ana",
            role: "user",
            content: [{ fileType: "text", mimeType: "text/plain", data: "Saldo?" }],
        });
    });

    it.each(["Nota", undefined])("forwards an image with caption %j when available", async (caption) => {
        const { handler, execute } = await startAdapter();
        await handler({
            chatId: 654,
            user: "ana",
            type: "image",
            fileId: "photo-id",
            contentFile: "AQID",
            caption,
        });

        expect(execute).toHaveBeenCalledWith({
            chatId: "654",
            user: "ana",
            role: "user",
            content: [
                { fileType: "image", mimeType: "image/jpg", data: "AQID" },
                ...(caption ? [{ fileType: "text", mimeType: "text/plain", data: "Texto complementar a imagem: Nota" }] : []),
            ],
        });
    });

    it.each(["audio", "voice"] as const)("maps %s updates to an empty text block", async (type) => {
        const { handler, execute } = await startAdapter();

        await handler({ chatId: 654, user: "ana", type, fileId: "audio-id", contentFile: "AQID" });

        expect(execute).toHaveBeenCalledWith(expect.objectContaining({
            chatId: "654",
            user: "ana",
            content: [{ fileType: "text", mimeType: "text/plain", data: "" }],
        }));
    });

    it("propagates processing errors", async () => {
        const { handler, execute } = await startAdapter();
        const error = new Error("processing failed");
        execute.mockRejectedValueOnce(error);

        await expect(handler({ chatId: 1, user: "ana", type: "text", text: "Erro" }))
            .rejects.toBe(error);
    });

    it("propagates errors starting the Telegram client", async () => {
        const error = new Error("polling failed");
        const start = jest.fn<TelegramClient["start"]>().mockRejectedValueOnce(error);
        const adapter = new TelegramPollingAdapter(
            { start } as unknown as TelegramClient,
            { execute: jest.fn<ProcessMessage["execute"]>() },
        );

        await expect(adapter.start()).rejects.toBe(error);
    });
});
