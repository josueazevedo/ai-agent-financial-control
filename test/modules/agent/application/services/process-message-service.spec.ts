import { jest } from "@jest/globals";
import type { AgentExecutor } from "../../../../../src/modules/agent/application/out/agent-executor.ts";
import { ProcessMessageService } from "../../../../../src/modules/agent/application/services/process-message-service.ts";
import { Message } from "../../../../../src/modules/agent/domain/entities/message.ts";

describe("ProcessMessageService", () => {
    const message = Message.createUserMessage("123", "ana", [
        { fileType: "text", data: "Saldo?" },
    ]);

    it("forwards the incoming message to the agent", async () => {
        const execute = jest.fn<AgentExecutor["execute"]>().mockResolvedValue(undefined);
        const service = new ProcessMessageService({ execute });

        await expect(service.execute(message)).resolves.toBeUndefined();
        expect(execute).toHaveBeenCalledTimes(1);
        expect(execute.mock.calls[0][0]).toBe(message);
    });

    it("propagates the agent's failure to the caller", async () => {
        const failure = new Error("agent failed");
        const execute = jest.fn<AgentExecutor["execute"]>().mockRejectedValue(failure);
        const service = new ProcessMessageService({ execute });

        await expect(service.execute(message)).rejects.toBe(failure);
    });
});
