import { jest } from "@jest/globals";
import type { financeGraph } from "../../../../../../src/infrastructure/langgraph/graph/financeGraph.ts";
import { LanggraphExecutor } from "../../../../../../src/modules/agent/adapters/out/agent/langgraph-executor.ts";
import { Message } from "../../../../../../src/modules/agent/domain/entities/message.ts";

type FinanceGraph = ReturnType<typeof financeGraph>;

describe("LanggraphExecutor", () => {
    const message = Message.createUserMessage("123", "ana", [
        { fileType: "text", data: "Mercado 25" },
    ]);
    const invoke = jest.fn<(input: Parameters<FinanceGraph["invoke"]>[0]) => Promise<void>>();
    const executor = new LanggraphExecutor({ invoke } as unknown as FinanceGraph);

    beforeEach(() => {
        invoke.mockReset().mockResolvedValue(undefined);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it("invokes the graph with the message, chat ID and current date", async () => {
        jest.useFakeTimers({ now: new Date(2026, 5, 15, 12) });
        await expect(executor.execute(message)).resolves.toBeUndefined();
        expect(invoke).toHaveBeenCalledWith({
            chatId: "123",
            username: "ana",
            messages: [message],
            datetime: "Mon Jun 15 2026",
        });
    });

    it("propagates graph execution errors", async () => {
        const failure = new Error("graph failed");
        invoke.mockRejectedValueOnce(failure);

        await expect(executor.execute(message)).rejects.toBe(failure);
    });
});
