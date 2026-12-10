import { jest } from "@jest/globals";
import { createSendMembersNode } from "../../../src/infrastructure/langgraph/nodes/sendMembersNode.ts";
import type { GraphState } from "../../../src/infrastructure/langgraph/graph/financeGraph.ts";
import type { MessageSender } from "../../../src/modules/agent/application/out/message-sender.ts";
import type { UserRecord, UserRepository } from "../../../src/modules/agent/application/out/user-repository.ts";
import { Message } from "../../../src/modules/agent/domain/entities/message.ts";

const chatId = "123";
const users: UserRecord[] = [
    { id: 1, name: "Ana", username: "ana", chatId, status: "ATIVO", createdAt: new Date(), updatedAt: new Date() },
    { id: 2, name: "Bia", username: "bia", chatId: "456", status: "ATIVO", createdAt: new Date(), updatedAt: new Date() },
    { id: 3, name: "Caio", username: "caio", chatId: "456", status: "ATIVO", createdAt: new Date(), updatedAt: new Date() },
    { id: 4, name: "Dani", username: "dani", chatId: "789", status: "INATIVO", createdAt: new Date(), updatedAt: new Date() },
];

function createState(membersMessage?: string): GraphState {
    return {
        chatId,
        userId: "1",
        username: "ana",
        isAuthenticated: true,
        messages: [Message.createUserMessage(chatId, "ana")],
        expenses: [],
        membersMessage,
    };
}

describe("sendMembersNode", () => {
    const execute = jest.fn<MessageSender["execute"]>();
    const userRepository = {
        findAll: jest.fn<UserRepository["findAll"]>(),
    } as unknown as UserRepository;

    beforeEach(() => {
        execute.mockReset().mockResolvedValue(undefined);
        userRepository.findAll.mockReset().mockResolvedValue(users);
    });

    it("skips delivery when there is no members message", async () => {
        const result = await createSendMembersNode({ execute }, userRepository)(createState(""));

        expect(result.actionSuccess).toBe(true);
        expect(execute).not.toHaveBeenCalled();
        expect(userRepository.findAll).not.toHaveBeenCalled();
    });

    it("sends the notification as a system message to the chat", async () => {
        const membersMessage = "Ana registrou uma despesa.";
        const result = await createSendMembersNode({ execute }, userRepository)(createState(membersMessage));

        expect(result.actionSuccess).toBe(true);
        expect(execute.mock.calls).toEqual([
            [Message.createSystemMessage("456", [{
                fileType: "text",
                data: membersMessage,
                mimeType: "text/plain",
            }])],
        ]);
    });

    it("records a failed notification delivery", async () => {
        execute.mockRejectedValueOnce(new Error("Telegram failed"));
        const state = createState("Ana registrou uma despesa.");

        const result = await createSendMembersNode({ execute }, userRepository)(state);

        expect(result.actionSuccess).toBe(false);
        expect(result.error).toBe("Opa! Não conseguimos concluir sua solicitação desta vez. Que tal tentar novamente? 😊");
        expect(result.messages?.at(-1)?.content?.[0]?.data).toBe(result.error);
    });
});
