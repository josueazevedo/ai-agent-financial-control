import { jest } from "@jest/globals";
import type { PrismaClient } from "../../../../../../src/generated/prisma/client.ts";
import { PrismaExecutionHistoryRepository } from "../../../../../../src/modules/financial-control/adapters/out/prisma/prisma-execution-history-repository.ts";

describe("PrismaExecutionHistoryRepository", () => {
    const create = jest.fn<() => Promise<unknown>>();
    const repository = new PrismaExecutionHistoryRepository({
        executionHistory: { create },
    } as unknown as PrismaClient);
    const history = { userId: 7, state: '{"intent":"data_query"}' };
    const record = { ...history, id: 1, createdAt: new Date(), updatedAt: new Date() };

    beforeEach(() => {
        create.mockReset().mockResolvedValue(record);
    });

    it("persists the provided history record", async () => {
        await expect(repository.create(history)).resolves.toEqual(record);

        expect(create).toHaveBeenCalledWith({ data: history });
    });

    it("propagates database errors", async () => {
        const error = new Error("database unavailable");
        create.mockRejectedValueOnce(error);

        await expect(repository.create(history)).rejects.toBe(error);
    });
});
