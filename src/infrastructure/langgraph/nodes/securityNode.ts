import type { GraphState } from "../graph/financeGraph.ts";
import { stopGraphExecution } from "../helpers/stopGraphExecution.ts";

export function createSecurityNode() {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    const input = state.messages.at(-1)!;

    const stop = stopGraphExecution(
      state,
      "Você não tem permissão para acessar este recurso.",
    );

    if (!input.user.includes("josueazevedo")) {
      console.log(`User is not authenticated: ${input.user}`);
      return {
        ...stop,
        isAuthenticated: false,
      };
    }
    console.log(`User is authenticated: ${input.user}`);
    return {
      isAuthenticated: true,
      username: input.user,
    };
  };
}
