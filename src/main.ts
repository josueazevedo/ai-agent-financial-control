import { createApp } from "./app.ts";
import { PrismaCategoryRepository } from "./modules/agent/adapters/out/prisma/prisma-category-repository.ts";
import { TelegramClient } from "./infrastructure/telegram/telegram-client.ts";
import { TelegramPollingAdapter } from "./modules/agent/adapters/in/telegram/TelegramPollingAdapter.ts";
import { LanggraphExecutor } from "./modules/agent/adapters/out/agent/langgraph-executor.ts";
import { financeGraph } from "./infrastructure/langgraph/graph/financeGraph.ts";
import { ProcessMessageService } from "./modules/agent/application/services/process-message-service.ts";
import { OpenRouterClient } from "./modules/agent/adapters/out/open-router/open-router-client.ts";
import { config } from "./infrastructure/llm-client/config.ts";
import { TelegramSendMessage } from "./modules/agent/adapters/out/telegram/telegram-send-message.ts";
import { prisma } from "./infrastructure/database/prisma-client.ts";
import { PrismaExpenseRepository } from "./modules/agent/adapters/out/prisma/prisma-expense-repository.ts";
import { PrismaUserRepository } from "./modules/agent/adapters/out/prisma/prisma-user-repository.ts";
import { PrismaQueryExecutor } from "./modules/agent/adapters/out/prisma/prisma-query-executor.ts";
import { PrismaExecutionHistoryRepository } from "./modules/agent/adapters/out/prisma/prisma-execution-history-repository.ts";

const userRepository = new PrismaUserRepository(prisma);
const categoryRepository = new PrismaCategoryRepository(prisma);
const expenseRepository = new PrismaExpenseRepository(prisma);
const queryExecutor = new PrismaQueryExecutor(prisma);
const historyRepository = new PrismaExecutionHistoryRepository(prisma);
const telegramClient = new TelegramClient(process.env.TELEGRAM_BOT_TOKEN!);
const openRouterClient = new OpenRouterClient(config);
const messageSender = new TelegramSendMessage(telegramClient);
export const graph = financeGraph(
  openRouterClient,
  messageSender,
  userRepository,
  categoryRepository,
  expenseRepository,
  queryExecutor,
  historyRepository,
);
const langgraphExecutor = new LanggraphExecutor(graph);
const processMessageService = new ProcessMessageService(langgraphExecutor);

export async function startApplication(): Promise<void> {
  const telegramPollingAdapter = new TelegramPollingAdapter(
    telegramClient,
    processMessageService,
  );
  telegramPollingAdapter.start();

  const app = createApp();
  try {
    const portValue = process.env.PORT ?? "3000";
    if (!/^\d+$/.test(portValue)) {
      throw new Error("PORT must be an integer between 1 and 65535");
    }

    const port = Number(portValue);
    if (!Number.isSafeInteger(port) || port < 1 || port > 65535) {
      throw new Error("PORT must be an integer between 1 and 65535");
    }

    const host = process.env.HOST ?? "127.0.0.1";
    if (!host.trim()) {
      throw new Error("HOST must not be empty");
    }

    await app.listen({ port, host });
  } catch (error) {
    telegramClient.stop();
    app.log.error(error);
    process.exitCode = 1;
  }
}

if (import.meta.main) {
  await startApplication();
}
