import type { Message } from "../../domain/entities/message.ts";

export abstract class AgentExecutor {
    abstract execute<T>(message: Message, schema: T): Promise<void>;
}