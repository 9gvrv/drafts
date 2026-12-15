import { DraftsStorageError, getDb } from "@/lib/db";
import type { Draft } from "@/lib/db/schema";

export type { Draft } from "@/lib/db/schema";

export const MAX_DRAFT_BODY_LENGTH = 10_000;

const DRAFTS_CHANGED_EVENT = "drafts:changed";

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeBody(body: string): string {
  return body.slice(0, MAX_DRAFT_BODY_LENGTH);
}

/**
 * Runs a database operation and converts unexpected IndexedDB failures into a
 * `DraftsStorageError` with a message the UI can display.
 */
async function withStorageErrors<T>(
  action: string,
  operation: () => Promise<T>,
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (error instanceof DraftsStorageError) throw error;
    console.error(`Failed to ${action}`, error);
    throw new DraftsStorageError(
      `Could not ${action}. Your browser may be blocking local storage.`,
      { cause: error },
    );
  }
}

/**
 * Lists the newest drafts.
 */
export async function listDrafts(limit = 50): Promise<Draft[]> {
  return withStorageErrors("load drafts", () =>
    getDb().drafts.orderBy("createdAt").reverse().limit(limit).toArray(),
  );
}

/**
 * Case-insensitive substring search over draft bodies. IndexedDB has no
 * full-text index, so this scans the (already ordered) rows.
 */
export async function searchDrafts(
  query: string,
  limit = 50,
): Promise<Draft[]> {
  const term = query.trim().toLowerCase();
  if (!term) return listDrafts(limit);

  return withStorageErrors("search drafts", () =>
    getDb()
      .drafts.orderBy("createdAt")
      .reverse()
      .filter((draft) => draft.body.toLowerCase().includes(term))
      .limit(limit)
      .toArray(),
  );
}

/**
 * Retrieves one draft, or `null` when it no longer exists.
 */
export async function getDraft(id: number): Promise<Draft | null> {
  return withStorageErrors(
    "load draft",
    async () => (await getDb().drafts.get(id)) ?? null,
  );
}

/**
 * Creates a text draft.
 */
export async function createDraft(body: string): Promise<Draft> {
  const draft = await withStorageErrors("save draft", async () => {
    const timestamp = nowIso();
    const text = normalizeBody(body);
    const id = await getDb().drafts.add({
      body: text,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    return { id, body: text, createdAt: timestamp, updatedAt: timestamp };
  });

  notifyDraftsChanged();
  return draft;
}

/**
 * Updates a draft's body.
 */
export async function updateDraft(id: number, body: string): Promise<Draft> {
  const draft = await withStorageErrors("update draft", async () => {
    const db = getDb();
    const existing = await db.drafts.get(id);
    if (!existing) {
      throw new DraftsStorageError("This draft no longer exists.");
    }

    const text = normalizeBody(body);
    const updatedAt = nowIso();
    await db.drafts.update(id, { body: text, updatedAt });

    return { ...existing, body: text, updatedAt };
  });

  notifyDraftsChanged();
  return draft;
}

/**
 * Deletes a draft.
 */
export async function deleteDraft(id: number): Promise<void> {
  await withStorageErrors("delete draft", () => getDb().drafts.delete(id));
  notifyDraftsChanged();
}

/**
 * Subscribes to local draft changes. Mutations emit the event after the
 * IndexedDB operation commits, so listeners always read committed data.
 */
export function subscribeToDrafts(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  window.addEventListener(DRAFTS_CHANGED_EVENT, listener);
  return () => window.removeEventListener(DRAFTS_CHANGED_EVENT, listener);
}

function notifyDraftsChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(DRAFTS_CHANGED_EVENT));
}
