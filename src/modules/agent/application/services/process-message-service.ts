import type { Message } from "../../domain/entities/message.ts";
import { ProcessMessage } from "../in/process-message.ts";
import type { AgentExecutor } from "../out/agent-executor.ts";

export class ProcessMessageService extends ProcessMessage {
    private agent: AgentExecutor;

    constructor(agent: AgentExecutor) {
        super();
        this.agent = agent;
    }

    execute(message: Message): Promise<void> {
        return this.agent.execute(message, {});
    }

}