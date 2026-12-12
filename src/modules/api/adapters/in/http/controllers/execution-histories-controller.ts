import type { FastifyInstance } from "fastify";
import type {
  ExecutionHistoryUpdate,
  NewExecutionHistory,
} from "../../../../../financial-control/application/out/execution-history-repository.ts";
import type { ExecutionHistoryUseCases } from "../../../../../financial-control/application/in/execution-history-use-cases.ts";
import { idParamsSchema } from "../id-params-schema.ts";

const historyProperties = {
  userId: { type: ["integer", "null"], minimum: 1 },
  state: { type: "string", minLength: 1 },
};

export class ExecutionHistoriesController {
  private readonly histories: ExecutionHistoryUseCases;

  constructor(histories: ExecutionHistoryUseCases) {
    this.histories = histories;
  }

  register(app: FastifyInstance): void {
    app.get("/execution-histories", async () => this.histories.findAll());

    app.get<{ Params: { id: number } }>(
      "/execution-histories/:id",
      { schema: { params: idParamsSchema } },
      async (request, reply) => {
        const history = await this.histories.findById(request.params.id);
        if (!history)
          return reply
            .code(404)
            .send({ error: "Not Found", message: "Record not found" });
        return history;
      },
    );

    app.post<{ Body: NewExecutionHistory }>(
      "/execution-histories",
      {
        schema: {
          body: {
            type: "object",
            required: ["userId", "state"],
            properties: historyProperties,
            additionalProperties: false,
          },
        },
      },
      async (request, reply) => {
        const history = await this.histories.create(request.body);
        return reply
          .code(201)
          .header("location", `/execution-histories/${history.id}`)
          .send(history);
      },
    );

    app.patch<{ Params: { id: number }; Body: ExecutionHistoryUpdate }>(
      "/execution-histories/:id",
      {
        schema: {
          params: idParamsSchema,
          body: {
            type: "object",
            minProperties: 1,
            properties: historyProperties,
            additionalProperties: false,
          },
        },
      },
      async (request) => this.histories.update(request.params.id, request.body),
    );

    app.delete<{ Params: { id: number } }>(
      "/execution-histories/:id",
      { schema: { params: idParamsSchema } },
      async (request, reply) => {
        await this.histories.delete(request.params.id);
        return reply.code(204).send();
      },
    );
  }
}
