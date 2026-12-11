import { jest } from "@jest/globals";
import type { PrismaClient } from "../../../../../../src/generated/prisma/client.ts";
import { PrismaQueryExecutor } from "../../../../../../src/modules/agent/adapters/out/prisma/prisma-query-executor.ts";

describe("PrismaQueryExecutor", () => {
    const queryRaw = jest.fn<() => Promise<Record<string, unknown>[]>>();
    const executor = new PrismaQueryExecutor({ $queryRaw: queryRaw } as unknown as PrismaClient);

    beforeEach(() => {
        queryRaw.mockReset().mockResolvedValue([]);
    });

    it("executes a parameterized SELECT and strips its trailing semicolon", async () => {
        await executor.execute(" SELECT amount FROM expenses WHERE userId = ?; ", [7]);

        expect(queryRaw).toHaveBeenCalledTimes(1);
        expect(queryRaw).toHaveBeenCalledWith(expect.objectContaining({
            sql: "SELECT amount FROM expenses WHERE userId = ?",
            values: [7],
        }));
    });

    it("does not count placeholders inside quoted values or SQL comments", async () => {
        await executor.execute(
            "SELECT 'O''Brien ?' AS name, ? AS value /* ? */ -- ?\n",
            ["safe"],
        );

        expect(queryRaw).toHaveBeenCalledWith(expect.objectContaining({
            values: ["safe"],
        }));
    });

    it.each([
        ["UPDATE expenses SET amount = 1", [], "Only SELECT queries are allowed"],
        ["WITH expenses AS (SELECT 1) SELECT * FROM expenses", [], "Only SELECT queries are allowed"],
        ["SELECT 1; DELETE FROM expenses", [], "Multiple SQL statements are not allowed"],
        ["SELECT ?1", [1], "Use unnumbered SQL parameter placeholders"],
        ["SELECT ?", [], "SQL placeholder count does not match its parameters"],
        ["SELECT 'unterminated", [], "SQL query contains an unterminated quote or comment"],
        ["SELECT 1 /* unterminated", [], "SQL query contains an unterminated quote or comment"],
    ])("rejects unsafe or malformed SQL: %s", async (sql, parameters, error) => {
        await expect(executor.execute(sql as string, parameters as (string | number | boolean | null)[]))
            .rejects.toThrow(error as string);
        expect(queryRaw).not.toHaveBeenCalled();
    });

    it("converts safe bigints recursively and preserves objects with custom prototypes", async () => {
        const date = new Date("2026-12-12T00:00:00.000Z");
        const row = {
            safe: 42n,
            unsafe: 9007199254740992n,
            nested: [{ id: 3n }],
            date,
        };
        queryRaw.mockResolvedValueOnce([row]);

        await expect(executor.execute("SELECT result", [])).resolves.toEqual([{
            safe: 42,
            unsafe: "9007199254740992",
            nested: [{ id: 3 }],
            date,
        }]);
    });
});
