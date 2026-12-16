"use client";

import { useEffect, useRef, useState } from "react";

import { DefaultAvatar } from "@/components/default-avatar";
import {
  HeartIcon,
  MoreIcon,
  ShareIcon,
  TagIcon,
} from "@/components/icons";
import { MAX_DRAFT_BODY_LENGTH, normalizeBody, type Draft } from "@/lib/drafts";
import { APP_PROFILE, DEFAULT_PROFILE } from "@/lib/profile";

const fullDateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

const shortDateFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
});

function formatRelativeTime(value: string): string {
  const date = new Date(value);
  const elapsed = Date.now() - date.getTime();

  if (Number.isNaN(date.getTime())) return "";
  if (elapsed < 60_000) return "now";

  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;

  return shortDateFormat.format(date);
}

type DraftPostProps = {
  draft: Draft;
  isEditing: boolean;
  editBody: string;
  isSaving: boolean;
  isDeleting: boolean;
  onStartEdit: (draft: Draft) => void;
  onCancelEdit: () => void;
  onChangeEditBody: (body: string) => void;
  onSaveEdit: (id: number) => void;
  onDelete: (id: number) => void;
  onToggleLike: (draft: Draft) => void;
};

export function DraftPost({
  draft,
  isEditing,
  editBody,
  isSaving,
  isDeleting,
  onStartEdit,
  onCancelEdit,
  onChangeEditBody,
  onSaveEdit,
  onDelete,
  onToggleLike,
}: DraftPostProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Drafts written before blank-line normalization may still carry padding.
  const body = normalizeBody(draft.body);
  const isAppPost = draft.author === "draftx";
  const profile = isAppPost ? APP_PROFILE : DEFAULT_PROFILE;

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (menuRef.current?.contains(event.target as Node)) return;
      setMenuOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  if (isEditing) {
    return (
      <article className="border-b border-line px-4 py-3">
        <div className="flex gap-3">
          <DefaultAvatar className="mt-0.5 h-10 w-10" />

          <div className="min-w-0 flex-1">
            <label htmlFor={`draft-edit-${draft.id}`} className="sr-only">
              Edit post
            </label>
            <textarea
              id={`draft-edit-${draft.id}`}
              rows={1}
              maxLength={MAX_DRAFT_BODY_LENGTH}
              value={editBody}
              autoFocus
              onChange={(event) => onChangeEditBody(event.target.value)}
              className="field-sizing-content min-h-[56px] w-full resize-none bg-transparent py-1 text-[17px] leading-6 text-foreground outline-none placeholder:text-muted"
            />

            <div className="mt-3 flex items-center justify-end gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={onCancelEdit}
                disabled={isSaving}
                className="rounded-full px-4 py-1.5 text-[15px] font-bold text-muted transition-colors hover:bg-white/5 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onSaveEdit(draft.id)}
                disabled={isSaving}
                className="rounded-full bg-foreground px-4 py-1.5 text-[15px] font-bold text-black transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="border-b border-line px-4 py-3 transition-colors hover:bg-white/[0.02]">
      <div className="flex gap-3">
        <DefaultAvatar
          variant={isAppPost ? "app" : "user"}
          className="h-10 w-10"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-[15px] leading-5">
              <span className="font-bold text-foreground">
                {profile.name}
              </span>
              <span className="truncate text-muted">{profile.handle}</span>
              <span className="text-muted">·</span>
              <time
                dateTime={draft.createdAt}
                title={fullDateFormat.format(new Date(draft.createdAt))}
                className="text-muted hover:underline"
              >
                {formatRelativeTime(draft.createdAt)}
              </time>
            </div>

            <div ref={menuRef} className="relative -mr-2 -mt-1 shrink-0">
              <button
                type="button"
                aria-label="Post actions"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((open) => !open)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-accent/10 hover:text-accent"
              >
                <MoreIcon className="h-[18px] w-[18px]" />
              </button>

              {menuOpen ? (
                <div
                  role="menu"
                  aria-label="Post actions"
                  className="absolute right-0 top-9 z-20 w-44 overflow-hidden rounded-xl border border-line bg-black shadow-2xl shadow-black/60"
                >
                  {isAppPost ? null : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onStartEdit(draft);
                      }}
                      className="flex w-full items-center px-4 py-3 text-left text-[15px] font-bold text-foreground transition-colors hover:bg-white/5"
                    >
                      Edit
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(draft.id);
                    }}
                    disabled={isDeleting}
                    className="flex w-full items-center px-4 py-3 text-left text-[15px] font-bold text-rose-400 transition-colors hover:bg-rose-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {body ? (
            <p className="mt-0.5 whitespace-pre-wrap break-words text-[15px] leading-5 text-foreground">
              {body}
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
              className="mt-3 h-auto max-h-[510px] w-full rounded-2xl border border-line bg-white/5 object-cover"
            />
          ) : null}

          {draft.tag ? (
            <p className="mt-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[13px] font-medium text-muted">
                <TagIcon className="h-3.5 w-3.5" />
                {draft.tag}
              </span>
            </p>
          ) : null}

          <div className="-ml-2 mt-3 flex items-center gap-1 text-muted">
            <button
              type="button"
              aria-label={draft.liked ? "Unlike" : "Like"}
              aria-pressed={Boolean(draft.liked)}
              onClick={() => onToggleLike(draft)}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-like/10 hover:text-like ${
                draft.liked ? "text-like" : ""
              }`}
            >
              <HeartIcon filled={Boolean(draft.liked)} />
            </button>

            <button
              type="button"
              aria-label="Share"
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-accent/10 hover:text-accent"
            >
              <ShareIcon />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
