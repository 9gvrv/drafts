import { KlipyError, listGifs } from "@/lib/klipy";

const MAX_QUERY_LENGTH = 100;
const MAX_PAGE = 50;

/**
 * Proxies KLIPY GIF searches so the API key stays server-side.
 *
 * `GET /api/gifs?q=cat&page=1` returns `{ gifs, nextPage }`.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH);

  const requestedPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page =
    Number.isFinite(requestedPage) && requestedPage >= 1
      ? Math.min(requestedPage, MAX_PAGE)
      : 1;

  try {
    const result = await listGifs({ query, page });
    return Response.json(result);
  } catch (cause) {
    if (cause instanceof KlipyError) {
      return Response.json({ error: cause.message }, { status: cause.status });
    }

    console.error("Failed to load GIFs", cause);
    return Response.json(
      { error: "Could not load GIFs. Please try again." },
      { status: 502 },
    );
  }
}
