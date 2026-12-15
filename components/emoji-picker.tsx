"use client";

import dynamic from "next/dynamic";
import { useCallback } from "react";

import type { EmojiClickData } from "emoji-picker-react";

// The picker ships a large emoji dataset, so only load it once the popover is
// opened instead of on the initial page load.
const EmojiPicker = dynamic(() => import("emoji-picker-react"), {
  ssr: false,
  loading: () => <PickerSkeleton />,
});

// `unstyled` keeps the picker's layout and keyboard behavior but lets these
// utilities supply the whole look. Parts are targeted through their stable
// `data-epr-part` attributes.
const pickerClassName = [
  "flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white font-sans text-zinc-700 shadow-xl shadow-zinc-950/10",
  "dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300",
  "[--epr-emoji-size:24px]",
  "[&_[data-epr-part=search]]:px-3 [&_[data-epr-part=search]]:pb-2 [&_[data-epr-part=search]]:pt-3 [&_[data-epr-part=search]>div]:gap-2",
  "[&_[data-epr-part=search-input]]:h-9 [&_[data-epr-part=search-input]]:w-full [&_[data-epr-part=search-input]]:rounded-full [&_[data-epr-part=search-input]]:border [&_[data-epr-part=search-input]]:border-zinc-200 [&_[data-epr-part=search-input]]:bg-zinc-100 [&_[data-epr-part=search-input]]:px-4 [&_[data-epr-part=search-input]]:text-sm [&_[data-epr-part=search-input]]:text-zinc-900 [&_[data-epr-part=search-input]]:outline-none [&_[data-epr-part=search-input]]:transition-colors [&_[data-epr-part=search-input]]:placeholder:text-zinc-500",
  "dark:[&_[data-epr-part=search-input]]:border-zinc-800 dark:[&_[data-epr-part=search-input]]:bg-zinc-900 dark:[&_[data-epr-part=search-input]]:text-zinc-100 dark:[&_[data-epr-part=search-input]:focus]:bg-zinc-900 dark:[&_[data-epr-part=search-input]:focus]:border-sky-500",
  "[&_[data-epr-part=search-input]:focus]:border-sky-500 [&_[data-epr-part=search-input]:focus]:bg-white",
  "[&_[data-epr-part=search-clear]]:rounded-full [&_[data-epr-part=search-clear]]:text-zinc-500 [&_[data-epr-part=search-clear]]:hover:bg-zinc-200 [&_[data-epr-part=search-clear]]:hover:text-zinc-800",
  "dark:[&_[data-epr-part=search-clear]]:hover:bg-zinc-800 dark:[&_[data-epr-part=search-clear]]:hover:text-zinc-200",
  "[&_[data-epr-part=category-nav]]:border-t [&_[data-epr-part=category-nav]]:border-zinc-200 dark:[&_[data-epr-part=category-nav]]:border-zinc-800",
  "[&_[data-epr-part=category-tab]]:rounded-md [&_[data-epr-part=category-tab]]:text-zinc-400 [&_[data-epr-part=category-tab]]:transition-colors [&_[data-epr-part=category-tab]]:hover:text-zinc-700",
  "[&_[data-epr-part=category-tab][aria-selected=true]]:bg-zinc-100 [&_[data-epr-part=category-tab][aria-selected=true]]:text-sky-600",
  "dark:[&_[data-epr-part=category-tab]]:text-zinc-500 dark:[&_[data-epr-part=category-tab]]:hover:text-zinc-300 dark:[&_[data-epr-part=category-tab][aria-selected=true]]:bg-zinc-800 dark:[&_[data-epr-part=category-tab][aria-selected=true]]:text-sky-400",
  "[&_[data-epr-part=list]]:pl-3",
  "[&_[data-epr-part=category-label]]:bg-white [&_[data-epr-part=category-label]]:pb-1 [&_[data-epr-part=category-label]]:pt-2 [&_[data-epr-part=category-label]]:text-[11px] [&_[data-epr-part=category-label]]:font-semibold [&_[data-epr-part=category-label]]:text-zinc-500",
  "dark:[&_[data-epr-part=category-label]]:bg-zinc-950 dark:[&_[data-epr-part=category-label]]:text-zinc-400",
  "[&_[data-epr-part=viewport]]:[scrollbar-color:var(--color-zinc-300)_transparent] [&_[data-epr-part=viewport]]:[scrollbar-width:thin]",
  "dark:[&_[data-epr-part=viewport]]:[scrollbar-color:var(--color-zinc-700)_transparent]",
  "[&_[data-epr-part=emoji]]:rounded-md [&_[data-epr-part=emoji]:hover]:bg-zinc-100 [&_[data-epr-part=emoji][data-epr-active]]:bg-zinc-100 [&_[data-epr-part=emoji][data-epr-highlighted]]:bg-zinc-100",
  "dark:[&_[data-epr-part=emoji]:hover]:bg-zinc-900 dark:[&_[data-epr-part=emoji][data-epr-active]]:bg-zinc-900 dark:[&_[data-epr-part=emoji][data-epr-highlighted]]:bg-zinc-900",
  "[&_[data-epr-part=variation-picker]]:rounded-xl [&_[data-epr-part=variation-picker]]:border [&_[data-epr-part=variation-picker]]:border-zinc-200 [&_[data-epr-part=variation-picker]]:bg-white [&_[data-epr-part=variation-picker]]:shadow-lg",
  "dark:[&_[data-epr-part=variation-picker]]:border-zinc-700 dark:[&_[data-epr-part=variation-picker]]:bg-zinc-900",
  "[&_[data-epr-part=empty]]:p-6 [&_[data-epr-part=empty]]:text-center [&_[data-epr-part=empty]]:text-sm [&_[data-epr-part=empty]]:text-zinc-500",
  "[&_[data-epr-part=loading]]:p-6 [&_[data-epr-part=loading]]:text-center [&_[data-epr-part=loading]]:text-sm [&_[data-epr-part=loading]]:text-zinc-500",
  "[&_button]:outline-none [&_button:focus-visible]:ring-2 [&_button:focus-visible]:ring-sky-500 [&_button:focus-visible]:ring-inset",
].join(" ");

function PickerSkeleton() {
  return (
    <div
      aria-hidden
      className="flex h-full w-full flex-col gap-3 p-3"
    >
      <div className="h-9 w-full animate-pulse rounded-full bg-zinc-100 dark:bg-zinc-900" />
      <div className="grid flex-1 grid-cols-8 content-start gap-1">
        {Array.from({ length: 48 }, (_, index) => (
          <div
            key={index}
            className="aspect-square animate-pulse rounded-md bg-zinc-100 dark:bg-zinc-900"
          />
        ))}
      </div>
    </div>
  );
}

type EmojiPickerPanelProps = {
  onSelect: (emoji: string) => void;
};

export function EmojiPickerPanel({ onSelect }: EmojiPickerPanelProps) {
  const handleEmojiClick = useCallback(
    (emojiData: EmojiClickData) => {
      onSelect(emojiData.emoji);
    },
    [onSelect],
  );

  return (
    <EmojiPicker
      unstyled
      cssLayer="epr"
      width="100%"
      height={360}
      columns={8}
      searchPlaceholder="Search emoji"
      searchLabel="Search emoji"
      keepSearchFocus
      previewConfig={{ showPreview: false }}
      className={pickerClassName}
      onEmojiClick={handleEmojiClick}
    />
  );
}
