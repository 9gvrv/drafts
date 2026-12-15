import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { withVerifiedSsl } from "./lib/database-url.mjs";

// drizzle-kit does not load Next.js env files on its own.
if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    // Migrations and introspection use the direct connection.
    url: withVerifiedSsl(
      process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!,
    ),
  },
});
