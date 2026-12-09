import { ChatOpenAI } from "@langchain/openai";
import {
  LlmClient,
  type LLMRequest,
  type LLMResponse,
} from "../../../application/out/llm-client.ts";
import type { ModelConfig } from "../../../../../infrastructure/llm-client/config.ts";
import {
  createAgent,
  HumanMessage,
  providerStrategy,
  SystemMessage,
} from "langchain";

export class OpenRouterClient extends LlmClient {
  private llmClient: ChatOpenAI;
  private modelConfig: ModelConfig;

  constructor(modelConfig: ModelConfig) {
    super();
    this.modelConfig = modelConfig;
    this.llmClient = new ChatOpenAI({
      apiKey: this.modelConfig.apiKey,
      modelName: this.modelConfig.models.at(0),
      temperature: this.modelConfig.temperature,
      configuration: {
        baseURL: "https://openrouter.ai/api/v1",
        defaultHeaders: {
          "HTTP-Referer": this.modelConfig.httpReferer,
          "X-Title": this.modelConfig.xTitle,
        },
      },
      modelKwargs: {
        models: this.modelConfig.models,
        provider: this.modelConfig.provider,
      },
    });
  }

  async generateResponse<T>(prompt: LLMRequest<T>): Promise<LLMResponse<T>> {
    try {
      const agent = createAgent({
        model: this.llmClient,
        tools: [],
        ...(prompt.structuredOutput
          ? { responseFormat: providerStrategy(prompt.structuredOutput) }
          : {}),
      });
      const messages = [
        new SystemMessage(prompt.systemPrompt),
        new HumanMessage(prompt.userPrompt),
      ];
      const response = await agent.invoke({ messages });
      const lastMessage = response.messages[response.messages.length - 1];

      return {
        success: true,
        text: lastMessage.text,
      };
    } catch (error) {
      console.error("Error generating response:", error);
      return {
        success: false,
        text: "Tivemos um problema ao processar, por favor tente novamente.",
      };
    }

    return {
      success: true,
      text: "response text",
    };
  }
}
