import {
  Message,
  type ContentType,
} from "../../../modules/agent/domain/entities/message.ts";
import type { GraphState } from "../graph/financeGraph.ts";

export function stopGraphExecution(
  state: GraphState,
  error: string = "Opa! Não conseguimos concluir sua solicitação desta vez. Que tal tentar novamente? 😊",
): Partial<GraphState> {
  const messageContent: ContentType = {
    fileType: "text",
    data: error,
    mimeType: "text/plain",
  };
  const assistanteMessage = Message.createAssistantMessage(state.chatId, [
    messageContent,
  ]);
  return {
    messages: [...state.messages, assistanteMessage],
    error,
    actionSuccess: false,
  };
}
