import type { Message } from "../../domain/entities/message.ts";

export abstract class AgentExecutor {
  abstract execute(message: Message): Promise<void>;
}
