import type { FastifyInstance } from "fastify";
import type {
  NewUser,
  UserUpdate,
} from "../../../../../financial-control/application/out/user-repository.ts";
import type { UserUseCases } from "../../../../../financial-control/application/in/user-use-cases.ts";
import { idParamsSchema } from "../id-params-schema.ts";

const userProperties = {
  name: { type: "string", minLength: 1 },
  username: { type: ["string", "null"], minLength: 1 },
  chatId: { type: "string", minLength: 1 },
  status: { type: "string", enum: ["ATIVO", "INATIVO"] },
};

export class UsersController {
  private readonly users: UserUseCases;

  constructor(users: UserUseCases) {
    this.users = users;
  }

  register(app: FastifyInstance): void {
    app.get("/users", async () => this.users.findAll());

    app.get<{ Params: { id: number } }>(
      "/users/:id",
      { schema: { params: idParamsSchema } },
      async (request, reply) => {
        const user = await this.users.findById(request.params.id);
        if (!user) return reply.code(404).send({ error: "Not Found", message: "Record not found" });
        return user;
      },
    );

    app.post<{ Body: NewUser }>(
      "/users",
      {
        schema: {
          body: {
            type: "object",
            required: ["name", "chatId"],
            properties: userProperties,
            additionalProperties: false,
          },
        },
      },
      async (request, reply) => {
        const user = await this.users.create(request.body);
        return reply.code(201).header("location", `/users/${user.id}`).send(user);
      },
    );

    app.patch<{ Params: { id: number }; Body: UserUpdate }>(
      "/users/:id",
      {
        schema: {
          params: idParamsSchema,
          body: { type: "object", minProperties: 1, properties: userProperties, additionalProperties: false },
        },
      },
      async (request) => this.users.update(request.params.id, request.body),
    );

    app.delete<{ Params: { id: number } }>(
      "/users/:id",
      { schema: { params: idParamsSchema } },
      async (request, reply) => {
        await this.users.delete(request.params.id);
        return reply.code(204).send();
      },
    );
  }
}
