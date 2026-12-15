import {
  DraftsStorageError,
  getDb,
  type DraftsDatabase,
} from "@/lib/db";
import type { Draft, DraftWithImages, PostImage } from "@/lib/db/schema";

export type { Draft, DraftWithImages, PostImage } from "@/lib/db/schema";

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

function sortImages(images: PostImage[]): PostImage[] {
  return images.sort((a, b) => a.position - b.position || a.id - b.id);
}

async function imagesForDraft(
  db: DraftsDatabase,
  draftId: number,
): Promise<PostImage[]> {
  const images = await db.postImages
    .where("postId")
    .equals(draftId)
    .toArray();

  return sortImages(images);
}

async function attachImages(
  db: DraftsDatabase,
  drafts: Draft[],
): Promise<DraftWithImages[]> {
  if (drafts.length === 0) return [];

  const images = await db.postImages
    .where("postId")
    .anyOf(drafts.map((draft) => draft.id))
    .toArray();

  const imagesByDraft = new Map<number, PostImage[]>();
  for (const image of images) {
    const list = imagesByDraft.get(image.postId) ?? [];
    list.push(image);
    imagesByDraft.set(image.postId, list);
  }

  return drafts.map((draft) => ({
    ...draft,
    images: sortImages(imagesByDraft.get(draft.id) ?? []),
  }));
}

async function insertImages(
  db: DraftsDatabase,
  postId: number,
  imageUrls: string[],
): Promise<PostImage[]> {
  const images: PostImage[] = [];

  for (const [position, imageUrl] of imageUrls.entries()) {
    const id = await db.postImages.add({ postId, imageUrl, position });
    images.push({ id, postId, imageUrl, position });
  }

  return images;
}

async function replaceImages(
  db: DraftsDatabase,
  postId: number,
  imageUrls: string[],
): Promise<PostImage[]> {
  await db.postImages.where("postId").equals(postId).delete();
  return insertImages(db, postId, imageUrls);
}

/**
 * Lists the newest drafts, including their images.
 */
export async function listDrafts(limit = 50): Promise<DraftWithImages[]> {
  return withStorageErrors("load drafts", async () => {
    const db = getDb();
    const drafts = await db.drafts
      .orderBy("createdAt")
      .reverse()
      .limit(limit)
      .toArray();

    return attachImages(db, drafts);
  });
}

/**
 * Case-insensitive substring search over draft bodies. IndexedDB has no
 * full-text index, so this scans the (already ordered) rows.
 */
export async function searchDrafts(
  query: string,
  limit = 50,
): Promise<DraftWithImages[]> {
  const term = query.trim().toLowerCase();
  if (!term) return listDrafts(limit);

  return withStorageErrors("search drafts", async () => {
    const db = getDb();
    const drafts = await db.drafts
      .orderBy("createdAt")
      .reverse()
      .filter((draft) => draft.body.toLowerCase().includes(term))
      .limit(limit)
      .toArray();

    return attachImages(db, drafts);
  });
}

/**
 * Retrieves one draft and its images, or `null` when it no longer exists.
 */
export async function getDraft(id: number): Promise<DraftWithImages | null> {
  return withStorageErrors("load draft", async () => {
    const db = getDb();
    const draft = await db.drafts.get(id);
    if (!draft) return null;

    return { ...draft, images: await imagesForDraft(db, id) };
  });
}

/**
 * Creates a draft and stores its image URLs in a single transaction.
 */
export async function createDraft(
  body: string,
  imageUrls: string[] = [],
): Promise<DraftWithImages> {
  const draft = await withStorageErrors("save draft", async () => {
    const db = getDb();
    const timestamp = nowIso();
    const text = normalizeBody(body);

    return db.transaction("rw", db.drafts, db.postImages, async () => {
      const id = await db.drafts.add({
        body: text,
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      const images = await insertImages(db, id, imageUrls);

      return { id, body: text, createdAt: timestamp, updatedAt: timestamp, images };
    });
  });

  notifyDraftsChanged();
  return draft;
}

/**
 * Updates a draft's body. When `imageUrls` is provided the image set is
 * replaced; omit it to leave the images untouched.
 */
export async function updateDraft(
  id: number,
  body: string,
  imageUrls?: string[],
): Promise<DraftWithImages> {
  const draft = await withStorageErrors("update draft", async () => {
    const db = getDb();

    return db.transaction("rw", db.drafts, db.postImages, async () => {
      const existing = await db.drafts.get(id);
      if (!existing) {
        throw new DraftsStorageError("This draft no longer exists.");
      }

      const text = normalizeBody(body);
      const updatedAt = nowIso();

      await db.drafts.update(id, { body: text, updatedAt });

      const images =
        imageUrls === undefined
          ? await imagesForDraft(db, id)
          : await replaceImages(db, id, imageUrls);

      return { ...existing, body: text, updatedAt, images };
    });
  });

  notifyDraftsChanged();
  return draft;
}

/**
 * Deletes a draft and its images.
 */
export async function deleteDraft(id: number): Promise<void> {
  await withStorageErrors("delete draft", async () => {
    const db = getDb();

    await db.transaction("rw", db.drafts, db.postImages, async () => {
      await db.postImages.where("postId").equals(id).delete();
      await db.drafts.delete(id);
    });
  });

  notifyDraftsChanged();
}

/**
 * Subscribes to local draft changes. Mutations emit the event after the
 * IndexedDB transaction commits, so listeners always read committed data.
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
