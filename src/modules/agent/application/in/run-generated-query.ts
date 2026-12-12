import type { SqlQueryParameter } from "../out/query-executor.ts";

export abstract class RunGeneratedQuery {
  abstract execute(
    sql: string,
    parameters: SqlQueryParameter[],
  ): Promise<Record<string, unknown>[]>;
}
