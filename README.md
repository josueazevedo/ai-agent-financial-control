# AI Agent Financial Control

Base em Node.js e TypeScript para um assistente com arquitetura hexagonal e uma API Fastify.

## Integração com Telegram

Crie um bot com o [BotFather](https://core.telegram.org/bots#how-do-i-create-a-bot) e configure `TELEGRAM_BOT_TOKEN` no ambiente. Não compartilhe o token nem versione o arquivo `.env`.

O cliente recebe mensagens de texto, fotos, arquivos de áudio e mensagens de voz por long polling e permite enviar respostas de texto. Ele é reutilizável e não é iniciado automaticamente por `src/main.ts`. Por exemplo, em um ponto de entrada TypeScript:

```ts
import { TelegramClient } from "./infrastructure/telegram/telegram-client.ts";

const token = process.env.TELEGRAM_BOT_TOKEN;
if (!token) {
    throw new Error("TELEGRAM_BOT_TOKEN não configurado");
}

const client = new TelegramClient(token);
await client.start(async (message) => {
    await client.sendMessage(message.chatId, "Teste");
});
```

O handler recebe `type: "text"` e `text` para texto. Para mídias, recebe `type` (`"image"`, `"audio"` ou `"voice"`), `fileId`, `contentFile` (uma string em base64, sem prefixo de data URL) e a legenda opcional (`caption`); para fotos, o ID corresponde à maior versão enviada pelo Telegram. O download acontece antes de chamar o handler e está sujeito ao limite da API do Telegram (20 MB). O cliente não interpreta imagens nem transcreve áudio. Fotos enviadas como documentos não são processadas.

Para carregar um arquivo `.env` com Node.js, use `node --env-file=.env <ponto-de-entrada.ts>`. `start()` permanece em execução até `stop()` ser chamado; erros do processamento ou da API são propagados. O long polling desativa qualquer webhook configurado no mesmo bot. Outros tipos de mensagem não são processados.

## Executar localmente

Use Node.js 24.12 ou superior.

```bash
npm ci
cp .env.example .env
npm run dev
```

A execução com `npm run dev` ou `npm start` carrega automaticamente o arquivo `.env` na raiz do projeto, se existir. Variáveis já definidas no ambiente têm prioridade sobre as do arquivo.

A API escuta em `127.0.0.1:3000` por padrão. Configure as variáveis de ambiente `HOST` e `PORT` para alterar o endereço e a porta; por exemplo, `HOST=0.0.0.0 npm run dev` disponibiliza a API em outras interfaces de rede.

```bash
curl http://127.0.0.1:3000/health
```

O endpoint retorna `{"status":"ok"}`. Por enquanto, a API não expõe processamento de mensagens.

```bash
npm test
npm run build
npm start
```

## Arquitetura

| Caminho | Responsabilidade |
| --- | --- |
| `src/app.ts` | Configura a aplicação Fastify e suas rotas. |
| `src/main.ts` | Lê a configuração e inicia o servidor HTTP. |
| `src/modules/agent/` | Contém as portas, os serviços, o domínio e os adaptadores do agente. |
| `src/infrastructure/telegram/` | Implementa o cliente Telegram. |

O caso de uso recebe a implementação da porta por injeção de dependência.

[API de grafos do LangGraph](https://docs.langchain.com/oss/javascript/langgraph/graph-api) · [Esquemas de estado, entrada e saída](https://docs.langchain.com/oss/javascript/langgraph/graph-api-state) · [Integração ChatOpenAI](https://docs.langchain.com/oss/javascript/integrations/chat/openai)
