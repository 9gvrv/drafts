import { Suspense } from "react";
import { listDrafts } from "@/lib/drafts";

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDate(value: Date) {
  return dateFormat.format(new Date(value));
}

async function DraftList() {
  const drafts = await listDrafts();

  if (drafts.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        No drafts yet. Save one above to store it in Postgres.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
      {drafts.map((draft) => (
        <li key={draft.id} className="py-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-medium text-zinc-900 dark:text-zinc-100">
              {draft.title}
            </h2>
            <time
              dateTime={new Date(draft.createdAt).toISOString()}
              className="shrink-0 font-mono text-xs text-zinc-500 dark:text-zinc-400"
            >
              {formatDate(draft.createdAt)}
            </time>
          </div>
          {draft.body ? (
            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-zinc-600 dark:text-zinc-300">
              {draft.body}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function DraftListSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-2">
          <div className="h-4 w-1/3 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-zinc-100 dark:bg-zinc-900" />
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-6 py-16 font-sans">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Drafts</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Saved to Neon Postgres.
        </p>
      </header>

      <form
        action="/api/drafts"
        method="post"
        className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
      >
        <input
          type="text"
          name="title"
          required
          maxLength={200}
          placeholder="Draft title"
          className="w-full rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:focus:border-zinc-400"
        />
        <textarea
          name="body"
          rows={3}
          maxLength={10_000}
          placeholder="Write something…"
          className="w-full resize-y rounded-md border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-500 dark:border-zinc-700 dark:focus:border-zinc-400"
        />
        <button
          type="submit"
          className="self-start rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Save draft
        </button>
      </form>

      <section className="space-y-4">
        <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
          Recent
        </h2>
        <Suspense fallback={<DraftListSkeleton />}>
          <DraftList />
        </Suspense>
      </section>
    </main>
  );
}
