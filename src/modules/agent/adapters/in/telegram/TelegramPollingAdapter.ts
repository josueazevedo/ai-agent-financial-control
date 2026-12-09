import type {
  TelegramClient,
  TelegramMessage,
} from "../../../../../infrastructure/telegram/telegram-client.ts";
import type { ProcessMessage } from "../../../../agent/application/in/process-message.ts";
import { Message, type ContentType } from "../../../domain/entities/message.ts";

export class TelegramPollingAdapter {
  private client: TelegramClient;
  private processMessage: ProcessMessage;

  constructor(client: TelegramClient, processMessage: ProcessMessage) {
    this.client = client;
    this.processMessage = processMessage;
  }

  public async start(): Promise<void> {
    await this.client.start(async (telegramMessage) => {
      const content: ContentType[] = this.createContent(telegramMessage);
      const message = Message.createUserMessage(
        String(telegramMessage.chatId),
        telegramMessage.user,
        content,
      );

      await this.processMessage.execute(message);
    });
  }

  createContent(telegramMessage: TelegramMessage): ContentType[] {
    if (telegramMessage.type === "image") {
      const content: ContentType[] = [
        {
          data: telegramMessage.contentFile,
          fileType: "image",
          mimeType: "image/jpg",
        },
      ];
      if (telegramMessage.type === "image" && telegramMessage.caption) {
        content.push({
          data: `Texto complementar a imagem: ${telegramMessage.caption}`,
          fileType: "text",
          mimeType: "text/plain",
        });
      }
      return content;
    }
    return [
      {
        data: telegramMessage.type === "text" ? telegramMessage.text : "",
        fileType: "text",
        mimeType: "text/plain",
      },
    ];
  }
}
