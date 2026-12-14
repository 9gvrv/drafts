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

export const postImages = pgTable(
  "post_images",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    postId: integer("post_id")
      .notNull()
      .references(() => drafts.id, { onDelete: "cascade" }),
    imageUrl: text("image_url").notNull(),
    position: integer().notNull().default(0),
  },
  (table) => [
    index("post_images_post_id_idx").using(
      "btree",
      table.postId,
      table.position,
    ),
  ],
);
