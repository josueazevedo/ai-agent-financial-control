import Fastify from "fastify";
import { ApiHttpAdapter, type ApiUseCases } from "./modules/api/adapters/in/http/api-http-adapter.ts";
import {
    ApplicationConflictError,
    ApplicationNotFoundError,
} from "./modules/financial-control/application/errors.ts";

export function createApp(useCases: ApiUseCases) {
    const app = Fastify({ logger: true });

    app.setErrorHandler((error, request, reply) => {
        const knownError = error as Error & { statusCode?: number; validation?: unknown };
        let statusCode = knownError.statusCode ?? 500;
        if (error instanceof RangeError || knownError.validation) statusCode = 400;
        if (error instanceof ApplicationNotFoundError) statusCode = 404;
        if (error instanceof ApplicationConflictError) statusCode = 409;
        if (statusCode >= 500) request.log.error(error);
        const errorName = statusCode === 400
            ? "Bad Request"
            : statusCode === 404
                ? "Not Found"
                : statusCode === 409
                    ? "Conflict"
                    : "Internal Server Error";
        const message = statusCode >= 500
            ? "Internal Server Error"
            : statusCode === 409
                ? "The record conflicts with existing data"
                : knownError.message;
        return reply.code(statusCode).send({ error: errorName, message });
    });

    new ApiHttpAdapter(useCases).register(app);

    return app;
}
