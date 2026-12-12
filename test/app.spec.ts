import { createApp } from "../src/app.ts";
import type { ApiUseCases } from "../src/modules/api/adapters/in/http/api-http-adapter.ts";

const emptyCrud = {
    findAll: async () => [],
    findById: async () => null,
    create: async (record: unknown) => record,
    update: async (_id: number, record: unknown) => record,
    delete: async () => {},
};
const records = {
    users: emptyCrud,
    categories: emptyCrud,
    expenses: emptyCrud,
    executionHistories: emptyCrud,
} as unknown as ApiUseCases;

describe("API", () => {
    let app: ReturnType<typeof createApp>;

    beforeEach(() => {
        app = createApp(records);
        app.log.level = "silent";
    });

    afterEach(() => app.close());

    it("returns the health status", async () => {
        const response = await app.inject({ method: "GET", url: "/health" });

        expect(response.statusCode).toBe(200);
        expect(response.json()).toEqual({ status: "ok" });
    });

    it("returns 404 for an unknown route", async () => {
        const response = await app.inject({ method: "GET", url: "/unknown" });

        expect(response.statusCode).toBe(404);
    });
});
