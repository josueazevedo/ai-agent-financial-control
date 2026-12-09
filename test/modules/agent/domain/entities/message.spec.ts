import { Message } from "../../../../../src/modules/agent/domain/entities/message.ts";

describe("Message", () => {
    const content = [
        { fileType: "text", mimeType: "text/plain", data: "Nota fiscal" },
        { fileType: "image", mimeType: "image/jpeg", data: "AQID" },
    ] as const;

    it("preserves the chat, user and content when creating a user message", () => {
        const message = Message.createUserMessage("123", "ana", [...content]);

        expect(message).toEqual({
            chatId: "123",
            user: "ana",
            role: "user",
            content,
        });
    });

    it("creates an assistant message for the requested chat", () => {
        const message = Message.createAssistantMessage("123", [...content]);

        expect(message).toEqual({
            chatId: "123",
            user: "assistant",
            role: "assistant",
            content,
        });
    });

    it("creates a system message for the requested chat", () => {
        const message = Message.createSystemMessage("456", [...content]);

        expect(message).toEqual({
            chatId: "456",
            user: "system",
            role: "system",
            content,
        });
    });

    it.each([
        { role: "user", create: () => Message.createUserMessage(undefined, "ana") },
        { role: "assistant", create: () => Message.createAssistantMessage() },
        { role: "system", create: () => Message.createSystemMessage() },
    ])("generates a UUID v7 and empty content for a $role message with defaults", ({ create }) => {
        const message = create();

        expect(message.chatId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        expect(message.content).toEqual([]);
    });
});
