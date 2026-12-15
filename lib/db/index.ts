import Dexie, { type EntityTable } from "dexie";

import type { Draft, PostImage } from "./schema";

const DB_NAME = "drafts";

/**
 * IndexedDB schema version.
 *
 * Store and index changes belong in `lib/db/index.ts`. Add a new
 * `this.version(n).stores(...)` block for each change and never edit a version
 * that has already shipped. Use `upgrade()` on the new version to transform
 * existing rows.
 *
 * Stores and indexes:
 * - `drafts`: `++id` primary key, `createdAt` / `updatedAt` for sorting.
 * - `postImages`: `++id` primary key, `postId` to load a draft's images,
 *   `[postId+position]` to keep them in upload order.
 */
export class DraftsDatabase extends Dexie {
  drafts!: EntityTable<Draft, "id">;
  postImages!: EntityTable<PostImage, "id">;

  constructor() {
    super(DB_NAME);

    this.version(1).stores({
      drafts: "++id, createdAt, updatedAt",
      postImages: "++id, postId, [postId+position]",
    });
  }
}

/**
 * Raised for storage failures so the UI can show a useful message instead of
 * leaking raw IndexedDB/Dexie errors.
 */
export class DraftsStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "DraftsStorageError";
  }
}

const globalForDb = globalThis as unknown as {
  draftsDb?: DraftsDatabase;
};

/**
 * Returns the single Dexie instance. IndexedDB only exists in the browser, so
 * this throws if it is called during server rendering or prerendering.
 *
 * The instance is cached on `globalThis` so Next.js dev hot-reloads reuse the
 * same connection instead of opening a new database each time.
 */
export function getDb(): DraftsDatabase {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    throw new DraftsStorageError(
      "Drafts live in this browser, so the database is only available client-side.",
    );
  }

  globalForDb.draftsDb ??= new DraftsDatabase();
  return globalForDb.draftsDb;
}
