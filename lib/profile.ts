/**
 * The single identity every local draft is posted under. Keep the name and
 * handle in one place so the composer and the timeline stay in sync.
 */
export const DEFAULT_PROFILE = {
  name: "You",
  handle: "@you",
} as const;
