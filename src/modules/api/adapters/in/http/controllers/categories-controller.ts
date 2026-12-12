import type { FastifyInstance } from "fastify";
import type {
  CategoryUpdate,
  NewCategory,
} from "../../../../../financial-control/application/out/category-repository.ts";
import type { CategoryUseCases } from "../../../../../financial-control/application/in/category-use-cases.ts";
import { idParamsSchema } from "../id-params-schema.ts";

const categoryProperties = { name: { type: "string", minLength: 1 } };

export class CategoriesController {
  private readonly categories: CategoryUseCases;

  constructor(categories: CategoryUseCases) {
    this.categories = categories;
  }

  register(app: FastifyInstance): void {
    app.get("/categories", async () => this.categories.findAll());

    app.get<{ Params: { id: number } }>(
      "/categories/:id",
      { schema: { params: idParamsSchema } },
      async (request, reply) => {
        const category = await this.categories.findById(request.params.id);
        if (!category)
          return reply
            .code(404)
            .send({ error: "Not Found", message: "Record not found" });
        return category;
      },
    );

    app.post<{ Body: NewCategory }>(
      "/categories",
      {
        schema: {
          body: {
            type: "object",
            required: ["name"],
            properties: categoryProperties,
            additionalProperties: false,
          },
        },
      },
      async (request, reply) => {
        const category = await this.categories.create(request.body);
        return reply
          .code(201)
          .header("location", `/categories/${category.id}`)
          .send(category);
      },
    );

    app.patch<{ Params: { id: number }; Body: CategoryUpdate }>(
      "/categories/:id",
      {
        schema: {
          params: idParamsSchema,
          body: {
            type: "object",
            minProperties: 1,
            properties: categoryProperties,
            additionalProperties: false,
          },
        },
      },
      async (request) =>
        this.categories.update(request.params.id, request.body),
    );

    app.delete<{ Params: { id: number } }>(
      "/categories/:id",
      { schema: { params: idParamsSchema } },
      async (request, reply) => {
        await this.categories.delete(request.params.id);
        return reply.code(204).send();
      },
    );
  }
}
