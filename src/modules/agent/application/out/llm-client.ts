import { z } from "zod/v4";

export abstract class LlmClient {
  abstract generateResponse<T>(prompt: LLMRequest<T>): Promise<LLMResponse<T>>;
}

export type LLMFileType = "audio" | "image" | "text";
export type ContentType = {
  fileType: LLMFileType;
  data: string;
  mimeType: string;
};

export type LLMRequest<T> = {
  systemPrompt: string;
  content?: ContentType[];
  structuredOutput?: z.ZodType<T>;
};

export type LLMResponse<T> = {
  success: boolean;
  content?: ContentType[];
  structuredOutput?: T | null;
};
