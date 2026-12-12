import type { FastifyInstance } from "fastify";

export class HealthController {
  register(app: FastifyInstance): void {
    app.get("/health", async () => ({ status: "ok" }));
  }
}
