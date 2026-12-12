import { jest } from "@jest/globals";
import type { TelegramClient } from "../src/infrastructure/telegram/telegram-client.ts";

const listen = jest.fn<() => Promise<string>>();
const start = jest.fn<TelegramClient["start"]>().mockResolvedValue(undefined);
const stop = jest.fn<TelegramClient["stop"]>().mockResolvedValue(undefined);
const sendMessage = jest.fn<TelegramClient["sendMessage"]>().mockResolvedValue(undefined);
const createTelegramClient = jest.fn(() => ({ start, stop, sendMessage }));
const createOpenRouterClient = jest.fn();
const invoke = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
const compileGraph = jest.fn(() => ({ invoke }));
const prisma = {};

jest.unstable_mockModule("../src/app.ts", () => ({
    createApp: () => ({ listen, log: { error: () => {} } }),
}));
jest.unstable_mockModule("../src/infrastructure/telegram/telegram-client.ts", () => ({
    TelegramClient: createTelegramClient,
}));
jest.unstable_mockModule("../src/modules/agent/adapters/out/open-router/open-router-client.ts", () => ({
    OpenRouterClient: createOpenRouterClient,
}));
jest.unstable_mockModule("../src/infrastructure/database/prisma-client.ts", () => ({ prisma }));
jest.unstable_mockModule("../src/infrastructure/langgraph/graph/financeGraph.ts", () => ({
    financeGraph: compileGraph,
}));

describe("Application startup", () => {
    const originalEnv = process.env;
    const originalExitCode = process.exitCode;

    beforeEach(() => {
        jest.resetModules();
        jest.clearAllMocks();
        listen.mockReset().mockResolvedValue("http://127.0.0.1:3000");
        process.env = {
            ...originalEnv,
            TELEGRAM_BOT_TOKEN: "test-token",
            OPENROUTER_API_KEY: "test-api-key",
        };
        delete process.env.PORT;
        delete process.env.HOST;
        process.exitCode = undefined;
    });

    afterEach(() => {
        process.env = originalEnv;
        process.exitCode = originalExitCode;
    });

    async function launchApplication() {
        const application = await import("../src/main.ts");
        await application.startApplication();
    }

    it("exports the compiled graph without starting the services on import", async () => {
        const application = await import("../src/main.ts");

        expect(application.graph).toBeDefined();
        expect(start).not.toHaveBeenCalled();
        expect(listen).not.toHaveBeenCalled();
    });

    it("uses the default address and connects incoming Telegram messages to the graph", async () => {
        await launchApplication();

        expect(listen).toHaveBeenCalledWith({ port: 3000, host: "127.0.0.1" });
        expect(createTelegramClient).toHaveBeenCalledWith("test-token");
        expect(createOpenRouterClient).toHaveBeenCalledWith(expect.objectContaining({
            apiKey: "test-api-key",
            models: expect.arrayContaining([expect.any(String)]),
        }));
        expect(compileGraph).toHaveBeenCalledWith(
            createOpenRouterClient.mock.instances[0],
            expect.objectContaining({ execute: expect.any(Function) }),
            expect.objectContaining({ authenticateTelegramUser: expect.any(Function) }),
            expect.objectContaining({ findAll: expect.any(Function) }),
            expect.objectContaining({ createMany: expect.any(Function) }),
            expect.objectContaining({ execute: expect.any(Function) }),
            expect.objectContaining({ create: expect.any(Function) }),
        );
        expect(start).toHaveBeenCalledTimes(1);
        const [handleMessage] = start.mock.calls[0];
        await handleMessage({ chatId: 123, type: "text", user: "ana", text: "Padaria 15" });

        expect(invoke).toHaveBeenCalledWith({
            chatId: "123",
            username: "ana",
            datetime: expect.any(String),
            messages: [expect.objectContaining({
                chatId: "123",
                user: "ana",
                role: "user",
                content: [{ fileType: "text", mimeType: "text/plain", data: "Padaria 15" }],
            })],
        });
        expect(stop).not.toHaveBeenCalled();
        expect(process.exitCode).toBeUndefined();
    });

    it.each([1, 65535])("uses the configured host and valid port %d", async (port) => {
        process.env.PORT = String(port);
        process.env.HOST = "0.0.0.0";

        await launchApplication();

        expect(listen).toHaveBeenCalledWith({ port, host: "0.0.0.0" });
    });

    it.each(["", "abc", "1.5", "0", "65536", "9007199254740992"])("rejects invalid PORT %j", async (port) => {
        process.env.PORT = port;

        await launchApplication();

        expect(listen).not.toHaveBeenCalled();
        expect(stop).toHaveBeenCalledTimes(1);
        expect(process.exitCode).toBe(1);
    });

    it.each(["", "  "])("rejects an empty HOST %j", async (host) => {
        process.env.HOST = host;

        await launchApplication();

        expect(listen).not.toHaveBeenCalled();
        expect(stop).toHaveBeenCalledTimes(1);
        expect(process.exitCode).toBe(1);
    });

    it("stops Telegram polling and sets a failure exit code when the server fails to listen", async () => {
        listen.mockRejectedValueOnce(new Error("listen failed"));

        await launchApplication();

        expect(listen).toHaveBeenCalledTimes(1);
        expect(stop).toHaveBeenCalledTimes(1);
        expect(process.exitCode).toBe(1);
    });
});
