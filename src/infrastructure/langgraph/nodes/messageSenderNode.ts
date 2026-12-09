import type { MessageSender } from "../../../modules/agent/application/out/message-sender.ts";
import type { GraphState } from "../graph/financeGraph.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";

export function createMessageSenderNode(messageSender: MessageSender) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    try {
      const input = state.messages.at(-1)!;
      await messageSender.execute(input!);
      return {
        actionSuccess: true,
      };
    } catch (error) {
      return stopGraphExecution(state);
    }
  };
}
