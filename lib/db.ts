import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { withVerifiedSsl } from "./database-url.mjs";

/**
 * A single pool and Drizzle client per process. Cached on `globalThis` so
 * Next.js dev hot-reloads don't leak connections.
 *
 * Uses the pooled `DATABASE_URL` from Neon (host ends in `-pooler`).
 * Migrations use `DATABASE_URL_UNPOOLED` instead (see scripts/migrate.mjs).
 */
const globalForDb = globalThis as unknown as {
  draftsPool?: Pool;
  draftsDb?: NodePgDatabase;
};

export function getDb(): NodePgDatabase {
  if (!globalForDb.draftsDb) {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error(
        "DATABASE_URL is not set. Run `neon deploy` (or `neon env pull`) to pull the branch env vars.",
      );
    }

    const pool = new Pool({
      connectionString: withVerifiedSsl(connectionString),
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });

    globalForDb.draftsPool = pool;
    globalForDb.draftsDb = drizzle({ client: pool });
  }

  return globalForDb.draftsDb;
}
