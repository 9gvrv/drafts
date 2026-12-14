import { Pool } from "pg";

/**
 * A single pool per process. Cached on `globalThis` so Next.js dev
 * hot-reloads don't leak connections.
 *
 * Uses the pooled `DATABASE_URL` from Neon (host ends in `-pooler`).
 * Migrations use `DATABASE_URL_UNPOOLED` instead (see scripts/migrate.mjs).
 */
const globalForDb = globalThis as unknown as { draftsPool?: Pool };

export function getPool(): Pool {
  if (!globalForDb.draftsPool) {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error(
        "DATABASE_URL is not set. Run `neon deploy` (or `neon env pull`) to pull the branch env vars.",
      );
    }

    globalForDb.draftsPool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    });
  }

  return globalForDb.draftsPool;
}
