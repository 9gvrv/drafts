"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";

import { createDraft } from "@/lib/drafts";
import { MAX_IMAGES_PER_POST } from "@/lib/limits";

type Attachment = {
  file: File;
  url: string;
};

type UploadResponse = {
  urls?: string[];
  error?: string;
};

async function uploadAttachments(
  attachments: Attachment[],
): Promise<string[]> {
  const form = new FormData();
  for (const attachment of attachments) {
    form.append("images", attachment.file);
  }

  const response = await fetch("/api/uploads", {
    method: "POST",
    body: form,
  });
  const data = (await response
    .json()
    .catch(() => null)) as UploadResponse | null;

  if (!response.ok || !data?.urls) {
    throw new Error(
      data?.error ?? "Could not upload the images. Please try again.",
    );
  }

  return data.urls;
}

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

const mediaIcon = (
  <Icon>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="m21 15-5-5L5 20" />
  </Icon>
);

const toolbarIcons: ReactNode[] = [
  <Icon key="gif">
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <text
      x="12"
      y="14.6"
      textAnchor="middle"
      fontSize="6.5"
      fontWeight="700"
      stroke="none"
      fill="currentColor"
    >
      GIF
    </text>
  </Icon>,
  <Icon key="slash">
    <circle cx="12" cy="12" r="9" />
    <path d="m5.6 5.6 12.8 12.8" />
  </Icon>,
  <Icon key="emoji">
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" />
    <circle cx="9" cy="9.5" r="0.75" fill="currentColor" stroke="none" />
    <circle cx="15" cy="9.5" r="0.75" fill="currentColor" stroke="none" />
  </Icon>,
  <Icon key="quote">
    <path d="M9.5 11H7a2.5 2.5 0 0 1-2.5-2.5v0A2.5 2.5 0 0 1 7 6h.5A4.5 4.5 0 0 1 12 10.5V17" />
    <path d="M19.5 11H17a2.5 2.5 0 0 1-2.5-2.5v0A2.5 2.5 0 0 1 17 6h.5A4.5 4.5 0 0 1 22 10.5V17" />
  </Icon>,
  <Icon key="list">
    <path d="M9 6h11M9 12h11M9 18h11" />
    <circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" />
    <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
    <circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" />
  </Icon>,
  <Icon key="schedule">
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M8 3v4M16 3v4M3 10h18" />
    <path d="M12 13.5v3l2 1.5" />
  </Icon>,
  <Icon key="more">
    <circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    <circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" />
  </Icon>,
];

export function ComposeBox() {
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentsRef = useRef<Attachment[]>([]);

  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);

  // Release object URLs when the composer unmounts.
  useEffect(
    () => () => {
      for (const attachment of attachmentsRef.current) {
        URL.revokeObjectURL(attachment.url);
      }
    },
    [],
  );

  function syncFileInput(next: Attachment[]) {
    const input = fileInputRef.current;
    if (!input) return;
    const transfer = new DataTransfer();
    for (const attachment of next) transfer.items.add(attachment.file);
    input.files = transfer.files;
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.target.files ?? []);
    const imageFiles = selected.filter((file) =>
      file.type.startsWith("image/"),
    );
    const available = MAX_IMAGES_PER_POST - attachments.length;
    const additions = imageFiles
      .slice(0, Math.max(0, available))
      .map((file) => ({ file, url: URL.createObjectURL(file) }));

    if (imageFiles.length !== selected.length) {
      setNotice("Only image files can be attached.");
    } else if (imageFiles.length > available) {
      setNotice(`You can attach up to ${MAX_IMAGES_PER_POST} images.`);
    } else {
      setNotice(null);
    }

    const next = [...attachments, ...additions];
    setAttachments(next);
    syncFileInput(next);
    setError(null);
  }

  function removeFile(index: number) {
    const removed = attachments[index];
    if (removed) URL.revokeObjectURL(removed.url);

    const next = attachments.filter((_, i) => i !== index);
    setAttachments(next);
    syncFileInput(next);
    setNotice(null);
    setError(null);
  }

  const atImageLimit = attachments.length >= MAX_IMAGES_PER_POST;
  const canPost = body.trim().length > 0 || attachments.length > 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canPost || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const imageUrls =
        attachments.length > 0 ? await uploadAttachments(attachments) : [];
      await createDraft(body, imageUrls);

      setBody("");
      for (const attachment of attachments) {
        URL.revokeObjectURL(attachment.url);
      }
      setAttachments([]);
      syncFileInput([]);
      setNotice(null);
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
            rows={1}
            maxLength={10_000}
            placeholder="What's happening?"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className="field-sizing-content min-h-14 w-full resize-none bg-transparent py-2 text-xl leading-7 text-zinc-900 outline-none placeholder:text-zinc-500 dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            aria-label="Attach images"
            tabIndex={-1}
            onChange={handleFileChange}
            className="sr-only"
          />

          {attachments.length > 0 ? (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {attachments.map((attachment, index) => (
                <div
                  key={attachment.url}
                  className="relative aspect-square overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={attachment.url}
                    alt={`Attachment preview ${index + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    aria-label={`Remove image ${index + 1}`}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-sm leading-none text-white transition hover:bg-black"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          {notice ? (
            <p
              role="status"
              className="mt-2 text-xs text-amber-600 dark:text-amber-400"
            >
              {notice}
            </p>
          ) : null}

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
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={atImageLimit}
                aria-label="Add images"
                title={
                  atImageLimit
                    ? `You can attach up to ${MAX_IMAGES_PER_POST} images`
                    : "Add images"
                }
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-sky-500/10 hover:text-sky-500 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-sky-400/10 dark:hover:text-sky-400"
              >
                {mediaIcon}
              </button>

              <div
                aria-hidden="true"
                className="flex items-center gap-0.5 sm:gap-1.5"
              >
                {toolbarIcons.map((icon, index) => (
                  <span
                    key={index}
                    className={`flex h-8 w-8 items-center justify-center ${
                      index > 2 ? "hidden sm:flex" : ""
                    }`}
                  >
                    {icon}
                  </span>
                ))}
              </div>

              <span className="mx-1 h-6 w-px bg-zinc-300 dark:bg-zinc-700" />
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center"
              >
                <Icon>
                  <rect x="5" y="10" width="14" height="10" rx="2" />
                  <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                </Icon>
              </span>
            </div>

            <button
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
