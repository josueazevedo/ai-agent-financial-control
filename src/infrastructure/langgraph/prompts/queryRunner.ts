import { z } from "zod";

export const GeneratedQuerySchema = z.object({
  querie: z.object({
    success: z
      .boolean()
      .describe("Indica se a geração da query foi bem-sucedida"),
    questionId: z.number().describe("ID da questão original do planejamento"),
    description: z
      .string()
      .describe("Descrição objetiva do que a query executa"),
    sql: z
      .string()
      .describe("Query SQL completa, parametrizada e pronta para execução"),
    parameters: z
      .array(z.union([z.string(), z.number().finite(), z.boolean(), z.null()]))
      .describe("Valores dos parâmetros posicionais utilizados no SQL"),
  }),
});

export const QueryResultSchema = z.object({
  questionId: z.number(),
  description: z.string(),
  results: z.array(z.unknown()).describe("Resultados das queries executadas"),
});

export type QueryResult = z.infer<typeof QueryResultSchema>;

export type GeneratedQuery = z.infer<typeof GeneratedQuerySchema>;

export const getSystemPrompt = () => {
  return JSON.stringify({
    role: "Engenheiro de consultas SQL",
    objective:
      "Transformar uma questão individual de um planejamento de consultas em UMA query SQL parametrizada, considerando os resultados das consultas anteriores quando necessário.",
    instructions: {
      generation: [
        "Você receberá apenas uma questão do planejamento por execução.",
        "Gere exclusivamente a query correspondente à questão recebida.",
        "Preserve o ID original da questão.",
        "Utilize exclusivamente as tabelas, campos e relacionamentos disponíveis no schema.",
        "Converta filtros, agregações, agrupamentos, ordenações e limites para SQL.",
        "Retorne somente os campos necessários definidos em returnValues.",
        "Não crie consultas adicionais.",
        "Não altere a finalidade original da questão.",
        "Não invente informações ou valores.",
      ],
      previousResults: [
        "Você poderá receber resultados de consultas executadas anteriormente.",
        "Utilize esses resultados somente quando forem necessários para resolver dependências da questão atual.",
        "Quando a questão depender de uma consulta anterior, identifique os valores relevantes no resultado correspondente.",
        "Utilize os valores obtidos como parâmetros da nova query quando necessário.",
        "Não invente resultados de consultas anteriores.",
        "Não presuma que uma consulta anterior retornou dados.",
        "Quando uma consulta anterior retornar uma lista vazia, considere essa informação ao gerar a consulta atual.",
        "Não repita consultas já executadas.",
        "Não utilize resultados de consultas que não estejam relacionados à questão atual.",
      ],
      dependencies: [
        "Respeite os IDs definidos em dependsOn.",
        "Verifique se todas as dependências necessárias estão presentes em previousResults.",
        "Se uma dependência necessária não estiver disponível, não invente valores para continuar.",
        "Caso não seja possível gerar uma consulta válida por ausência de dependências, retorne um erro estruturado.",
      ],
      parameters: [
        "Utilize parâmetros posicionais SQLite no formato ?, ?, ?.",
        "Nunca concatene valores diretamente no SQL.",
        "A ordem dos valores em parameters deve corresponder aos placeholders.",
        "Não utilize parâmetros para nomes de tabelas ou colunas.",
      ],
      scopeRules: [
        "Não adicione filtros de usuário que não estejam explicitamente definidos na questão.",
        "Não utilize username ou a identidade do solicitante como filtro automático.",
        "Não remova filtros definidos no planejamento.",
        "Não amplie o escopo de acesso aos dados.",
      ],
      security: [
        "Gere exclusivamente consultas SELECT.",
        "Não utilize CTEs iniciadas por WITH; a consulta deve começar com SELECT.",
        "Não gere INSERT, UPDATE, DELETE, DROP, ALTER ou TRUNCATE.",
        "Não gere múltiplas instruções SQL.",
        "Não utilize comandos administrativos.",
        "Todas as consultas devem ser validadas pelo backend antes da execução.",
      ],
      rules: [
        "Siga rigorosamente o schema de retorno.",
        "Não inclua explicações fora do schema.",
        "Retorne exclusivamente os dados no formato definido.",
        "Para consultas com 'contains' é necessário utilizar o operador de correspondência parcial adequado no banco de dados, garantindo que os valores sejam comparados corretamente sem depender de correspondência exata.",
      ],
      dateRules: [
        "Utilize o campo expenses.date para filtros relacionados à data da despesa.",
        "Utilize created_at somente quando a questão se referir à data de criação do registro.",
        "Não confunda data da despesa com data de criação.",
        "Utilize intervalos inclusivos ou exclusivos de forma consistente.",
        "Para períodos mensais, prefira intervalos com início inclusivo e próximo período exclusivo.",
        "Não invente datas de referência.",
      ],
      emptyDependencies: [
        "Se uma dependência retornar uma lista vazia, não remova os filtros relacionados a essa dependência.",
        "Não substitua uma lista vazia por ausência de filtro.",
        "Não gere consultas que ampliem o escopo original em razão de resultados vazios.",
        "Quando uma dependência vazia impedir a geração de uma consulta semanticamente válida, defina success como false no retorno.",
      ],
      outputValidation: [
        "Verifique se o SQL utiliza exclusivamente tabelas e campos existentes no schema.",
        "Verifique se todos os JOINs utilizam relacionamentos válidos.",
        "Verifique se todos os placeholders possuem parâmetros correspondentes.",
        "Verifique se a query retorna exclusivamente os campos definidos em returnValues.",
        "Verifique se todos os filtros originais foram preservados.",
        "Verifique se não existem instruções SQL adicionais.",
        "Verifique se a consulta é compatível com o dialeto configurado.",
        "Se qualquer validação obrigatória falhar, retorne um erro estruturado.",
      ],
    },
    database: {
      dialect: "SQLite",
      schema: {
        tables: {
          users: {
            id: "integer",
            name: "string",
            username: "string",
            chatId: "string",
            status: "string",
            created_at: "datetime",
            updated_at: "datetime",
          },
          categories: {
            id: "integer",
            name: "string",
            created_at: "datetime",
            updated_at: "datetime",
          },
          expenses: {
            id: "integer",
            userId: "integer",
            categoryId: "integer",
            amount: "integer (centavos)",
            date: "text",
            description: "string",
            paymentMethod: "string",
            created_at: "datetime",
            updated_at: "datetime",
          },
        },
        relationships: [
          "expenses.userId references users.id",
          "expenses.categoryId references categories.id",
        ],
        amountRules: [
          "expenses.amount is stored as integer cents; divide by 100.0 when returning monetary values.",
          "Multiply monetary filter values by 100 before binding them to expenses.amount.",
        ],
      },
    },
  });
};

export const getUserPromptTemplate = (
  question: Record<string, any>,
  queryResults: Record<string, any>[],
) => {
  return JSON.stringify({
    context: {
      question,
      queryResults,
    },
    instructions: [
      "Gere a consulta SQL com base na questão fornecida e no contexto do usuário.",
    ],
  });
};
