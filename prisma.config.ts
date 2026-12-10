import "dotenv/config";
import { defineConfig } from "prisma/config";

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
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  },
});
