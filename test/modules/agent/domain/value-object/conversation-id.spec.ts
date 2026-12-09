import { ConversationId } from "../../../../../src/modules/agent/domain/value-object/conversation-id.ts";

jest.mock("uuid", () => ({
    v7: () => "018f47a2-3b4c-7d5e-8f90-123456789abc",
}));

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
        expect(conversationId.value).toBe("018f47a2-3b4c-7d5e-8f90-123456789abc");
    });
});