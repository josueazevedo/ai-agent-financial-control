export type SqlQueryParameter = string | number | boolean | null;

export abstract class QueryExecutor {
  abstract execute(
    sql: string,
    parameters: SqlQueryParameter[],
  ): Promise<Record<string, unknown>[]>;
}
