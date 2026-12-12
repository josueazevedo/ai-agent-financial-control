import type { ExecutionHistoryUseCases } from "../../../modules/financial-control/application/in/execution-history-use-cases.ts";
import type { GraphState } from "../graph/financeGraph.ts";

export function createRegisterHistoryNode(
  executionHistoryUseCases: ExecutionHistoryUseCases,
) {
  return async (state: GraphState): Promise<Partial<GraphState>> => {
    console.log("Running registerHistory node");

    const userId = state.isAuthenticated ? Number(state.userId) : null;
    if (userId !== null && (!Number.isSafeInteger(userId) || userId < 1)) {
      throw new Error("Authenticated execution has an invalid user ID");
    }

    const serializedState = JSON.stringify(state);
    if (serializedState === undefined) {
      throw new Error("Execution state could not be serialized");
    }

    await executionHistoryUseCases.create({ userId, state: serializedState });
    return {};
  };
}
