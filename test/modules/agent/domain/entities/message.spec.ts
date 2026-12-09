import { Message } from "../../../../../src/modules/agent/domain/entities/message.ts";

describe("Message", () => {
    it("constructs a message with the provided content and role", () => {
        const message = new Message("", "system");

        expect(message.content).toBe("");
        expect(message.role).toBe("system");
        expect(message.contentType).toBe("text");
    });

    it("creates a text user message with the provided content", () => {
        const message = Message.createUserMessage("User content");

        expect(message.content).toBe("User content");
        expect(message.role).toBe("user");
        expect(message.contentType).toBe("text");
    });

    it("creates an assistant message with the provided content", () => {
        const message = Message.createAssistantMessage("Assistant content", "image");

        expect(message.content).toBe("Assistant content");
        expect(message.role).toBe("assistant");
        expect(message.contentType).toBe("image");
    });

    it("creates a system message with the provided content", () => {
        const message = Message.createSystemMessage("System content", "audio");

        expect(message.content).toBe("System content");
        expect(message.role).toBe("system");
        expect(message.contentType).toBe("audio");
    });

    it("constructs a message with a custom content type", () => {
        const message = new Message("Message content", "user", "audio");

        expect(message.content).toBe("Message content");
        expect(message.role).toBe("user");
        expect(message.contentType).toBe("audio");
    });
});
