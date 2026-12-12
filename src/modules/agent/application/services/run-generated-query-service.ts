import { RunGeneratedQuery } from "../in/run-generated-query.ts";
import type {
  QueryExecutor,
  SqlQueryParameter,
} from "../out/query-executor.ts";

export class RunGeneratedQueryService extends RunGeneratedQuery {
  private readonly queryExecutor: QueryExecutor;

  constructor(queryExecutor: QueryExecutor) {
    super();
    this.queryExecutor = queryExecutor;
  }

  execute(
    sql: string,
    parameters: SqlQueryParameter[],
  ): Promise<Record<string, unknown>[]> {
    return this.queryExecutor.execute(sql, parameters);
  }
}
