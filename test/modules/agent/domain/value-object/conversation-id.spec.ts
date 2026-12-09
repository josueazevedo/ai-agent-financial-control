import { ConversationId } from "../../../../../src/modules/agent/domain/value-object/conversation-id.ts";

describe("ConversationId", () => {
    it("constructs an ID with the provided value", () => {
        const conversationId = new ConversationId("conversation-123", "user-123");

        expect(conversationId.value).toBe("conversation-123");
    });

    it("creates an ID with the provided value", () => {
        const conversationId = ConversationId.create("conversation-456", "user-456");

        expect(conversationId).toBeInstanceOf(ConversationId);
        expect(conversationId.value).toBe("conversation-456");
    });

    it("initializes an ID with a generated UUID v7 value", () => {
        const conversationId = ConversationId.initialize("user-789");

        expect(conversationId).toBeInstanceOf(ConversationId);
        expect(conversationId.value).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        expect(ConversationId.initialize("user-789").value).not.toBe(conversationId.value);
    });
});
