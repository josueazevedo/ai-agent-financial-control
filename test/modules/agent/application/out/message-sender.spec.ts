import { MessageSender } from "../../../../../src/modules/agent/application/out/message-sender.ts";
import { Message } from "../../../../../src/modules/agent/domain/entities/message.ts";

class TestMessageSender extends MessageSender {
    public sent: Message | undefined;

    public async execute(message: Message): Promise<void> {
        this.sent = message;
    }
}

describe("MessageSender", () => {
    it("allows implementations of MessageSender", async () => {
        const sender = new TestMessageSender();
        const message = Message.createAssistantMessage("Resposta");

        await sender.execute(message);

        expect(sender.sent).toBe(message);
    });
});
