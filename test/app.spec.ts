import { createApp } from "../src/app.ts";

describe("API", () => {
    let app: ReturnType<typeof createApp>;

    beforeEach(() => {
        app = createApp();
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
