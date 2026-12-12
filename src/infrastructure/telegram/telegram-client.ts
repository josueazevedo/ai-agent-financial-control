import { Bot } from "grammy";
import { toTelegramHTML } from "md-to-telegram";

export type TelegramTextMessage = {
  chatId: number;
  user: string;
  type: "text";
  text: string;
};

export type TelegramMediaMessage = {
  chatId: number;
  user: string;
  type: "image" | "audio" | "voice";
  fileId: string;
  contentFile: string;
  caption?: string;
};

export type TelegramMessage = TelegramTextMessage | TelegramMediaMessage;

export type TelegramMessageHandler = (
  message: TelegramMessage,
) => void | Promise<void>;

export class TelegramClient {
  private readonly bot: Bot;
  private readonly token: string;
  private onMessage: TelegramMessageHandler | undefined;

  constructor(token: string) {
    if (!token.trim()) {
      throw new Error("Telegram bot token is required");
    }

    this.token = token;
    this.bot = new Bot(token);
    this.bot.on("message:text", async (context) => {
      await this.handleMessage({
        chatId: context.chat.id,
        user: context.from?.username ?? "",
        type: "text",
        text: context.message.text,
      });
    });
    this.bot.on("message:photo", async (context) => {
      const photo = context.message.photo.at(-1);
      if (!photo) {
        throw new Error("Telegram photo message has no photo sizes");
      }

      await this.handleMessage({
        chatId: context.chat.id,
        user: context.from?.username ?? "",
        type: "image",
        fileId: photo.file_id,
        contentFile: await this.downloadFile(photo.file_id),
        caption: context.message.caption,
      });
    });
    this.bot.on("message:audio", async (context) => {
      await this.handleMessage({
        chatId: context.chat.id,
        user: context.from?.username ?? "",
        type: "audio",
        fileId: context.message.audio.file_id,
        contentFile: await this.downloadFile(context.message.audio.file_id),
        caption: context.message.caption,
      });
    });
    this.bot.on("message:voice", async (context) => {
      await this.handleMessage({
        chatId: context.chat.id,
        user: context.from?.username ?? "",
        type: "voice",
        fileId: context.message.voice.file_id,
        contentFile: await this.downloadFile(context.message.voice.file_id),
        caption: context.message.caption,
      });
    });
  }

  public start(onMessage: TelegramMessageHandler): Promise<void> {
    this.onMessage = onMessage;
    return this.bot.start({ allowed_updates: ["message"] });
  }

  public stop(): Promise<void> {
    return this.bot.stop();
  }

  public async sendMessage(chatId: number, text: string): Promise<void> {
    const { text: telegramHtml } = toTelegramHTML(text.replace(/\$/g, "\\$"), {
      math: "raw",
    });
    await this.bot.api.sendMessage(chatId, telegramHtml, {
      parse_mode: "HTML",
    });
  }

  private async handleMessage(message: TelegramMessage): Promise<void> {
    if (!this.onMessage) {
      throw new Error("Telegram message handler has not been configured");
    }

    await this.onMessage(message);
  }

  private async downloadFile(fileId: string): Promise<string> {
    const file = await this.bot.api.getFile(fileId);
    if (!file.file_path) {
      throw new Error("Telegram did not provide a file path");
    }

    const pathSegments = file.file_path.split("/");
    if (
      pathSegments.some(
        (segment) => !segment || segment === "." || segment === "..",
      )
    ) {
      throw new Error("Telegram provided an invalid file path");
    }

    const path = pathSegments.map(encodeURIComponent).join("/");
    const response = await fetch(
      `https://api.telegram.org/file/bot${encodeURIComponent(this.token)}/${path}`,
      { redirect: "error" },
    );
    if (!response.ok) {
      throw new Error(
        `Telegram file download failed with HTTP ${response.status}`,
      );
    }

    return Buffer.from(await response.arrayBuffer()).toString("base64");
  }
}
