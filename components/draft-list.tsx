"use client";

import { useCallback, useEffect, useState } from "react";

import {
  deleteDraft,
  listDrafts,
  MAX_DRAFT_BODY_LENGTH,
  subscribeToDrafts,
  updateDraft,
  type Draft,
} from "@/lib/drafts";

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDate(value: string) {
  return dateFormat.format(new Date(value));
}

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : "Something went wrong.";
}

type Status = "loading" | "ready" | "error";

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

export function DraftList() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editBody, setEditBody] = useState("");
  const [savingId, setSavingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await listDrafts();
      setDrafts(next);
      setError(null);
      setStatus("ready");
    } catch (cause) {
      setError(errorMessage(cause));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      const next = await listDrafts();
      if (cancelled) return;

      setDrafts(next);
      setError(null);
      setStatus("ready");
    }

    const unsubscribe = subscribeToDrafts(() => {
      void load();
    });

    refresh().catch((cause: unknown) => {
      if (cancelled) return;
      setError(errorMessage(cause));
      setStatus("error");
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [load]);

  function startEditing(draft: Draft) {
    setEditingId(draft.id);
    setEditBody(draft.body);
    setError(null);
  }

  function cancelEditing() {
    setEditingId(null);
    setEditBody("");
  }

  async function saveEdit(id: number) {
    if (savingId !== null) return;

    const draft = drafts.find((item) => item.id === id);
    if (!draft || editBody === draft.body) {
      cancelEditing();
      return;
    }

    setSavingId(id);
    setError(null);

    try {
      await updateDraft(id, editBody);
      cancelEditing();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSavingId(null);
    }
  }

  async function removeDraft(id: number) {
    if (deletingId !== null) return;
    if (!window.confirm("Delete this draft? This cannot be undone.")) return;

    setDeletingId(id);
    setError(null);

    try {
      await deleteDraft(id);
      if (editingId === id) cancelEditing();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setDeletingId(null);
    }
  }

  if (status === "loading" && drafts.length === 0) {
    return <DraftListSkeleton />;
  }

  if (status === "error" && drafts.length === 0) {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-6 text-center dark:border-rose-900/60 dark:bg-rose-950/40">
        <p className="text-sm text-rose-700 dark:text-rose-300">
          {error ?? "Could not load drafts."}
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("loading");
            void load();
          }}
          className="mt-3 rounded-full border border-rose-300 px-4 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-900/60"
        >
          Try again
        </button>
      </div>
    );
  }

  if (drafts.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-zinc-300 px-4 py-8 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:text-zinc-400">
        No drafts yet. Save one above to store it in this browser.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
        >
          {error}
        </p>
      ) : null}

      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {drafts.map((draft) => {
          const isEditing = editingId === draft.id;
          const isSaving = savingId === draft.id;
          const isDeleting = deletingId === draft.id;

          return (
            <li key={draft.id} className="py-4">
              {isEditing ? (
                <div className="space-y-2">
                  <label
                    htmlFor={`draft-edit-${draft.id}`}
                    className="sr-only"
                  >
                    Edit draft
                  </label>
                  <textarea
                    id={`draft-edit-${draft.id}`}
                    rows={3}
                    maxLength={MAX_DRAFT_BODY_LENGTH}
                    value={editBody}
                    onChange={(event) => setEditBody(event.target.value)}
                    className="field-sizing-content w-full resize-none rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm leading-6 text-zinc-800 outline-none focus:border-sky-500 dark:border-zinc-700 dark:text-zinc-200 dark:focus:border-sky-400"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void saveEdit(draft.id)}
                      disabled={isSaving}
                      className="rounded-full bg-zinc-900 px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
                    >
                      {isSaving ? "Saving…" : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={cancelEditing}
                      disabled={isSaving}
                      className="rounded-full border border-zinc-300 px-4 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1 space-y-2">
                      {draft.body ? (
                        <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-800 dark:text-zinc-200">
                          {draft.body}
                        </p>
                      ) : null}
                      {draft.gif ? (
                        <video
                          src={draft.gif.url}
                          poster={draft.gif.posterUrl}
                          width={draft.gif.width}
                          height={draft.gif.height}
                          aria-label={draft.gif.title}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="h-auto w-auto max-h-96 max-w-full rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900"
                        />
                      ) : null}
                    </div>
                    <time
                      dateTime={draft.createdAt}
                      className="shrink-0 pt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400"
                    >
                      {formatDate(draft.createdAt)}
                    </time>
                  </div>

                  <div className="mt-2 flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                    <button
                      type="button"
                      onClick={() => startEditing(draft)}
                      className="transition-colors hover:text-sky-600 dark:hover:text-sky-400"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeDraft(draft.id)}
                      disabled={isDeleting}
                      className="transition-colors hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:text-rose-400"
                    >
                      {isDeleting ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
