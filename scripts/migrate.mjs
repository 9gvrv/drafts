// Applies the Drizzle migrations in ./drizzle using the direct (unpooled)
// connection, which is the right one for schema changes.
// Run with `pnpm db:migrate`.
import { existsSync } from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { withVerifiedSsl } from "../lib/database-url.mjs";

if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

const connectionString =
  process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

if (!connectionString) {
  console.error(
    "Missing DATABASE_URL_UNPOOLED / DATABASE_URL. Run `neon deploy` first.",
  );
  process.exit(1);
}

const pool = new Pool({
  connectionString: withVerifiedSsl(connectionString),
  max: 1,
});
const db = drizzle({ client: pool });

try {
  await migrate(db, {
    migrationsFolder: path.join(process.cwd(), "drizzle"),
  });
  console.log("Drizzle migrations applied.");
} finally {
  await pool.end();
}
