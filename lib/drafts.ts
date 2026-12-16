import { DraftsStorageError, getDb } from "@/lib/db";
import type { Draft, DraftGif } from "@/lib/db/schema";
import { normalizeTag } from "@/lib/tags";

export type { Draft, DraftGif } from "@/lib/db/schema";

export const MAX_DRAFT_BODY_LENGTH = 10_000;

const MAX_GIF_TITLE_LENGTH = 200;
const MAX_GIF_URL_LENGTH = 2_048;

const DRAFTS_CHANGED_EVENT = "drafts:changed";

function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Cleans post text before it is stored or displayed: normalizes line endings,
 * drops trailing whitespace on each line, collapses runs of blank lines to a
 * single blank line, and trims the surrounding whitespace. That keeps blank
 * padding out of posts and leaves no gap between the text and an attached GIF.
 */
export function normalizeBody(body: string): string {
  return body
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n(?:[ \t]*\n)+/g, "\n\n")
    .trim()
    .slice(0, MAX_DRAFT_BODY_LENGTH)
    .trim();
}

/**
 * Keeps only the fields a draft needs and trims the strings so a malformed
 * attachment cannot bloat IndexedDB.
 */
function normalizeGif(gif: DraftGif): DraftGif {
  const width =
    Number.isFinite(gif.width) && gif.width > 0 ? Math.round(gif.width) : 480;
  const height =
    Number.isFinite(gif.height) && gif.height > 0
      ? Math.round(gif.height)
      : 480;

  return {
    id: gif.id.slice(0, 100),
    title: gif.title.trim().slice(0, MAX_GIF_TITLE_LENGTH) || "GIF",
    url: gif.url.slice(0, MAX_GIF_URL_LENGTH),
    previewUrl: gif.previewUrl.slice(0, MAX_GIF_URL_LENGTH),
    posterUrl: gif.posterUrl?.slice(0, MAX_GIF_URL_LENGTH),
    width,
    height,
  };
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

export type ListDraftsOptions = {
  limit?: number;
  /** Only list drafts posted under this timeline tag; `null` lists them all. */
  tag?: string | null;
};

function matchesTag(draft: Draft, tag: string | null): boolean {
  if (!tag) return true;
  return draft.tag?.toLowerCase() === tag.toLowerCase();
}

/**
 * Lists the newest drafts, optionally filtered to one timeline tag.
 */
export async function listDrafts({
  limit = 50,
  tag = null,
}: ListDraftsOptions = {}): Promise<Draft[]> {
  return withStorageErrors("load drafts", () =>
    getDb()
      .drafts.orderBy("createdAt")
      .reverse()
      .filter((draft) => matchesTag(draft, tag))
      .limit(limit)
      .toArray(),
  );
}

/**
 * Case-insensitive substring search over draft bodies. IndexedDB has no
 * full-text index, so this scans the (already ordered) rows.
 */
export async function searchDrafts(
  query: string,
  options: ListDraftsOptions = {},
): Promise<Draft[]> {
  const term = query.trim().toLowerCase();
  if (!term) return listDrafts(options);

  const { limit = 50, tag = null } = options;

  return withStorageErrors("search drafts", () =>
    getDb()
      .drafts.orderBy("createdAt")
      .reverse()
      .filter(
        (draft) =>
          matchesTag(draft, tag) && draft.body.toLowerCase().includes(term),
      )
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
 * Creates a draft, optionally with a GIF and a timeline tag attached.
 */
export async function createDraft(
  body: string,
  gif?: DraftGif | null,
  tag?: string | null,
): Promise<Draft> {
  const draft = await withStorageErrors("save draft", async () => {
    const timestamp = nowIso();
    const text = normalizeBody(body);
    const normalizedTag = tag ? normalizeTag(tag) : "";
    const record = {
      body: text,
      ...(gif ? { gif: normalizeGif(gif) } : {}),
      ...(normalizedTag ? { tag: normalizedTag } : {}),
      liked: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const id = await getDb().drafts.add(record);

    return { id, ...record };
  });

  notifyDraftsChanged();
  return draft;
}

const WELCOME_SEEDED_KEY = "drafts:welcome-seeded";

const WELCOME_BODY = `Welcome to Drafts 👋

Think X, minus the audience. Jot down notes, ideas, and half-thoughts; tag them or add a GIF when it feels right. Everything stays in this browser, so nobody is watching and nobody is judging.

Make yourself at home.`;

function welcomeWasSeeded(): boolean {
  if (typeof window === "undefined") return true;

  try {
    return window.localStorage.getItem(WELCOME_SEEDED_KEY) === "1";
  } catch {
    return false;
  }
}

function markWelcomeSeeded(): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(WELCOME_SEEDED_KEY, "1");
  } catch {
    // Blocked storage means the author check below has to prevent duplicates.
  }
}

async function seedWelcomeDraft(): Promise<void> {
  if (welcomeWasSeeded()) return;

  const created = await withStorageErrors("save the welcome post", async () => {
    const db = getDb();
    const appPosts = await db.drafts
      .filter((draft) => draft.author === "draftx")
      .count();
    if (appPosts > 0) return false;

    const timestamp = nowIso();
    await db.drafts.add({
      body: WELCOME_BODY,
      author: "draftx",
      liked: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    return true;
  });

  markWelcomeSeeded();
  if (created) notifyDraftsChanged();
}

let welcomeSeed: Promise<void> | null = null;

/**
 * Adds the one-time welcome post from `@draftx`.
 *
 * The `localStorage` marker is set when seeding finishes, so a welcome post the
 * user deletes stays deleted instead of coming back on the next visit. The
 * promise is shared so re-mounting the list (or Strict Mode double effects)
 * cannot seed twice.
 */
export function ensureWelcomeDraft(): Promise<void> {
  welcomeSeed ??= seedWelcomeDraft().catch((cause) => {
    welcomeSeed = null;
    throw cause;
  });

  return welcomeSeed;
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
 * Sets whether a draft is liked. Likes are local to this browser, like the
 * drafts themselves.
 */
export async function setDraftLiked(
  id: number,
  liked: boolean,
): Promise<void> {
  await withStorageErrors("update draft", async () => {
    const db = getDb();
    const existing = await db.drafts.get(id);
    if (!existing) {
      throw new DraftsStorageError("This draft no longer exists.");
    }

    await db.drafts.update(id, { liked });
  });

  notifyDraftsChanged();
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
