import type { Message } from "../../domain/entities/message.ts";

export abstract class ProcessMessage {
    abstract execute(message: Message): Promise<void>;
}