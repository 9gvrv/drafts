/**
 * A GIF attached to a draft.
 *
 * The media is never copied into IndexedDB: only the delivery URLs returned by
 * KLIPY are stored, and the player streams straight from KLIPY's CDN.
 */
export interface DraftGif {
  id: string;
  title: string;
  /** MP4 played in the post. */
  url: string;
  /** Small MP4 used for thumbnails in the GIF picker. */
  previewUrl: string;
  /** Still frame shown until the video starts playing. */
  posterUrl?: string;
  width: number;
  height: number;
}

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
  gif?: DraftGif;
  /**
   * The timeline tag this draft was posted under, without a leading `#`.
   * Absent when the post is not tagged.
   */
  tag?: string;
  /**
   * Set on posts the app writes itself, such as the welcome post, so they show
   * under the `draftx` account instead of the local profile.
   */
  author?: "draftx";
  /** Whether the local profile has liked this post. */
  liked?: boolean;
  createdAt: string;
  updatedAt: string;
}
