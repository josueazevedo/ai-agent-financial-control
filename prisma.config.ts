import "dotenv/config";
import { defineConfig } from "prisma/config";
import { resolveDatabaseUrl } from "./src/infrastructure/database/database-url.ts";

// Prisma's migration engine can fail when RUST_LOG is inherited as warn/error.
if (/^(warn|error)$/i.test(process.env.RUST_LOG ?? "")) {
  process.env.RUST_LOG = "info";
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.ts",
  },
  datasource: {
    url: resolveDatabaseUrl(),
  },
});
