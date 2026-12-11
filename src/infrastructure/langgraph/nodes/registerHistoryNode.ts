import type { ExecutionHistoryRepository } from "../../../modules/agent/application/out/execution-history-repository.ts";
import type { GraphState } from "../graph/financeGraph.ts";

export function createRegisterHistoryNode(
  historyRepository: ExecutionHistoryRepository,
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

    await historyRepository.create({ userId, state: serializedState });
    return {};
  };
}
