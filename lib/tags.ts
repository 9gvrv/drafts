/**
 * Timeline tags are the user's own timeline filters, not post data, so they
 * live in `localStorage` instead of IndexedDB.
 *
 * The timeline always starts with the fixed "All" tab, so "All" cannot be used
 * as a tag name and only a handful of tags fit next to it.
 */

export const MAX_TIMELINE_TAGS = 5;
export const MAX_TAG_LENGTH = 24;
export const ALL_TAB_LABEL = "All";

const STORAGE_KEY = "timeline:tags";

/**
 * Turns free-form input into the tag that is displayed and stored: no leading
 * `#`, single spaces, no surrounding whitespace, and a bounded length.
 */
export function normalizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_TAG_LENGTH)
    .trim();
}

export type AddTagResult =
  | { ok: true; tag: string }
  | { ok: false; error: string };

function isAllLabel(tag: string): boolean {
  return tag.toLowerCase() === ALL_TAB_LABEL.toLowerCase();
}

/**
 * Validates a new tag against the tags already on the timeline. The caller
 * appends `result.tag` when `ok` is true.
 */
export function addTimelineTag(
  tags: readonly string[],
  raw: string,
): AddTagResult {
  const tag = normalizeTag(raw);

  if (!tag) return { ok: false, error: "Enter a tag name." };
  if (isAllLabel(tag)) {
    return { ok: false, error: `"${ALL_TAB_LABEL}" is always on your timeline.` };
  }
  if (tags.length >= MAX_TIMELINE_TAGS) {
    return {
      ok: false,
      error: `You can have up to ${MAX_TIMELINE_TAGS} tags.`,
    };
  }
  if (tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
    return { ok: false, error: `#${tag} is already on your timeline.` };
  }

  return { ok: true, tag };
}

/**
 * Reads the stored tags, dropping anything that is malformed, duplicated, or
 * would exceed the limits.
 */
function readTimelineTags(): string[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const tags: string[] = [];

    for (const value of parsed) {
      if (typeof value !== "string" || tags.length >= MAX_TIMELINE_TAGS) {
        continue;
      }

      const tag = normalizeTag(value);
      if (!tag || isAllLabel(tag)) continue;
      if (tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) {
        continue;
      }

      tags.push(tag);
    }

    return tags;
  } catch {
    // Storage can be unavailable (private windows, disabled cookies). The
    // timeline still works for this session, it just will not remember tags.
    return [];
  }
}

const EMPTY_TAGS: readonly string[] = [];

let cachedTags: string[] | null = null;
const listeners = new Set<() => void>();

/**
 * Snapshot reader for `useSyncExternalStore`. The cached array keeps the
 * reference stable between notifications, which the hook requires.
 */
export function getTimelineTags(): string[] {
  cachedTags ??= readTimelineTags();
  return cachedTags;
}

export function getServerTimelineTags(): readonly string[] {
  return EMPTY_TAGS;
}

/**
 * Subscribes to tag changes in this tab and, through the `storage` event, in
 * other tabs too.
 */
export function subscribeToTimelineTags(listener: () => void): () => void {
  listeners.add(listener);

  function handleStorage(event: StorageEvent) {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    cachedTags = null;
    listener();
  }

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

/**
 * Replaces the stored tags and notifies subscribers.
 */
export function writeTimelineTags(tags: readonly string[]): void {
  cachedTags = [...tags];

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedTags));
    } catch {
      // Ignore quota/security errors: tags are a convenience, not data. The
      // in-memory copy still updates the open tabs.
    }
  }

  for (const listener of listeners) listener();
}
