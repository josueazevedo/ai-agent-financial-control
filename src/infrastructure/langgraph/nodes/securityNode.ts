import type { GraphState } from "../graph/financeGraph.ts";
import type { UserRepository } from "../../../modules/agent/application/out/user-repository.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";

export function createSecurityNode(userRepository: UserRepository) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Running security node");
    const input = state.messages.at(-1)!;

    const stop = stopGraphExecution(
      state,
      "Você não tem permissão para acessar este recurso.",
    );

    const user = await userRepository.findByUsername(input.user);

    if (!user || user.status !== "ATIVO") {
      return {
        ...stop,
        isAuthenticated: false,
      };
    }
    await userRepository.updateChatId(user.id, input.chatId);
    return {
      isAuthenticated: true,
      username: input.user,
      userId: String(user.id),
      displayName: user.name,
    };
  };
}
