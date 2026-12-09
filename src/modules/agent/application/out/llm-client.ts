import { z } from "zod/v4";
import type { Message } from "../../domain/entities/message.ts";

export abstract class LlmClient {
  abstract generateResponse<T>(prompt: LLMRequest<T>): Promise<LLMResponse<T>>;
}

export type LLMFileType = "audio" | "image" | "text";

export type LLMRequest<T> = {
  systemPrompt: string;
  message: Message;
  structuredOutput?: z.ZodType<T>;
};

export type LLMResponse<T> = {
  success: boolean;
  message?: Message;
  structuredOutput?: T | null;
};
