import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7: the CLI reads its connection URL here, not from schema.prisma.
// Migrations need a direct (unpooled) connection. Locally both URLs are the same.
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url,
  },
});
