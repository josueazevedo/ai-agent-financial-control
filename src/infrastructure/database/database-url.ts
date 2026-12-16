export function resolveDatabaseUrl(): string {
  const value = process.env.DATABASE_URL?.trimStart();
  const url = value?.replace(/^(['"])(.*)\1\s*$/, "$2").trimStart()
    || process.env.DEFAULT_DATABASE_URL
    || "file:./prisma/dev.db";

  if (!url.startsWith("file:")) {
    throw new Error("DATABASE_URL must start with file: for SQLite.");
  }

  return url;
}
