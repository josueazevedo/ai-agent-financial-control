import { HumanMessage, type ContentBlock } from "langchain";
import type { financeGraph } from "../../../../../infrastructure/langgraph/graph/financeGraph.ts";
import { AgentExecutor } from "../../../application/out/agent-executor.ts";
import type { Message } from "../../../domain/entities/message.ts";

export class LanggraphExecutor extends AgentExecutor {
  public graph: ReturnType<typeof financeGraph>;

  constructor(graph: ReturnType<typeof financeGraph>) {
    super();
    this.graph = graph;
  }

  async execute<T>(message: Message): Promise<void> {
    await this.graph.invoke({
      chatId: message.chatId,
      username: message.user,
      messages: [message],
      datetime: new Date().toDateString(),
    });
  }
}
