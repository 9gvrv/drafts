import type { DraftGif } from "@/lib/db/schema";

const KLIPY_API_URL = "https://api.klipy.com/api/v1";
const REQUEST_TIMEOUT_MS = 8_000;

/** KLIPY's minimum is 8 and maximum is 50. */
export const GIFS_PER_PAGE = 12;

type KlipyFormat = {
  url?: string;
  width?: number;
  height?: number;
};

type KlipyFile = Record<string, Record<string, KlipyFormat> | undefined>;

type KlipyItem = {
  id?: number | string;
  title?: string;
  file?: KlipyFile;
};

type KlipyPayload = {
  result?: boolean;
  data?: {
    data?: KlipyItem[];
    current_page?: number;
    has_next?: boolean;
  };
};

export class KlipyError extends Error {
  readonly status: number;

  constructor(message: string, status = 502, options?: ErrorOptions) {
    super(message, options);
    this.name = "KlipyError";
    this.status = status;
  }
}

function positive(value: number | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : null;
}

/**
 * Picks the formats a draft needs: a reasonably sized MP4 for the post, a tiny
 * one for picker thumbnails and a still frame as the video poster.
 */
function toGif(item: KlipyItem): DraftGif | null {
  const files = item.file;
  if (!files) return null;

  const player =
    files.md?.mp4 ?? files.hd?.mp4 ?? files.sm?.mp4 ?? files.xs?.mp4;
  const preview =
    files.xs?.mp4 ?? files.sm?.mp4 ?? files.md?.mp4 ?? files.hd?.mp4;
  const poster =
    files.md?.jpg ?? files.hd?.jpg ?? files.sm?.jpg ?? files.xs?.jpg;

  const id = item.id == null ? "" : String(item.id);
  if (!id || !player?.url || !preview?.url) return null;

  return {
    id,
    title: item.title?.trim() || "GIF",
    url: player.url,
    previewUrl: preview.url,
    posterUrl: poster?.url,
    width: positive(player.width) ?? 480,
    height: positive(player.height) ?? 480,
  };
}

type ListGifsOptions = {
  query: string;
  page: number;
};

/**
 * Lists trending GIFs, or searches them when `query` is not empty.
 *
 * The API key stays on the server: the browser only ever talks to
 * `/api/gifs`, never to KLIPY directly.
 */
export async function listGifs({
  query,
  page,
}: ListGifsOptions): Promise<{ gifs: DraftGif[]; nextPage: number | null }> {
  const apiKey = process.env.KLIPY_API_KEY;
  if (!apiKey) {
    throw new KlipyError("GIF search is not configured.", 500);
  }

  const endpoint = query ? "search" : "trending";
  const url = new URL(
    `${KLIPY_API_URL}/${encodeURIComponent(apiKey)}/gifs/${endpoint}`,
  );
  url.searchParams.set("page", String(page));
  url.searchParams.set("per_page", String(GIFS_PER_PAGE));
  url.searchParams.set("content_filter", "high");
  if (query) url.searchParams.set("q", query);

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      // Testing keys allow 100 requests per hour, and trending results barely
      // move within minutes, so reuse responses briefly.
      next: { revalidate: 300 },
    });
  } catch (cause) {
    throw new KlipyError("Could not reach KLIPY.", 502, { cause });
  }

  if (response.status === 429) {
    throw new KlipyError("Too many GIF requests. Try again in a minute.", 429);
  }

  if (!response.ok) {
    throw new KlipyError("KLIPY returned an error.", 502);
  }

  let payload: KlipyPayload;
  try {
    payload = (await response.json()) as KlipyPayload;
  } catch (cause) {
    throw new KlipyError("KLIPY returned an unreadable response.", 502, {
      cause,
    });
  }

  if (payload.result !== true || !payload.data) {
    throw new KlipyError("KLIPY returned an error.", 502);
  }

  const items = Array.isArray(payload.data.data) ? payload.data.data : [];
  const gifs = items
    .map(toGif)
    .filter((gif): gif is DraftGif => gif !== null);

  return {
    gifs,
    nextPage: payload.data.has_next ? page + 1 : null,
  };
}
