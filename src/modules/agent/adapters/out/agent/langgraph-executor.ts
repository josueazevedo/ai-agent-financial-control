import type { financeGraph } from "../../../../../infrastructure/langgraph/graph/financeGraph.ts";
import { AgentExecutor } from "../../../application/out/agent-executor.ts";
import type { Message } from "../../../domain/entities/message.ts";

export class LanggraphExecutor extends AgentExecutor {
    public graph: ReturnType<typeof financeGraph>;

    constructor(graph: ReturnType<typeof financeGraph>) {
        super();
        this.graph = graph;
    }
    
    execute<T>(message: Message, schema: T): Promise<void> {
        console.log("Executing message:", message);
        console.log("With schema:", schema);
        return Promise.resolve();
    }
}