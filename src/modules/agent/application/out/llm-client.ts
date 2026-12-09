import { z } from "zod/v4";

export abstract class LlmClient {
  abstract generateResponse<T>(prompt: LLMRequest<T>): Promise<LLMResponse<T>>;
}

export type LLMFileType = "audio" | "image";

export type LLMRequest<T> = {
  systemPrompt: string;
  userPrompt: string;
  fileType?: LLMFileType;
  contentFile?: string;
  mineType?: string;
  structuredOutput?: z.ZodType<T>;
};

export type LLMResponse<T> = {
  success: boolean;
  text: string;
  fileType?: LLMFileType;
  contentFile?: string;
  mineType?: string;
  structuredOutput?: T;
};
