"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { DraftPost } from "@/components/draft-post";
import { useTimeline } from "@/components/timeline-provider";
import {
  deleteDraft,
  ensureWelcomeDraft,
  listDrafts,
  setDraftLiked,
  subscribeToDrafts,
  updateDraft,
  type Draft,
} from "@/lib/drafts";

function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : "Something went wrong.";
}

type Status = "loading" | "ready" | "error";

function DraftListSkeleton() {
  return (
    <div aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="flex gap-3 border-b border-line px-4 py-3"
        >
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-white/10" />
          <div className="flex-1 space-y-2 pt-1.5">
            <div className="h-3.5 w-44 animate-pulse rounded bg-white/10" />
            <div className="h-3.5 w-full animate-pulse rounded bg-white/5" />
            <div className="h-3.5 w-3/4 animate-pulse rounded bg-white/5" />
          </div>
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

  // Guards against out-of-order results when the timeline tag changes quickly.
  const requestRef = useRef(0);
  const { activeTag } = useTimeline();

  const load = useCallback(async () => {
    const request = ++requestRef.current;

    try {
      const next = await listDrafts({ tag: activeTag });
      if (request !== requestRef.current) return;

      setDrafts(next);
      setError(null);
      setStatus("ready");
    } catch (cause) {
      if (request !== requestRef.current) return;

      setError(errorMessage(cause));
      setStatus("error");
    }
  }, [activeTag]);

  useEffect(() => {
    const request = ++requestRef.current;

    async function refresh() {
      try {
        const next = await listDrafts({ tag: activeTag });
        if (request !== requestRef.current) return;

        setDrafts(next);
        setError(null);
        setStatus("ready");
      } catch (cause) {
        if (request !== requestRef.current) return;

        setError(errorMessage(cause));
        setStatus("error");
      }
    }

    const unsubscribe = subscribeToDrafts(() => {
      void load();
    });

    void refresh();

    return () => {
      unsubscribe();
      // Ignore results from a request that started before the tag changed.
      requestRef.current += 1;
    };
  }, [activeTag, load]);

  useEffect(() => {
    // The welcome post is a nicety: if storage is blocked, the timeline still
    // works without it.
    void ensureWelcomeDraft().catch(() => {});
  }, []);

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
    if (!window.confirm("Delete this post? This cannot be undone.")) return;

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

  async function toggleLike(draft: Draft) {
    const liked = !draft.liked;

    setDrafts((current) =>
      current.map((item) =>
        item.id === draft.id ? { ...item, liked } : item,
      ),
    );
    setError(null);

    try {
      await setDraftLiked(draft.id, liked);
    } catch (cause) {
      setDrafts((current) =>
        current.map((item) =>
          item.id === draft.id ? { ...item, liked: !liked } : item,
        ),
      );
      setError(errorMessage(cause));
    }
  }

  if (status === "loading" && drafts.length === 0) {
    return <DraftListSkeleton />;
  }

  if (status === "error" && drafts.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
        <p className="text-[17px] font-bold text-foreground">
          Could not load drafts
        </p>
        <p className="max-w-[320px] text-[15px] leading-5 text-muted">
          {error ?? "Something went wrong."}
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("loading");
            void load();
          }}
          className="mt-1 rounded-full bg-foreground px-4 py-1.5 text-[15px] font-bold text-black transition-colors hover:bg-white"
        >
          Try again
        </button>
      </div>
    );
  }

  if (drafts.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-6 py-16 text-center">
        <p className="text-[17px] font-bold text-foreground">
          {activeTag ? `No posts tagged #${activeTag}` : "No posts yet"}
        </p>
        <p className="max-w-[300px] text-[15px] leading-5 text-muted">
          {activeTag
            ? "Pick this tag in the composer above and your post shows up here."
            : "Anything you post above is saved in this browser and shows up here."}
        </p>
      </div>
    );
  }

  return (
    <div>
      {error ? (
        <p
          role="alert"
          className="border-b border-line bg-rose-950/40 px-4 py-3 text-[15px] leading-5 text-rose-300"
        >
          {error}
        </p>
      ) : null}

      {drafts.map((draft) => (
        <DraftPost
          key={draft.id}
          draft={draft}
          isEditing={editingId === draft.id}
          editBody={editBody}
          isSaving={savingId === draft.id}
          isDeleting={deletingId === draft.id}
          onStartEdit={startEditing}
          onCancelEdit={cancelEditing}
          onChangeEditBody={setEditBody}
          onSaveEdit={(id) => void saveEdit(id)}
          onDelete={(id) => void removeDraft(id)}
          onToggleLike={(item) => void toggleLike(item)}
        />
      ))}
    </div>
  );
}
