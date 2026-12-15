/**
 * A draft persisted in IndexedDB.
 *
 * Timestamps are ISO-8601 strings: they sort lexicographically (which the
 * IndexedDB `createdAt` index relies on) and survive structured cloning
 * without any special handling.
 */

export interface Draft {
  id: number;
  body: string;
  createdAt: string;
  updatedAt: string;
}
