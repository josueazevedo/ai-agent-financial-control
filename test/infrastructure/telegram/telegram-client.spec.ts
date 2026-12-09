import { Bot } from "grammy";
import { TelegramClient } from "../../../src/infrastructure/telegram/telegram-client.ts";

const mockOn = jest.fn();
const mockStart = jest.fn();
const mockStop = jest.fn();
const mockSendMessage = jest.fn();
const mockGetFile = jest.fn();

jest.mock("grammy", () => ({
    Bot: jest.fn().mockImplementation(() => ({
        on: mockOn,
        start: mockStart,
        stop: mockStop,
        api: { sendMessage: mockSendMessage, getFile: mockGetFile },
    })),
}));

describe("TelegramClient", () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockGetFile.mockReset().mockResolvedValue({ file_path: "photos/file.jpg" });
        jest.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(new Uint8Array([0, 255, 128, 65])));
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it("rejects an empty bot token", () => {
        expect(() => new TelegramClient("  ")).toThrow("Telegram bot token is required");
        expect(Bot).not.toHaveBeenCalled();
    });

    it("passes incoming text and chat ID to the handler", async () => {
        const handler = jest.fn();
        const client = new TelegramClient("token");
        await client.start(handler);

        expect(Bot).toHaveBeenCalledWith("token");
        expect(mockOn).toHaveBeenCalledWith("message:text", expect.any(Function));
        const middleware = mockOn.mock.calls[0][1];
        await middleware({ chat: { id: 123 }, message: { text: "Olá" } });

        expect(handler).toHaveBeenCalledWith({ chatId: 123, type: "text", text: "Olá" });
        expect(mockGetFile).not.toHaveBeenCalled();
        expect(fetch).not.toHaveBeenCalled();
    });

    it("passes the largest photo and its caption to the handler", async () => {
        const handler = jest.fn();
        const client = new TelegramClient("token");
        await client.start(handler);

        const middleware = mockOn.mock.calls.find(([filter]) => filter === "message:photo")?.[1];
        expect(middleware).toBeDefined();
        await middleware({
            chat: { id: 123 },
            message: { photo: [{ file_id: "small" }, { file_id: "large" }], caption: "Nota fiscal" },
        });

        expect(handler).toHaveBeenCalledWith({
            chatId: 123, type: "image", fileId: "large",
            contentFile: "AP+AQQ==", caption: "Nota fiscal",
        });
        expect(mockGetFile).toHaveBeenCalledWith("large");
        expect(fetch).toHaveBeenCalledWith(
            "https://api.telegram.org/file/bottoken/photos/file.jpg", { redirect: "error" },
        );
        await expect(middleware({ chat: { id: 123 }, message: { photo: [] } }))
            .rejects.toThrow("Telegram photo message has no photo sizes");
    });

    it.each([
        ["audio", "song-id", "Música"],
        ["voice", "voice-id", undefined],
    ])("passes %s messages to the handler", async (type, fileId, caption) => {
        const handler = jest.fn();
        const client = new TelegramClient("token");
        await client.start(handler);

        const middleware = mockOn.mock.calls.find(([filter]) => filter === `message:${type}`)?.[1];
        expect(middleware).toBeDefined();
        await middleware({
            chat: { id: 123 },
            message: { [type]: { file_id: fileId }, caption },
        });

        expect(mockGetFile).toHaveBeenCalledWith(fileId);
        expect(handler).toHaveBeenCalledWith({
            chatId: 123, type, fileId, contentFile: "AP+AQQ==", caption,
        });
    });

    it("does not invoke the handler when downloading media fails", async () => {
        const handler = jest.fn();
        const client = new TelegramClient("token");
        await client.start(handler);
        const middleware = mockOn.mock.calls.find(([filter]) => filter === "message:voice")?.[1];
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
        const handler = jest.fn().mockRejectedValue(error);
        mockSendMessage.mockRejectedValueOnce(error);
        const client = new TelegramClient("token");
        await client.start(handler);

        const middleware = mockOn.mock.calls[0][1];
        await expect(middleware({ chat: { id: 123 }, message: { text: "Olá" } })).rejects.toBe(error);
        await expect(client.sendMessage(123, "Teste")).rejects.toBe(error);
        expect(mockSendMessage).toHaveBeenCalledWith(123, "Teste");
    });

    it("sends a text message to the requested chat", async () => {
        mockSendMessage.mockResolvedValueOnce({ message_id: 1 });
        const client = new TelegramClient("token");

        await expect(client.sendMessage(123, "Teste")).resolves.toBeUndefined();
        expect(mockSendMessage).toHaveBeenCalledWith(123, "Teste");
    });

    it("starts long polling and stops it on request", async () => {
        const client = new TelegramClient("token");

        await client.start(jest.fn());
        await client.stop();

        expect(mockStart).toHaveBeenCalledWith({ allowed_updates: ["message"] });
        expect(mockStop).toHaveBeenCalledTimes(1);
    });
});
