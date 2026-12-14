import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const drafts = pgTable(
  "drafts",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    body: text().notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    index("drafts_created_at_idx").using(
      "btree",
      table.createdAt.desc().nullsFirst(),
    ),
  ],
);
