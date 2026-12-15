"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { DraftGif } from "@/lib/db/schema";

const SEARCH_DEBOUNCE_MS = 300;

type GifsPayload = {
  gifs?: DraftGif[];
  nextPage?: number | null;
  error?: string;
};

type Status = "loading" | "ready" | "error";

type GifPage = {
  gifs: DraftGif[];
  nextPage: number | null;
};

async function fetchGifs(
  query: string,
  page: number,
  signal?: AbortSignal,
): Promise<GifPage> {
  const params = new URLSearchParams({ page: String(page) });
  if (query) params.set("q", query);

  const response = await fetch(`/api/gifs?${params.toString()}`, { signal });
  const payload = (await response.json().catch(() => ({}))) as GifsPayload;

  if (!response.ok) {
    throw new Error(payload.error ?? "Could not load GIFs.");
  }

  return { gifs: payload.gifs ?? [], nextPage: payload.nextPage ?? null };
}

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : "Could not load GIFs.";
}

function ClearIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

function GridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-1.5" aria-hidden>
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="aspect-square animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900"
        />
      ))}
    </div>
  );
}

type GifResultsProps = {
  query: string;
  onSelect: (gif: DraftGif) => void;
};

/**
 * The scrollable result grid. It is keyed by the search term, so each new
 * search starts from a fresh loading state without resetting state in an
 * effect.
 */
function GifResults({ query, onSelect }: GifResultsProps) {
  const [gifs, setGifs] = useState<DraftGif[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreFailed, setLoadMoreFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const requestRef = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const requestId = ++requestRef.current;
    const controller = new AbortController();

    fetchGifs(query, 1, controller.signal)
      .then((page) => {
        if (requestRef.current !== requestId) return;
        setGifs(page.gifs);
        setNextPage(page.nextPage);
        setStatus("ready");
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted || requestRef.current !== requestId) {
          return;
        }
        setError(errorMessage(cause));
        setStatus("error");
      });

    return () => controller.abort();
  }, [query, attempt]);

  const loadMore = useCallback(async () => {
    if (nextPage === null || isLoadingMore) return;

    const requestId = requestRef.current;
    setIsLoadingMore(true);
    setLoadMoreFailed(false);

    try {
      const page = await fetchGifs(query, nextPage);
      if (requestRef.current !== requestId) return;

      setGifs((current) => {
        const seen = new Set(current.map((gif) => gif.id));
        return [...current, ...page.gifs.filter((gif) => !seen.has(gif.id))];
      });
      setNextPage(page.nextPage);
    } catch {
      if (requestRef.current !== requestId) return;
      setLoadMoreFailed(true);
    } finally {
      if (requestRef.current === requestId) setIsLoadingMore(false);
    }
  }, [isLoadingMore, nextPage, query]);

  // Fetch the next page as the list is scrolled near its end.
  useEffect(() => {
    if (status !== "ready" || nextPage === null || loadMoreFailed) return;

    const target = sentinelRef.current;
    const root = scrollRef.current;
    if (!target || !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { root, rootMargin: "120px" },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [status, nextPage, loadMoreFailed, loadMore]);

  const hasResults = gifs.length > 0;

  return (
    <div
      ref={scrollRef}
      className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-color:var(--color-zinc-300)_transparent] [scrollbar-width:thin] dark:[scrollbar-color:var(--color-zinc-700)_transparent]"
    >
      {status === "loading" ? <GridSkeleton /> : null}

      {status === "error" ? (
        <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="text-sm text-zinc-500">
            {error ?? "Could not load GIFs."}
          </p>
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              setError(null);
              setAttempt((current) => current + 1);
            }}
            className="rounded-full border border-zinc-300 px-4 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            Try again
          </button>
        </div>
      ) : null}

      {status === "ready" && !hasResults ? (
        <p className="px-2 py-10 text-center text-sm text-zinc-500">
          {query ? `No GIFs found for “${query}”.` : "No GIFs right now."}
        </p>
      ) : null}

      {hasResults ? (
        <ul className="grid grid-cols-2 gap-1.5">
          {gifs.map((gif) => (
            <li key={gif.id}>
              <button
                type="button"
                aria-label={gif.title}
                onClick={() => onSelect(gif)}
                className="group relative aspect-square w-full overflow-hidden rounded-lg bg-zinc-100 outline-none ring-sky-500 focus-visible:ring-2 dark:bg-zinc-900"
              >
                <video
                  src={gif.previewUrl}
                  poster={gif.posterUrl}
                  autoPlay
                  loop
                  muted
                  playsInline
                  tabIndex={-1}
                  aria-hidden="true"
                  className="h-full w-full object-cover transition-opacity group-hover:opacity-85"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {hasResults && (nextPage !== null || loadMoreFailed) ? (
        <div ref={sentinelRef} className="flex justify-center py-3">
          {loadMoreFailed ? (
            <button
              type="button"
              onClick={() => void loadMore()}
              className="rounded-full border border-zinc-300 px-4 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Try again
            </button>
          ) : (
            <span className="text-xs text-zinc-500" aria-live="polite">
              {isLoadingMore ? "Loading more…" : ""}
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
}

const searchClasses =
  "h-9 w-full min-w-0 rounded-full border border-zinc-200 bg-zinc-100 px-4 text-sm text-zinc-900 outline-none transition-colors placeholder:text-zinc-500 focus:border-sky-500 focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-sky-500 dark:focus:bg-zinc-900 [&::-webkit-search-cancel-button]:hidden";

type GifPickerPanelProps = {
  onSelect: (gif: DraftGif) => void;
};

export function GifPickerPanel({ onSelect }: GifPickerPanelProps) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");

  // Debounce typing so each keystroke does not hit the API.
  useEffect(() => {
    const timer = window.setTimeout(
      () => setSearch(query.trim()),
      SEARCH_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div className="flex h-[360px] w-full flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white font-sans text-zinc-700 shadow-xl shadow-zinc-950/10 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
      <div className="flex items-center gap-2 px-3 pb-2 pt-3">
        <label htmlFor="gif-search" className="sr-only">
          Search GIFs
        </label>
        <input
          id="gif-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search GIFs"
          autoComplete="off"
          className={searchClasses}
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => setQuery("")}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-900 dark:hover:text-zinc-200"
          >
            <ClearIcon />
          </button>
        ) : null}
      </div>

      <GifResults key={search} query={search} onSelect={onSelect} />

      <div className="flex items-center justify-center border-t border-zinc-200 py-1.5 dark:border-zinc-800">
        <a
          href="https://klipy.com"
          target="_blank"
          rel="noreferrer"
          className="text-[11px] font-medium text-zinc-500 transition-colors hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          Powered by KLIPY
        </a>
      </div>
    </div>
  );
}
