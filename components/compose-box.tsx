"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { EmojiPickerPanel } from "@/components/emoji-picker";
import { createDraft, MAX_DRAFT_BODY_LENGTH } from "@/lib/drafts";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-[18px] w-[18px]"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function ToolbarIcon({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-8 w-8 items-center justify-center ${className}`}
    >
      {children}
    </span>
  );
}

const quoteIcon = (
  <Icon>
    <path d="M9.5 11H7a2.5 2.5 0 0 1-2.5-2.5v0A2.5 2.5 0 0 1 7 6h.5A4.5 4.5 0 0 1 12 10.5V17" />
    <path d="M19.5 11H17a2.5 2.5 0 0 1-2.5-2.5v0A2.5 2.5 0 0 1 17 6h.5A4.5 4.5 0 0 1 22 10.5V17" />
  </Icon>
);

const listIcon = (
  <Icon>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" />
    <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" />
  </Icon>
);

const scheduleIcon = (
  <Icon>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M8 3v4M16 3v4M3 10h18" />
    <path d="M12 13.5v3l2 1.5" />
  </Icon>
);

const moreIcon = (
  <Icon>
    <circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" />
  </Icon>
);

const emojiIcon = (
  <Icon>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" />
    <circle cx="9" cy="9.5" r="0.75" fill="currentColor" stroke="none" />
    <circle cx="15" cy="9.5" r="0.75" fill="currentColor" stroke="none" />
  </Icon>
);

export function ComposeBox() {
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const postButtonRef = useRef<HTMLButtonElement>(null);
  // The textarea is blurred while the picker has focus, so remember where the
  // caret was before each emoji is inserted.
  const selectionRef = useRef({ start: 0, end: 0 });

  const canPost = body.trim().length > 0;

  const rememberSelection = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    selectionRef.current = {
      start: textarea.selectionStart,
      end: textarea.selectionEnd,
    };
  }, []);

  const dismissPicker = useCallback(() => {
    setIsPickerOpen(false);
  }, []);

  const closePicker = useCallback(() => {
    setIsPickerOpen(false);

    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.focus();
    const length = textarea.value.length;
    const start = Math.min(selectionRef.current.start, length);
    const end = Math.min(Math.max(selectionRef.current.end, start), length);
    textarea.setSelectionRange(start, end);
  }, []);

  const insertEmoji = useCallback(
    (emoji: string) => {
      const start = Math.min(selectionRef.current.start, body.length);
      const end = Math.min(
        Math.max(selectionRef.current.end, start),
        body.length,
      );
      const next = `${body.slice(0, start)}${emoji}${body.slice(end)}`.slice(
        0,
        MAX_DRAFT_BODY_LENGTH,
      );
      const caret = Math.min(start + emoji.length, next.length);

      selectionRef.current = { start: caret, end: caret };
      setBody(next);
    },
    [body],
  );

  useEffect(() => {
    if (!isPickerOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (pickerRef.current?.contains(event.target as Node)) return;
      dismissPicker();
    }

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") closePicker();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    // Capture on window so Escape still closes the picker even when the
    // picker's own document-level handlers stop the event's propagation.
    window.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isPickerOpen, closePicker, dismissPicker]);

  // Enter inside the picker's search field would submit the surrounding form.
  function handlePickerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Controls inside the emoji picker live inside this form; only the Post
    // button (or the textarea via Enter) may submit it.
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (submitter && submitter !== postButtonRef.current) return;
    if (!canPost || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await createDraft(body);
      setBody("");
      selectionRef.current = { start: 0, end: 0 };
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not save this draft.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-b border-zinc-200 px-4 pb-3 pt-4 sm:px-6 dark:border-zinc-800"
    >
      <div className="flex gap-3">
        <div
          aria-hidden="true"
          className="mt-1 h-10 w-10 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 ring-1 ring-black/10 dark:ring-white/15"
        >
          <svg viewBox="0 0 40 40" className="h-full w-full">
            <circle cx="20" cy="15.5" r="7.5" fill="rgba(255,255,255,0.88)" />
            <path
              d="M5 41c1.2-9.5 7.2-14.5 15-14.5s13.8 5 15 14.5"
              fill="rgba(255,255,255,0.88)"
            />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <label htmlFor="draft-body" className="sr-only">
            Draft content
          </label>
          <textarea
            id="draft-body"
            ref={textareaRef}
            rows={1}
            maxLength={MAX_DRAFT_BODY_LENGTH}
            placeholder="What's happening?"
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              selectionRef.current = {
                start: event.target.selectionStart,
                end: event.target.selectionEnd,
              };
            }}
            onSelect={rememberSelection}
            onBlur={rememberSelection}
            className="field-sizing-content min-h-14 w-full resize-none bg-transparent py-2 text-xl leading-7 text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />

          {error ? (
            <p
              role="alert"
              className="mt-2 text-xs text-rose-600 dark:text-rose-400"
            >
              {error}
            </p>
          ) : null}

          <div className="mt-1 flex items-center justify-between gap-3 py-1">
            <div className="flex items-center gap-0.5 text-zinc-500 sm:gap-1.5 dark:text-zinc-300">
              <div ref={pickerRef} className="relative">
                <button
                  type="button"
                  aria-label="Add emoji"
                  aria-haspopup="dialog"
                  aria-expanded={isPickerOpen}
                  onClick={() =>
                    isPickerOpen ? closePicker() : setIsPickerOpen(true)
                  }
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-sky-950/60 dark:hover:text-sky-400 ${
                    isPickerOpen
                      ? "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400"
                      : ""
                  }`}
                >
                  {emojiIcon}
                </button>

                {isPickerOpen ? (
                  <div
                    role="dialog"
                    aria-label="Emoji picker"
                    onKeyDown={handlePickerKeyDown}
                    className="fixed inset-x-3 bottom-3 z-40 sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80"
                  >
                    <EmojiPickerPanel onSelect={insertEmoji} />
                  </div>
                ) : null}
              </div>

              <ToolbarIcon>{quoteIcon}</ToolbarIcon>
              <ToolbarIcon className="hidden sm:flex">{listIcon}</ToolbarIcon>
              <ToolbarIcon className="hidden sm:flex">
                {scheduleIcon}
              </ToolbarIcon>
              <ToolbarIcon className="hidden sm:flex">{moreIcon}</ToolbarIcon>

              <span className="mx-1 h-6 w-px bg-zinc-300 dark:bg-zinc-700" />
              <ToolbarIcon>
                <Icon>
                  <rect x="5" y="10" width="14" height="10" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </Icon>
              </ToolbarIcon>
            </div>

            <button
              ref={postButtonRef}
              type="submit"
              disabled={!canPost || isSubmitting}
              className="rounded-full bg-zinc-900 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
            >
              {isSubmitting ? "Posting…" : "Post"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
