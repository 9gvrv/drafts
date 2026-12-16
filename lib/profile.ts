/**
 * The single identity every local draft is posted under. Keep the name and
 * handle in one place so the composer and the timeline stay in sync.
 */
export const DEFAULT_PROFILE = {
  name: "You",
  handle: "@you",
} as const;

/**
 * The app account that authors seeded posts, like the welcome post.
 */
export const APP_PROFILE = {
  name: "draftx",
  handle: "@draftx",
} as const;
