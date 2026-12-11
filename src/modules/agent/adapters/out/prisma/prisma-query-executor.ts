import { Prisma, type PrismaClient } from "../../../../../generated/prisma/client.ts";
import {
  QueryExecutor,
  type SqlQueryParameter,
} from "../../../application/out/query-executor.ts";

function toParameterizedSelect(
  sql: string,
  parameters: SqlQueryParameter[],
) {
  let statement = sql.trim();
  if (statement.endsWith(";")) {
    statement = statement.slice(0, -1).trimEnd();
  }

  // shortcut: CTEs starting with WITH are rejected; add parser support if generated queries need CTEs.
  if (!/^SELECT\b/i.test(statement)) {
    throw new Error("Only SELECT queries are allowed");
  }

  const fragments: string[] = [];
  let fragmentStart = 0;
  let placeholders = 0;
  let quote: string | undefined;
  let inLineComment = false;
  let inBlockComment = false;

  for (let index = 0; index < statement.length; index += 1) {
    const character = statement[index];
    const nextCharacter = statement[index + 1];

    if (inLineComment) {
      if (character === "\n") inLineComment = false;
      continue;
    }

    if (inBlockComment) {
      if (character === "*" && nextCharacter === "/") {
        inBlockComment = false;
        index += 1;
      }
      continue;
    }

    if (quote) {
      if (character === quote) {
        if (nextCharacter === quote) {
          index += 1;
        } else {
          quote = undefined;
        }
      }
      continue;
    }

    if (character === "-" && nextCharacter === "-") {
      inLineComment = true;
      index += 1;
    } else if (character === "/" && nextCharacter === "*") {
      inBlockComment = true;
      index += 1;
    } else if (character === "'" || character === '"' || character === "`") {
      quote = character;
    } else if (character === "[") {
      quote = "]";
    } else if (character === ";") {
      throw new Error("Multiple SQL statements are not allowed");
    } else if (character === "?") {
      if (nextCharacter && /\d/.test(nextCharacter)) {
        throw new Error("Use unnumbered SQL parameter placeholders");
      }
      fragments.push(statement.slice(fragmentStart, index));
      fragmentStart = index + 1;
      placeholders += 1;
    }
  }

  if (quote || inBlockComment) {
    throw new Error("SQL query contains an unterminated quote or comment");
  }

  if (placeholders !== parameters.length) {
    throw new Error("SQL placeholder count does not match its parameters");
  }

  fragments.push(statement.slice(fragmentStart));
  return Prisma.sql(
    fragments as unknown as TemplateStringsArray,
    ...parameters,
  );
}

function toJsonSafe(value: unknown): unknown {
  if (typeof value === "bigint") {
    const number = Number(value);
    return Number.isSafeInteger(number) ? number : value.toString();
  }

  if (Array.isArray(value)) {
    return value.map(toJsonSafe);
  }

  if (value !== null && typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return value;

    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, toJsonSafe(item)]),
    );
  }

  return value;
}

export class PrismaQueryExecutor extends QueryExecutor {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    super();
    this.prisma = prisma;
  }

  async execute(
    sql: string,
    parameters: SqlQueryParameter[],
  ): Promise<Record<string, unknown>[]> {
    const rows = await this.prisma.$queryRaw<Record<string, unknown>[]>(
      toParameterizedSelect(sql, parameters),
    );

    return rows.map((row) => toJsonSafe(row) as Record<string, unknown>);
  }
}
