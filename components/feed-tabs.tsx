"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { CloseIcon, PlusIcon, TagIcon } from "@/components/icons";
import { useTimeline } from "@/components/timeline-provider";
import {
  ALL_TAB_LABEL,
  MAX_TAG_LENGTH,
  MAX_TIMELINE_TAGS,
} from "@/lib/tags";

type TabButtonProps = {
  label: string;
  isActive: boolean;
  onSelect: () => void;
};

function TabButton({ label, isActive, onSelect }: TabButtonProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={isActive ? "page" : undefined}
      className={`flex min-w-fit flex-1 shrink-0 items-center justify-center px-3 text-[15px] transition-colors hover:bg-white/[0.03] sm:px-4 ${
        isActive
          ? "font-bold text-foreground"
          : "font-medium text-muted hover:text-foreground"
      }`}
    >
      <span className="relative inline-flex h-[53px] items-center">
        {label}
        {isActive ? (
          <span className="absolute inset-x-0 bottom-0 h-1 rounded-full bg-accent" />
        ) : null}
      </span>
    </button>
  );
}

/**
 * The timeline header: a fixed "All" tab followed by up to
 * `MAX_TIMELINE_TAGS` of the user's own tags. The `+` control on the left adds
 * and removes tags.
 */
export function FeedTabs() {
  const { tags, activeTag, addTag, removeTag, setActiveTag } = useTimeline();

  const [isManaging, setIsManaging] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const managerRef = useRef<HTMLDivElement>(null);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isAtLimit = tags.length >= MAX_TIMELINE_TAGS;

  const closeManager = useCallback(() => {
    setIsManaging(false);
    setTagDraft("");
    setError(null);
  }, []);

  useEffect(() => {
    if (!isManaging) return;

    function handlePointerDown(event: PointerEvent) {
      if (managerRef.current?.contains(event.target as Node)) return;
      closeManager();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      closeManager();
      addButtonRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isManaging, closeManager]);

  function toggleManager() {
    if (isManaging) {
      closeManager();
      return;
    }

    setError(null);
    setIsManaging(true);
  }

  function handleAddTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isAtLimit) return;

    const message = addTag(tagDraft);
    if (message) {
      setError(message);
      return;
    }

    setTagDraft("");
    setError(null);
    inputRef.current?.focus();
  }

  return (
    <nav
      aria-label="Timeline"
      className="sticky top-0 z-30 border-b border-line bg-black/80 backdrop-blur-md"
    >
      <div className="flex w-full">
        <div
          ref={managerRef}
          className="relative flex shrink-0 items-center border-r border-line"
        >
          <button
            ref={addButtonRef}
            type="button"
            aria-label="Add or remove timeline tags"
            aria-haspopup="dialog"
            aria-expanded={isManaging}
            onClick={toggleManager}
            className={`flex h-[53px] w-12 items-center justify-center transition-colors hover:bg-white/[0.03] ${
              isManaging ? "text-accent" : "text-muted hover:text-foreground"
            }`}
          >
            <PlusIcon
              className={`h-5 w-5 transition-transform ${
                isManaging ? "rotate-45" : ""
              }`}
            />
          </button>

          {isManaging ? (
            <div
              role="dialog"
              aria-label="Timeline tags"
              className="absolute left-0 top-full z-40 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-line bg-black p-3 shadow-2xl shadow-black/60"
            >
              <p className="px-1 text-[15px] font-bold text-foreground">
                Timeline tags
              </p>
              <p className="mt-0.5 px-1 text-[13px] leading-5 text-muted">
                {tags.length} of {MAX_TIMELINE_TAGS} tags. Each tag filters the
                posts below.
              </p>

              {tags.length > 0 ? (
                <ul className="mt-2 space-y-0.5">
                  {tags.map((tag) => (
                    <li
                      key={tag}
                      className="flex items-center justify-between gap-2 rounded-lg pl-2 pr-0.5 transition-colors hover:bg-white/5"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-[15px] text-foreground">
                        <TagIcon className="h-4 w-4 shrink-0 text-muted" />
                        <span className="truncate">{tag}</span>
                      </span>
                      <button
                        type="button"
                        aria-label={`Remove tag ${tag}`}
                        onClick={() => removeTag(tag)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <CloseIcon className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 rounded-lg border border-dashed border-line px-3 py-3 text-[13px] leading-5 text-muted">
                  No tags yet. Add one below and it appears next to{" "}
                  {ALL_TAB_LABEL}.
                </p>
              )}

              <form
                onSubmit={handleAddTag}
                className="mt-2 flex items-center gap-2"
              >
                <label htmlFor="timeline-tag-name" className="sr-only">
                  New tag name
                </label>
                <input
                  id="timeline-tag-name"
                  ref={inputRef}
                  type="text"
                  autoFocus
                  autoComplete="off"
                  maxLength={MAX_TAG_LENGTH}
                  value={tagDraft}
                  disabled={isAtLimit}
                  placeholder="Add a tag"
                  onChange={(event) => {
                    setTagDraft(event.target.value);
                    setError(null);
                  }}
                  className="h-9 min-w-0 flex-1 rounded-full border border-line bg-white/5 px-3.5 text-[14px] text-foreground outline-none transition-colors placeholder:text-muted focus:border-accent disabled:cursor-not-allowed disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={isAtLimit || tagDraft.trim().length === 0}
                  className="shrink-0 rounded-full bg-foreground px-3.5 py-1.5 text-[14px] font-bold text-black transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add
                </button>
              </form>

              {error ? (
                <p role="alert" className="mt-1.5 px-1 text-[13px] leading-5 text-rose-400">
                  {error}
                </p>
              ) : null}

              {isAtLimit ? (
                <p className="mt-1.5 px-1 text-[13px] leading-5 text-muted">
                  Remove a tag to add another.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TabButton
            label={ALL_TAB_LABEL}
            isActive={activeTag === null}
            onSelect={() => setActiveTag(null)}
          />

          {tags.map((tag) => (
            <TabButton
              key={tag}
              label={tag}
              isActive={activeTag === tag}
              onSelect={() => setActiveTag(tag)}
            />
          ))}
        </div>
      </div>
    </nav>
  );
}
