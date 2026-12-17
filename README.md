# AI Agent Financial Control

Projeto de estudo sobre **agentes de IA com LangGraph e TypeScript**. Desenvolvi um assistente no Telegram que registra despesas a partir de mensagens ou fotos de comprovantes e responde a perguntas em linguagem natural sobre gastos armazenados em SQLite.

Usei o controle de despesas para estudar como ligar as decisões de um modelo de linguagem às operações de uma aplicação. Na prática, trabalhei com roteamento por intenção, extração de dados com saída estruturada e planejamento de consultas em que um resultado pode alimentar a etapa seguinte.

## Demonstração

| O que enviar ao bot | O que o fluxo faz |
| --- | --- |
| “Gastei R$ 42,90 no almoço hoje e paguei no Pix.” | Extrai o valor, a data, a descrição, a categoria e o método de pagamento. Salva a despesa e envia uma confirmação no Telegram. |
| Uma foto de um comprovante, com legenda opcional. | Encaminha a imagem ao modelo para extrair os dados do lançamento. |
| “Quanto foi gasto com alimentação este mês?” | Planeja a consulta por categoria e período, lê os dados do SQLite e responde com base no resultado. |
| “Compare os gastos com alimentação deste mês com os do mês passado.” | Pode desdobrar o pedido em consultas para os dois períodos e reunir os resultados em uma resposta. |

## Como o agente funciona

Cada mensagem recebida por *long polling* no Telegram inicia uma execução do grafo. O `StateGraph` usa um esquema Zod para descrever o estado compartilhado, que reúne a identificação do remetente, a intenção, as despesas extraídas, o plano de consulta e os resultados obtidos. As arestas condicionais escolhem o próximo nó a partir desse estado. [Implementação do grafo](src/infrastructure/langgraph/graph/financeGraph.ts) · [Graph API do LangGraph](https://docs.langchain.com/oss/javascript/langgraph/graph-api)

```mermaid
flowchart TD
    Start["Mensagem do Telegram"] --> Access["Validar usuário ativo"]
    Access -->|Autorizado| Intent["Classificar intenção"]
    Access -->|Acesso recusado| Reply["Responder no Telegram"]
    Intent -->|Registro de despesa| Expense["Extrair e registrar despesas"]
    Intent -->|Consulta de gastos| Plan["Planejar consultas"]
    Intent -->|Intenção desconhecida| Reply
    Expense --> Reply
    Plan --> Query["Gerar SQL e consultar o SQLite"]
    Plan -->|Falha no planejamento| Reply
    Query -->|Próxima consulta| Query
    Query -->|Plano concluído| Analyze["Interpretar resultados"]
    Query -->|Falha na consulta| Reply
    Analyze --> Reply
    Reply -->|Com aviso aos membros| Notify["Notificar outros chats ativos"]
    Reply -->|Sem aviso| History["Salvar histórico da execução"]
    Notify --> History
```

### Registro de despesas

O nó `extractExpense` carrega as categorias cadastradas e pede ao modelo uma saída estruturada com os dados de uma ou mais despesas. A aplicação vincula os lançamentos ao usuário identificado no início do fluxo e usa o serviço de despesas para gravá-los. Se a extração gerar um aviso aos membros, o grafo pode enviá-lo aos demais chats ativos após responder ao remetente.

### Consulta de gastos

O `queryPlanner` transforma a pergunta em um plano de até cinco consultas. A cada passo, o `queryRunner` fornece ao modelo os resultados já disponíveis e recebe uma instrução SQL com seus parâmetros. O adaptador Prisma aceita uma única instrução `SELECT` e confere se a quantidade de parâmetros corresponde aos marcadores da consulta. Ao concluir o plano, o `financialAnalyst` usa os resultados para gerar a resposta em português.

### Acesso e histórico

Antes da primeira chamada ao modelo, o bot verifica se o `username` do remetente corresponde a um usuário ativo. O plano de consulta abrange a base compartilhada por padrão e inclui filtros por pessoa quando o pedido indica alguém. Ao encerrar o fluxo, `registerHistory` salva o estado serializado da execução, que pode incluir mensagens, fotos e resultados de consultas. Uma recusa de acesso gera histórico com `userId` nulo.

## Arquitetura e tecnologias

O projeto segue a arquitetura hexagonal. Telegram e HTTP entram por adaptadores distintos. Os serviços financeiros dependem de portas de repositório, e os nós do grafo recebem os casos de uso e as portas para o modelo, a execução de consultas e o envio de mensagens. A composição dessas dependências acontece no [ponto de entrada da aplicação](src/main.ts).

| Parte | Implementação | Onde explorar |
| --- | --- | --- |
| Orquestração | LangGraph define os nós, o estado e as transições. | [Grafo, nós e prompts](src/infrastructure/langgraph/) |
| Modelo de linguagem | LangChain usa `ChatOpenAI` com a API do OpenRouter. Classificação, extração, planejamento e geração de SQL usam saídas estruturadas descritas com Zod. | [Adaptador OpenRouter](src/modules/agent/adapters/out/open-router/open-router-client.ts) |
| Entrada e saída de mensagens | grammY recebe atualizações do Telegram. As respostas são convertidas para HTML antes do envio pelo bot. | [Cliente Telegram](src/infrastructure/telegram/telegram-client.ts) |
| Regras de negócio | Serviços de aplicação implementam os casos de uso de usuários, categorias, despesas e histórico. | [Módulo financeiro](src/modules/financial-control/) |
| Persistência | Prisma com SQLite armazena os registros e executa as consultas do agente. | [Schema do banco](prisma/schema.prisma) |
| API | Fastify oferece rotas para administrar os registros financeiros e consultar o histórico. | [Módulo HTTP](src/modules/api/) |

Os valores das despesas são armazenados em centavos inteiros. Na API, `amount` representa o valor em reais, aceita até duas casas decimais e é retornado como string com duas casas.

## Executar localmente

Use **Node.js 24.12.0 ou superior** e npm. Para testar o bot, crie um bot de desenvolvimento com o BotFather e uma chave de API no OpenRouter. [Criar um bot no Telegram](https://core.telegram.org/bots/tutorial#obtain-your-bot-token) · [Guia do OpenRouter](https://openrouter.ai/docs/quickstart)

### 1. Instalar as dependências

```bash
git clone https://github.com/josueazevedo/ai-agent-financial-control.git
cd ai-agent-financial-control
npm ci
cp .env.example .env
```

### 2. Configurar o ambiente

Edite o `.env` a partir do [arquivo de exemplo](.env.example). Mantenha os tokens nesse arquivo local e use dados fictícios na demonstração. As rotas HTTP estão disponíveis sem autenticação, e o histórico pode conter conteúdo das mensagens.

| Variável | Valor para a execução local |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Token do bot criado no BotFather. |
| `OPENROUTER_API_KEY` | Chave de API do OpenRouter. |
| `LLM_MODEL` | ID de um modelo com suporte a saídas estruturadas. Para a demonstração com comprovantes, escolha um modelo que também aceite imagens. |
| `HOST` | Defina `127.0.0.1` para limitar a API à sua máquina. O padrão da aplicação é `0.0.0.0`. |
| `PORT` | `3000` por padrão. |
| `DATABASE_URL` | Opcional. Deixe em branco para usar `file:./prisma/dev.db` ou informe outra URL `file:`. |

Consulte quais modelos aceitam respostas por JSON Schema na [documentação de saídas estruturadas do OpenRouter](https://openrouter.ai/docs/guides/features/structured-outputs).

> Atualmente, uso este projeto no meu dia a dia para controlar despesas, dentro da cota gratuita do OpenRouter.

### 3. Preparar o banco e iniciar a aplicação

```bash
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:seed
npm run dev
```

As migrations criam as tabelas, e o seed cadastra as 16 categorias usadas no registro de despesas. O comando de desenvolvimento carrega o `.env`, inicia a API e coloca o bot em escuta.

Em outro terminal, verifique a API.

```bash
curl -fsS http://127.0.0.1:3000/health
```

```json
{"status":"ok"}
```

### 4. Autorizar uma conta e testar o bot

Na primeira execução, cadastre um usuário ativo com o nome de usuário exato da sua conta do Telegram, sem o `@`. Substitua `seu_usuario` no exemplo. O campo `chatId` é obrigatório no cadastro e pode começar com `pendente` neste teste com uma conta. O bot atualiza esse valor ao receber uma mensagem autorizada.

```bash
curl -i -X POST http://127.0.0.1:3000/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Pessoa de Teste","username":"seu_usuario","chatId":"pendente","status":"ATIVO"}'
```

Abra uma conversa privada com o bot. Envie primeiro uma mensagem de registro e, depois da confirmação, uma pergunta sobre o gasto. Você pode usar as mensagens da [demonstração](#demonstração). Para inspecionar a despesa e os estados registrados, consulte a API.

```bash
curl -fsS http://127.0.0.1:3000/expenses
curl -fsS http://127.0.0.1:3000/execution-histories
```

### Inspecionar o grafo no LangSmith Studio

O projeto expõe o grafo `ai-financial-control` no manifesto da CLI do LangGraph. Com o banco preparado e a chave `LANGSMITH_API_KEY` configurada no `.env`, execute o script abaixo e abra a URL do Studio exibida no terminal. [Manifesto do grafo](langgraph.json) · [Configuração do servidor local do LangGraph](https://docs.langchain.com/oss/javascript/langgraph/local-server)

```bash
npm run langgraph:serve
```

## API REST

| Rota | Recurso | Campos de criação |
| --- | --- | --- |
| `GET /health` | Estado da API | — |
| `/users` | Usuários | `name`, `chatId`, `username` e `status`. Os dois últimos são opcionais na API. |
| `/categories` | Categorias | `name` |
| `/expenses` | Despesas | `userId`, `categoryId`, `amount`, `date`, `description` e `paymentMethod` |
| `/execution-histories` | Históricos do grafo | `userId` e `state`. O identificador do usuário aceita `null`. |

As quatro coleções aceitam `GET` para listar e `POST` para criar. Acrescente `/{id}` ao caminho da coleção para ler, atualizar ou excluir um registro com `GET`, `PATCH` ou `DELETE`. A criação retorna `201 Created` com o cabeçalho `Location`.

Os métodos de pagamento aceitos em `paymentMethod` são `NAO_ESPECIFICADA`, `DINHEIRO`, `CARTAO_CREDITO`, `CARTAO_DEBITO`, `PIX` e `VALE_REFEICAO`. Para testar as operações localmente, exporte `BASE_URL=http://127.0.0.1:3000` no terminal. [Exemplos de chamadas com curl](docs/api-curls.md)

## Testes, build e distribuição

A suíte Jest exercita os caminhos de registro e consulta no grafo, os adaptadores de integração, os repositórios e os contratos HTTP.

```bash
npm test
npm run build
```

Com o servidor de desenvolvimento encerrado, inicie a versão compilada com `npm start`.

O Dockerfile tem estágios para compilação, testes e execução. A imagem aplica as migrations na inicialização e usa `/app/data/dev.db` como banco padrão. O workflow do GitHub Actions configura a compilação da imagem em pull requests e a publicação no GHCR, para AMD64 e ARM64, em pushes para `main`. [Dockerfile](Dockerfile) · [Workflow de CI](.github/workflows/ci.yml)
