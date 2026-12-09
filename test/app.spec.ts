import { createApp } from "../src/app.ts";

describe("API", () => {
    it("returns the health status", async () => {
        const app = createApp();
        try {
            const address = await app.listen({ host: "127.0.0.1", port: 0 });
            const response = await fetch(`${address}/health`);

            expect(response.status).toBe(200);
            await expect(response.json()).resolves.toEqual({ status: "ok" });
        } finally {
            await app.close();
        }
    });

    it("returns 404 for an unknown route", async () => {
        const app = createApp();
        try {
            const address = await app.listen({ host: "127.0.0.1", port: 0 });
            const response = await fetch(`${address}/unknown`);

            expect(response.status).toBe(404);
        } finally {
            await app.close();
        }
    });
});
