import type { MessageSender } from "../../../modules/agent/application/out/message-sender.ts";
import type { UserRepository } from "../../../modules/agent/application/out/user-repository.ts";
import { Message } from "../../../modules/agent/domain/entities/message.ts";
import type { GraphState } from "../graph/financeGraph.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";

export function createSendMembersNode(
  messageSender: MessageSender,
  userRepository: UserRepository,
) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Running sendMembers node");

    if (!state.membersMessage) {
      return {
        actionSuccess: true,
      };
    }
    try {
      const allUsers = await userRepository.findAll();
      const members = new Set(
        allUsers
          .filter(
            (user) => user.status === "ATIVO" && user.chatId !== state.chatId,
          )
          .map((user) => user.chatId),
      );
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
