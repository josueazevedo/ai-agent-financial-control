import type { MessageSender } from "../../../modules/agent/application/out/message-sender.ts";
import type { UserUseCases } from "../../../modules/financial-control/application/in/user-use-cases.ts";
import { Message } from "../../../modules/agent/domain/entities/message.ts";
import type { GraphState } from "../graph/financeGraph.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";

export function createSendMembersNode(
  messageSender: MessageSender,
  userUseCases: UserUseCases,
) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Running sendMembers node");

    if (!state.membersMessage) {
      return {
        actionSuccess: true,
      };
    }
    try {
      const members = await userUseCases.activeChatIds(state.chatId);
      for (const member of members) {
        const message = Message.createSystemMessage(member, [
          {
            fileType: "text",
            data: state.membersMessage ?? "",
            mimeType: "text/plain",
          },
        ]);
        await messageSender.execute(message);
      }
      return {
        actionSuccess: true,
      };
    } catch (error) {
      return stopGraphExecution(state);
    }
  };
}
