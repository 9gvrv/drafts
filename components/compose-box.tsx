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

import { DefaultAvatar } from "@/components/default-avatar";
import { EmojiPickerPanel } from "@/components/emoji-picker";
import { GifPickerPanel } from "@/components/gif-picker";
import {
  CloseIcon,
  EmojiIcon,
  ImageIcon,
  LocationIcon,
  LockIcon,
  PollIcon,
  TagIcon,
} from "@/components/icons";
import { TagPickerPanel } from "@/components/tag-picker";
import { useTimeline } from "@/components/timeline-provider";
import {
  createDraft,
  MAX_DRAFT_BODY_LENGTH,
  type DraftGif,
} from "@/lib/drafts";

function ToolbarIcon({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="hidden h-9 w-9 items-center justify-center text-foreground/90 sm:flex"
    >
      {children}
    </span>
  );
}

function toolbarButtonClass(isActive: boolean) {
  return `flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-accent/10 hover:text-accent ${
    isActive ? "bg-accent/10 text-accent" : "text-foreground/90"
  }`;
}

export function ComposeBox() {
  const { tags } = useTimeline();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gif, setGif] = useState<DraftGif | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const [openPicker, setOpenPicker] = useState<"emoji" | "gif" | "tag" | null>(
    null,
  );

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const gifPickerRef = useRef<HTMLDivElement>(null);
  const tagPickerRef = useRef<HTMLDivElement>(null);
  const postButtonRef = useRef<HTMLButtonElement>(null);
  // The textarea is blurred while a picker has focus, so remember where the
  // caret was before each emoji is inserted.
  const selectionRef = useRef({ start: 0, end: 0 });

  const isEmojiPickerOpen = openPicker === "emoji";
  const isGifPickerOpen = openPicker === "gif";
  const isTagPickerOpen = openPicker === "tag";
  const canPost = body.trim().length > 0 || gif !== null;

  const rememberSelection = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    selectionRef.current = {
      start: textarea.selectionStart,
      end: textarea.selectionEnd,
    };
  }, []);

  const dismissPicker = useCallback(() => {
    setOpenPicker(null);
  }, []);

  const closePicker = useCallback(() => {
    setOpenPicker(null);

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

  const chooseGif = useCallback(
    (selected: DraftGif) => {
      setGif(selected);
      closePicker();
    },
    [closePicker],
  );

  const chooseTag = useCallback(
    (selected: string | null) => {
      setTag(selected);
      closePicker();
    },
    [closePicker],
  );

  useEffect(() => {
    if (!openPicker) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (pickerRef.current?.contains(target)) return;
      if (gifPickerRef.current?.contains(target)) return;
      if (tagPickerRef.current?.contains(target)) return;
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
  }, [openPicker, closePicker, dismissPicker]);

  // Enter inside the picker's search field would submit the surrounding form.
  function handlePickerKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
    }
  }

  // Enter posts; Shift+Enter adds a newline. Enter that confirms an IME
  // composition also inserts a newline instead of submitting.
  function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return;
    if (event.nativeEvent.isComposing) return;

    event.preventDefault();
    if (!canPost || isSubmitting) return;

    // Submit through the Post button so the form's submitter guard allows it.
    event.currentTarget.form?.requestSubmit(postButtonRef.current);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    // Controls inside the emoji and GIF pickers live inside this form; only
    // the Post button (which Enter also triggers) may submit it.
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (submitter && submitter !== postButtonRef.current) return;
    if (!canPost || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await createDraft(body, gif, tag);
      setBody("");
      setGif(null);
      setTag(null);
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
      className="border-b border-line px-4 py-3"
    >
      <div className="flex gap-3">
        <DefaultAvatar className="mt-0.5 h-10 w-10" />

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
            onKeyDown={handleTextareaKeyDown}
            className="field-sizing-content min-h-[52px] w-full resize-none bg-transparent py-2 text-[20px] leading-6 text-foreground outline-none placeholder:text-muted"
          />

          {gif ? (
            <div className="relative mt-3 inline-flex max-w-full">
              <video
                src={gif.url}
                poster={gif.posterUrl}
                width={gif.width}
                height={gif.height}
                autoPlay
                loop
                muted
                playsInline
                aria-label={gif.title}
                className="h-auto max-h-80 w-auto max-w-full rounded-2xl border border-line bg-white/5"
              />
              <button
                type="button"
                aria-label="Remove GIF"
                onClick={() => setGif(null)}
                className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white shadow-sm backdrop-blur transition-colors hover:bg-black/90"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          {error ? (
            <p role="alert" className="mt-2 text-sm text-rose-400">
              {error}
            </p>
          ) : null}

          {tag ? (
            <div className="mt-2 flex">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.03] py-1 pl-2.5 pr-1 text-[13px] font-medium text-foreground/90">
                <TagIcon className="h-3.5 w-3.5 text-muted" />
                {tag}
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => setTag(null)}
                  className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-foreground"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </span>
            </div>
          ) : null}

          <div className="mt-1 flex items-center justify-between gap-3 py-1">
            <div className="-ml-2 flex items-center gap-0.5 text-foreground/90 sm:gap-1">
              <ToolbarIcon>
                <ImageIcon />
              </ToolbarIcon>

              <div ref={gifPickerRef} className="relative">
                <button
                  type="button"
                  aria-label="Add GIF"
                  aria-haspopup="dialog"
                  aria-expanded={isGifPickerOpen}
                  onClick={() =>
                    isGifPickerOpen ? closePicker() : setOpenPicker("gif")
                  }
                  className={toolbarButtonClass(isGifPickerOpen)}
                >
                  <span
                    aria-hidden="true"
                    className="rounded border-[1.5px] border-current px-1 py-px text-[10px] font-bold leading-none tracking-wide"
                  >
                    GIF
                  </span>
                </button>

                {isGifPickerOpen ? (
                  <div
                    role="dialog"
                    aria-label="GIF picker"
                    onKeyDown={handlePickerKeyDown}
                    className="fixed inset-x-3 bottom-3 z-40 sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80"
                  >
                    <GifPickerPanel onSelect={chooseGif} />
                  </div>
                ) : null}
              </div>

              <ToolbarIcon>
                <PollIcon />
              </ToolbarIcon>

              <div ref={pickerRef} className="relative">
                <button
                  type="button"
                  aria-label="Add emoji"
                  aria-haspopup="dialog"
                  aria-expanded={isEmojiPickerOpen}
                  onClick={() =>
                    isEmojiPickerOpen
                      ? closePicker()
                      : setOpenPicker("emoji")
                  }
                  className={toolbarButtonClass(isEmojiPickerOpen)}
                >
                  <EmojiIcon />
                </button>

                {isEmojiPickerOpen ? (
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

              <div ref={tagPickerRef} className="relative">
                <button
                  type="button"
                  aria-label="Tag this post"
                  aria-haspopup="dialog"
                  aria-expanded={isTagPickerOpen}
                  onClick={() =>
                    isTagPickerOpen ? closePicker() : setOpenPicker("tag")
                  }
                  className={toolbarButtonClass(isTagPickerOpen || tag !== null)}
                >
                  <TagIcon />
                </button>

                {isTagPickerOpen ? (
                  <div
                    role="dialog"
                    aria-label="Tag picker"
                    onKeyDown={handlePickerKeyDown}
                    className="fixed inset-x-3 bottom-3 z-40 sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80"
                  >
                    <TagPickerPanel
                      tags={tags}
                      selected={tag}
                      onSelect={chooseTag}
                    />
                  </div>
                ) : null}
              </div>

              <ToolbarIcon>
                <LocationIcon />
              </ToolbarIcon>

              <span className="mx-1 hidden h-6 w-px bg-line sm:block" />
              <ToolbarIcon>
                <LockIcon />
              </ToolbarIcon>
            </div>

            <button
              ref={postButtonRef}
              type="submit"
              disabled={!canPost || isSubmitting}
              className="rounded-full bg-foreground px-4 py-1.5 text-[15px] font-bold text-black transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Posting…" : "Post"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
