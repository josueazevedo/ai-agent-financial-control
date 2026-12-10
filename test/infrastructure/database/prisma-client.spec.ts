import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

describe("Prisma SQLite client", () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;
  let directory: string | undefined;
  let databasePath: string;
  let prisma: typeof import("../../../src/infrastructure/database/prisma-client.ts").prisma | undefined;

  beforeAll(async () => {
    directory = mkdtempSync(join(tmpdir(), "financial-control-prisma-"));
    databasePath = join(directory, "client.db");
    process.env.DATABASE_URL = pathToFileURL(databasePath).href;
    ({ prisma } = await import("../../../src/infrastructure/database/prisma-client.ts"));
    await prisma.$connect();
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
    if (directory) {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("uses DATABASE_URL to query a real SQLite database", async () => {
    const rows = await prisma!.$queryRaw<{ value: number }[]>`SELECT 1 AS value`;

    expect(Number(rows[0]?.value)).toBe(1);
    expect(existsSync(databasePath)).toBe(true);
  });
});
