import { ChatOpenAI } from "@langchain/openai";
import {
  LlmClient,
  type LLMRequest,
  type LLMResponse,
} from "../../../application/out/llm-client.ts";
import type { ModelConfig } from "../../../../../infrastructure/llm-client/config.ts";
import {
  BaseMessage,
  createAgent,
  HumanMessage,
  providerStrategy,
  SystemMessage,
  type ContentBlock,
} from "langchain";
import { Message, type ContentType } from "../../../domain/entities/message.ts";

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
        // modalities: ["text", "image"],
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
        this.createUserMessage(prompt),
      ];
      const { messages: responseMessages, structuredResponse } =
        (await agent.invoke({
          messages,
        })) as { messages: BaseMessage[]; structuredResponse?: T | null };

      const lastMessage = responseMessages[responseMessages.length - 1];

      if (!lastMessage) {
        throw new Error("O agente não retornou uma mensagem.");
      }

      return this.processResponse<T>(
        prompt.message.chatId ?? null,
        lastMessage,
        structuredResponse || null,
      );
    } catch (error) {
      console.error("Error generating response:", error);
      return {
        success: false,
        message: Message.createAssistantMessage(prompt.message.chatId ?? null, [
          {
            fileType: "text",
            data: "Tivemos um problema ao processar, por favor tente novamente.",
            mimeType: "text/plain",
          },
        ]),
      };
    }
  }

  createUserMessage<T>(prompt: LLMRequest<T>): HumanMessage {
    const content: ContentBlock[] = [];

    prompt.message.content?.forEach((item) => {
      if (item.fileType === "text") {
        content.push({
          type: "text",
          text: item.data,
        });
      }

      if (item.fileType === "image") {
        content.push({
          type: "image_url",
          image_url: {
            url: `data:${item.mimeType};base64,${item.data}`,
          },
        });
      }

      if (item.fileType === "audio") {
        content.push({
          type: "input_audio",
          input_audio: {
            data: item.data,
            format: item.mimeType?.includes("wav") ? "wav" : "mp3",
          },
        });
      }
    });

    return new HumanMessage({
      content,
    });
  }

  processResponse<T>(
    chatId: string | null,
    message: BaseMessage,
    structuredOutput?: T | null,
  ): LLMResponse<T> {
    const blocks = message.contentBlocks || [];
    const content: ContentType[] = [];
    blocks.forEach((block) => {
      if (block.type === "text") {
        content.push({
          fileType: "text",
          data: block.text,
          mimeType: "text/plain",
        });
      }

      if (block.type === "image") {
        content.push({
          fileType: "image",
          data:
            (block.data instanceof Buffer
              ? block.data.toString("base64")
              : String(block.data)) ?? "",
          mimeType: block.mimeType ?? "image/png",
        });
      }
    });

    const messageAi = Message.createAssistantMessage(chatId, content);

    return {
      success: true,
      message: messageAi,
      structuredOutput: structuredOutput,
    };
  }
}
