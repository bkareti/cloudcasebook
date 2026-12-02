import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Creates a Prisma client using the Postgres driver adapter (required in Prisma 7).
 * Scripts call this directly; the app uses the cached `db()` accessor below.
 */
export function createPrismaClient(connectionString = process.env.DATABASE_URL): PrismaClient {
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

const globalForPrisma = globalThis as unknown as { __compassPrisma?: PrismaClient };

/**
 * Lazily-created singleton. It's lazy so `next build` can load route modules
 * without a database, and cached on globalThis so dev hot reload doesn't open new pools.
 */
export function db(): PrismaClient {
  if (!globalForPrisma.__compassPrisma) {
    globalForPrisma.__compassPrisma = createPrismaClient();
  }
  return globalForPrisma.__compassPrisma;
}
