import type { GraphState } from "../graph/financeGraph.ts";
import type { UserUseCases } from "../../../modules/financial-control/application/in/user-use-cases.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";

export function createSecurityNode(userUseCases: UserUseCases) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Running security node");
    const input = state.messages.at(-1)!;

    const stop = stopGraphExecution(
      state,
      "Você não tem permissão para acessar este recurso.",
    );

    const user = await userUseCases.authenticateTelegramUser(
      input.user,
      input.chatId,
    );

    if (!user) {
      return {
        ...stop,
        isAuthenticated: false,
      };
    }
    return {
      isAuthenticated: true,
      username: input.user,
      userId: String(user.id),
      displayName: user.name,
    };
  };
}
