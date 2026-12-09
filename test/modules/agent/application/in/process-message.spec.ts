import { ProcessMessage } from "../../../../../src/modules/agent/application/in/process-message.ts";
import { Message } from "../../../../../src/modules/agent/domain/entities/message.ts";

class TestProcessMessage extends ProcessMessage {
    public received: Message | undefined;

    public async execute(message: Message): Promise<void> {
        this.received = message;
    }
}

describe("ProcessMessage", () => {
    it("allows implementations of ProcessMessage", async () => {
        const useCase = new TestProcessMessage();
        const message = Message.createUserMessage("Pergunta");

        await useCase.execute(message);

        expect(useCase.received).toBe(message);
    });

});
