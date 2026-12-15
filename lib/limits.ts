// Shared limits for drafts and their images. Imported by both the client
// composer and the server upload route so the rules cannot drift apart.

export const MAX_IMAGES_PER_POST = 3;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
