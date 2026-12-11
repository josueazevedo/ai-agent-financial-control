import { jest } from "@jest/globals";
import type { TelegramMessageHandler } from "../../../src/infrastructure/telegram/telegram-client.ts";

const mockOn = jest.fn<(filter: string, middleware: (context: unknown) => Promise<void>) => void>();
const mockStart = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockStop = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockSendMessage = jest.fn<() => Promise<{ message_id: number }>>();
const mockGetFile = jest.fn<() => Promise<{ file_path?: string }>>();

const mockBot = jest.fn(() => ({
    on: mockOn,
    start: mockStart,
    stop: mockStop,
    api: { sendMessage: mockSendMessage, getFile: mockGetFile },
}));
jest.unstable_mockModule("grammy", () => ({ Bot: mockBot }));

const { TelegramClient } = await import("../../../src/infrastructure/telegram/telegram-client.ts");

function middlewareFor(filter: string) {
    const registration = mockOn.mock.calls.find(([name]) => name === filter);
    expect(registration).toBeDefined();
    return registration![1];
}

describe("TelegramClient", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockGetFile.mockReset().mockResolvedValue({ file_path: "photos/nota fiscal.jpg" });
        jest.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(new Uint8Array([0, 255, 128, 65])));
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("rejects an empty bot token", () => {
        expect(() => new TelegramClient("  ")).toThrow("Telegram bot token is required");
        expect(mockBot).not.toHaveBeenCalled();
    });

    it.each([
        { from: { username: "ana" }, user: "ana" },
        { from: undefined, user: "" },
    ])("passes text, chat ID and username $user to the handler", async ({ from, user }) => {
        const handler = jest.fn<TelegramMessageHandler>();
        const client = new TelegramClient("token");
        await client.start(handler);

        expect(mockBot).toHaveBeenCalledWith("token");
        await middlewareFor("message:text")({ chat: { id: 123 }, from, message: { text: "Olá" } });

        expect(handler).toHaveBeenCalledWith({ chatId: 123, user, type: "text", text: "Olá" });
        expect(mockGetFile).not.toHaveBeenCalled();
        expect(fetch).not.toHaveBeenCalled();
    });

    it.each([
        { from: { username: "ana" }, user: "ana", caption: "Nota fiscal" },
        { from: undefined, user: "", caption: undefined },
    ])("passes the largest photo from username $user and preserves optional metadata", async ({ from, user, caption }) => {
        const handler = jest.fn<TelegramMessageHandler>();
        const client = new TelegramClient("token");
        await client.start(handler);

        await middlewareFor("message:photo")({
            chat: { id: 123 },
            from,
            message: { photo: [{ file_id: "small" }, { file_id: "large" }], caption },
        });

        expect(handler).toHaveBeenCalledWith({
            chatId: 123, user, type: "image", fileId: "large",
            contentFile: "AP+AQQ==", caption,
        });
        expect(mockGetFile).toHaveBeenCalledWith("large");
        expect(fetch).toHaveBeenCalledWith(
            "https://api.telegram.org/file/bottoken/photos/nota%20fiscal.jpg", { redirect: "error" },
        );
    });

    it("rejects a photo update with no photo sizes without attempting a download", async () => {
        const handler = jest.fn<TelegramMessageHandler>();
        await new TelegramClient("token").start(handler);

        await expect(middlewareFor("message:photo")({ chat: { id: 123 }, message: { photo: [] } }))
            .rejects.toThrow("Telegram photo message has no photo sizes");
        expect(mockGetFile).not.toHaveBeenCalled();
        expect(handler).not.toHaveBeenCalled();
    });

    it.each([
        { type: "audio", fileId: "song-id", caption: "Música", from: { username: "ana" }, user: "ana" },
        { type: "audio", fileId: "song-id", caption: "Música", from: undefined, user: "" },
        { type: "voice", fileId: "voice-id", caption: undefined, from: { username: "ana" }, user: "ana" },
        { type: "voice", fileId: "voice-id", caption: undefined, from: undefined, user: "" },
    ])("passes $type messages from username $user to the handler", async ({ type, fileId, caption, from, user }) => {
        const handler = jest.fn<TelegramMessageHandler>();
        const client = new TelegramClient("token");
        await client.start(handler);

        await middlewareFor(`message:${type}`)({
            chat: { id: 123 },
            from,
            message: { [type]: { file_id: fileId }, caption },
        });

        expect(mockGetFile).toHaveBeenCalledWith(fileId);
        expect(handler).toHaveBeenCalledWith({
            chatId: 123, user, type, fileId, contentFile: "AP+AQQ==", caption,
        });
    });

    it("does not invoke the handler when downloading media fails", async () => {
        const handler = jest.fn<TelegramMessageHandler>();
        const client = new TelegramClient("token");
        await client.start(handler);
        const middleware = middlewareFor("message:voice");
        const context = { chat: { id: 123 }, message: { voice: { file_id: "voice-id" } } };

        const apiError = new Error("getFile failed");
        mockGetFile.mockRejectedValueOnce(apiError);
        await expect(middleware(context)).rejects.toBe(apiError);

        mockGetFile.mockResolvedValueOnce({});
        await expect(middleware(context)).rejects.toThrow("Telegram did not provide a file path");

        mockGetFile.mockResolvedValueOnce({ file_path: "../invalid" });
        await expect(middleware(context)).rejects.toThrow("Telegram provided an invalid file path");

        jest.mocked(fetch).mockResolvedValueOnce(new Response("", { status: 404 }));
        await expect(middleware(context)).rejects.toThrow("Telegram file download failed with HTTP 404");

        const error = new Error("network failure");
        jest.mocked(fetch).mockRejectedValueOnce(error);
        await expect(middleware(context)).rejects.toBe(error);
        expect(handler).not.toHaveBeenCalled();
    });

    it("propagates handler and API errors", async () => {
        const error = new Error("failure");
        const handler = jest.fn<TelegramMessageHandler>().mockRejectedValue(error);
        mockSendMessage.mockRejectedValueOnce(error);
        const client = new TelegramClient("token");
        await client.start(handler);

        const middleware = middlewareFor("message:text");
        await expect(middleware({ chat: { id: 123 }, message: { text: "Olá" } })).rejects.toBe(error);
        await expect(client.sendMessage(123, "Teste")).rejects.toBe(error);
        expect(mockSendMessage).toHaveBeenCalledWith(123, "Teste", { parse_mode: "HTML" });
    });

    it("rejects updates before a message handler is configured", async () => {
        new TelegramClient("token");

        await expect(middlewareFor("message:text")({ chat: { id: 123 }, message: { text: "Olá" } }))
            .rejects.toThrow("Telegram message handler has not been configured");
    });

    it("sends a text message to the requested chat", async () => {
        mockSendMessage.mockResolvedValueOnce({ message_id: 1 });
        const client = new TelegramClient("token");

        await expect(client.sendMessage(123, "Teste")).resolves.toBeUndefined();
        expect(mockSendMessage).toHaveBeenCalledWith(123, "Teste", { parse_mode: "HTML" });
    });

    it("starts long polling and stops it on request", async () => {
        const client = new TelegramClient("token");

        await client.start(jest.fn<TelegramMessageHandler>());
        await client.stop();

        expect(mockStart).toHaveBeenCalledWith({ allowed_updates: ["message"] });
        expect(mockStop).toHaveBeenCalledTimes(1);
    });
});
