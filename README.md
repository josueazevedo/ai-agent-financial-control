# Controle financeiro com agente de IA

Aplicação de controle de despesas baseada em Telegram e API REST. Um agente
classifica mensagens em linguagem natural, registra gastos, consulta o banco
de dados e responde com análises em português.

As despesas podem ser informadas por texto ou por foto de comprovante. A
aplicação organiza os lançamentos por usuário, categoria e método de pagamento,
com persistência em SQLite via Prisma.

## Funcionalidades

- Registro de uma ou mais despesas por mensagem de texto.
- Extração de dados de fotos de comprovantes.
- Consultas em linguagem natural, com planejamento de até cinco etapas.
- Comparação de gastos por categoria e período.
- Autorização de usuários por `username` do Telegram.
- Histórico de cada execução do agente.
- API REST para usuários, categorias, despesas e históricos.
- Notificação opcional dos demais chats ativos sobre gastos compartilhados.

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Linguagem | TypeScript / Node.js 24 |
| Agente | LangGraph e Zod |
| Modelo de linguagem | LangChain + OpenRouter |
| Mensagens | Telegram Bot API via grammY |
| API HTTP | Fastify |
| Banco de dados | SQLite + Prisma |
| Testes | Jest |
| Distribuição | Docker + GitHub Actions |

## Como o agente funciona

```mermaid
flowchart TD
    Start["Mensagem do Telegram"] --> Security["Verificar usuário"]
    Security -->|Autorizado| Intent["Classificar intenção"]
    Security -->|Não autorizado| Reply["Responder no Telegram"]
    Intent -->|Nova despesa| Expense["Extrair e salvar despesas"]
    Intent -->|Consulta| Plan["Planejar consultas"]
    Intent -->|Intenção desconhecida| Reply
    Expense --> Reply
    Plan --> Query["Executar consultas no SQLite"]
    Query -->|Próxima etapa| Query
    Query -->|Concluído| Analyst["Interpretar resultados"]
    Query -->|Erro| Reply
    Analyst --> Reply
    Reply --> History["Registrar histórico"]
```

O grafo recebe o estado da mensagem, autentica o remetente, identifica a
intenção e escolhe o próximo nó com base no resultado anterior:

1. **Segurança** confirma se o `username` corresponde a um usuário ativo.
2. **Identificação de intenção** distingue registro de despesa, consulta e
   mensagem desconhecida.
3. **Extração de despesas** lê as categorias cadastradas e gera dados
   estruturados para cada lançamento encontrado.
4. **Planejamento de consultas** transforma uma pergunta em um plano SQL
   limitado a consultas `SELECT`.
5. **Execução e análise** lê os resultados do SQLite e gera a resposta em
   português.
6. **Histórico** salva o estado completo da execução.

Os arquivos principais estão em:

- [Grafo](src/infrastructure/langgraph/graph/financeGraph.ts)
- [Nós do grafo](src/infrastructure/langgraph/nodes/)
- [Cliente OpenRouter](src/modules/agent/adapters/out/open-router/open-router-client.ts)
- [Adaptador do Telegram](src/infrastructure/telegram/telegram-client.ts)
- [API HTTP](src/modules/api/adapters/in/http/api-http-adapter.ts)
- [Schema do banco](prisma/schema.prisma)

## Preparação

### Pré-requisitos

- Node.js 24.12.0 ou superior
- npm
- Conta no OpenRouter
- Bot criado no [BotFather](https://core.telegram.org/bots/tutorial)

### Instalação local

```bash
git clone https://github.com/josueazevedo/ai-agent-financial-control.git
cd ai-agent-financial-control
npm ci
cp .env.example .env
```

Configure o arquivo `.env`:

| Variável | Descrição |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Token do bot criado no BotFather. |
| `OPENROUTER_API_KEY` | Chave da API do OpenRouter. |
| `LLM_MODEL` | Modelo com saída estruturada. Para fotos, use suporte a imagens. |
| `DATABASE_URL` | URL SQLite com prefixo `file:`. Padrão: `file:./prisma/dev.db`. |
| `HOST` | Interface da API. O padrão é `0.0.0.0`. |
| `PORT` | Porta da API. O padrão é `3000`. |

Consulte o arquivo [.env.example](.env.example) para começar.

### Inicialização

```bash
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:seed
npm run dev
```

O seed cadastra as categorias padrão de despesas. Em outro terminal, confirme
que a aplicação está disponível:

```bash
curl -fsS http://127.0.0.1:3000/health
```

Resposta esperada:

```json
{"status":"ok"}
```

## Autorização no Telegram

Antes de iniciar uma conversa, cadastre o usuário na API. Informe o
`username` exato do Telegram, sem `@`.

```bash
curl -i -X POST http://127.0.0.1:3000/users \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Pessoa de Teste",
    "username": "seu_usuario",
    "chatId": "pendente",
    "status": "ATIVO"
  }'
```

Ao receber a primeira mensagem, o bot substitui `chatId` pelo identificador do
chat de origem. Usuários inexistentes ou com status `INATIVO` são recusados.

Exemplos de mensagens:

| Mensagem | Resultado |
| --- | --- |
| `Gastei R$ 42,90 no almoço hoje e paguei no Pix.` | Cria o lançamento. |
| Foto de comprovante, com legenda opcional. | Extrai dados e cria lançamentos. |
| `Quanto gastei com alimentação este mês?` | Consulta o período atual. |
| `Compare alimentação deste mês com o passado.` | Compara os períodos. |

## API REST

| Recurso | Operações |
| --- | --- |
| `GET /health` | Estado da aplicação |
| `/users` | Usuários |
| `/categories` | Categorias |
| `/expenses` | Despesas |
| `/execution-histories` | Histórico das execuções |

Todas as coleções permitem listar com `GET` e criar com `POST`. Os registros
individuales estão disponíveis em `/{id}` por `GET`, `PATCH` e `DELETE`.

### Despesas

Os valores são enviados em reais e armazenados internamente em centavos.
`amount` aceita números ou strings com até duas casas decimais.

```bash
curl -i -X POST http://127.0.0.1:3000/expenses \
  -H 'Content-Type: application/json' \
  -d '{
    "userId": 1,
    "categoryId": 1,
    "amount": "15.90",
    "date": "2026-12-12",
    "description": "Almoço",
    "paymentMethod": "PIX"
  }'
```

Métodos de pagamento válidos:

- `NAO_ESPECIFICADA`
- `DINHEIRO`
- `CARTAO_CREDITO`
- `CARTAO_DEBITO`
- `PIX`
- `VALE_REFEICAO`

Mais exemplos estão disponíveis em [docs/api-curls.md](docs/api-curls.md).

> As rotas HTTP não possuem autenticação. Não exponha o serviço diretamente à
> internet sem colocar autenticação, HTTPS e regras de firewall na frente dele.

## LangGraph Studio

O grafo exposto no [manifesto LangGraph](langgraph.json) pode ser iniciado com:

```bash
npm run langgraph:serve
```

Use o endereço exibido pelo CLI para abrir o Studio e visualizar o fluxo de
estado e a execução dos nós.

## Testes e build

```bash
npm test
npm run build
```

Após o build, inicie a versão compilada com:

```bash
npm start
```

## Docker

Para executar a aplicação com Docker:

```bash
docker build -t ai-agent-financial-control .
docker run --name financial-control \
  -p 3000:3000 \
  -e TELEGRAM_BOT_TOKEN='seu_token' \
  -e OPENROUTER_API_KEY='sua_chave' \
  -e LLM_MODEL='nvidia/nemotron-3.5-super-vl:free' \
  -v financial-control-data:/app/data \
  ai-agent-financial-control
```

A imagem executa as migrations na inicialização e usa
`/app/data/dev.db` como banco padrão.

O [Dockerfile](Dockerfile) inclui etapas de build, testes e execução. O
[workflow de CI](.github/workflows/ci.yml) valida o projeto e publica imagens
multiarquitetura no GitHub Container Registry em pushes para `main`.
