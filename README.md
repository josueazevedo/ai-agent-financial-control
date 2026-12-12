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
O `Containerfile` define `HOST=0.0.0.0` para permitir que a plataforma de deploy acesse o servidor.

```bash
curl http://127.0.0.1:3000/health
```

O endpoint retorna `{"status":"ok"}`. Por enquanto, a API não expõe processamento de mensagens.

## API REST

As rotas abaixo não exigem autenticação. Todas as coleções aceitam `GET` para listar e `POST` para criar; os recursos individuais aceitam `GET /{id}`, `PATCH /{id}` e `DELETE /{id}`.
Os exemplos `curl` para todas as chamadas estão em [docs/api-curls.md](docs/api-curls.md).

| Recurso               | Caminho                | Campos de criação                                                        |
| --------------------- | ---------------------- | ------------------------------------------------------------------------ |
| Usuários              | `/users`               | `name`, `chatId`, `username?`, `status?`                                 |
| Categorias            | `/categories`          | `name`                                                                   |
| Despesas              | `/expenses`            | `userId`, `categoryId`, `amount`, `date`, `description`, `paymentMethod` |
| Histórico de execução | `/execution-histories` | `userId` (pode ser `null`), `state`                                      |

`PATCH` recebe ao menos um campo editável do recurso. `amount` usa o valor decimal em reais, aceita até duas casas decimais e é retornado como string com duas casas para preservar a precisão. Os métodos de pagamento válidos são `NAO_ESPECIFICADA`, `DINHEIRO`, `CARTAO_CREDITO`, `CARTAO_DEBITO`, `PIX` e `VALE_REFEICAO`. IDs inexistentes retornam `404`; conflitos de unicidade e integridade referencial retornam `409`.

## Banco de dados

O Prisma está configurado para usar SQLite em `prisma/dev.db`. `DATABASE_URL` pode ser ajustada no `.env`; o exemplo já aponta para esse arquivo. O schema contém `users`, `categories`, `expenses` e `execution_histories`, com status e métodos de pagamento enumerados e relações entre tabelas. A coluna `expenses.amount` armazena centavos como inteiro para manter a precisão; os contratos recebem o valor decimal com até duas casas.

Os casos de uso e portas de saída do financeiro ficam em `src/modules/financial-control`; a API e o agente chamam esses casos de uso, que acessam os repositórios. As rotas HTTP ficam isoladas em `src/modules/api`. `username` é opcional e único; `chatId` não é único, e a busca por chat retorna todos os usuários associados, permitindo conversas compartilhadas. O client fica disponível em `src/infrastructure/database/prisma-client.ts`.

Use `npm run prisma:migrate -- --name init` para criar e aplicar a migration inicial e `npm run prisma:seed` para popular as oito categorias com os IDs usados pela extração. `npm run dev`, `npm run build` e `npm test` geram o Prisma Client automaticamente. O LangGraph orquestra os prompts e chama casos de uso para autenticação, leitura de categorias, persistência de despesas e histórico. Nas consultas financeiras, o LLM gera SQL parametrizado dinamicamente; o caso de uso encaminha SQL e parâmetros ao adapter Prisma, que restringe a execução a consultas `SELECT`.

```bash
npm test
npm run build
npm start
```

## Arquitetura

| Caminho                          | Responsabilidade                                                   |
| -------------------------------- | ------------------------------------------------------------------ |
| `src/app.ts`                     | Cria a aplicação Fastify e configura o tratamento de erros.        |
| `src/main.ts`                    | Lê a configuração e inicia o servidor HTTP.                        |
| `src/modules/api/`               | Adapters HTTP de entrada para `/health` e a API REST.              |
| `src/modules/financial-control/` | Casos de uso, portas de saída, domínio financeiro e adapters Prisma. |
| `src/modules/agent/`             | Casos de uso do agente, domínio e adapters de LLM, Telegram e consultas. |
| `src/infrastructure/langgraph/` | Orquestração LangGraph, nós e prompts do fluxo do agente.            |
| `src/infrastructure/telegram/`   | Implementa o cliente Telegram.                                     |

Os adapters de entrada chamam os casos de uso. A composição em `src/main.ts` injeta as implementações das portas de saída nos serviços de aplicação.

[API de grafos do LangGraph](https://docs.langchain.com/oss/javascript/langgraph/graph-api) · [Esquemas de estado, entrada e saída](https://docs.langchain.com/oss/javascript/langgraph/graph-api-state) · [Integração ChatOpenAI](https://docs.langchain.com/oss/javascript/integrations/chat/openai)

pm2 start npm --name "ci-frontend" -- run dev -- --host 0.0.0.0

pm2 start ./dist/main.js --name ci-backend
