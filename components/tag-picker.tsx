"use client";

import { CheckIcon } from "@/components/icons";
import { MAX_TIMELINE_TAGS } from "@/lib/tags";

type TagPickerPanelProps = {
  tags: readonly string[];
  selected: string | null;
  onSelect: (tag: string | null) => void;
};

function rowClass(isSelected: boolean): string {
  return `flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-[15px] transition-colors hover:bg-white/5 ${
    isSelected ? "font-bold text-foreground" : "text-foreground/90"
  }`;
}

/**
 * The composer's tag picker. Posting without a tag is always allowed, so "No
 * tag" is the first row.
 */
export function TagPickerPanel({
  tags,
  selected,
  onSelect,
}: TagPickerPanelProps) {
  return (
    <div className="flex w-full flex-col overflow-hidden rounded-2xl border border-line bg-black p-2 shadow-xl shadow-black/60">
      <p className="px-2 pb-1 pt-1 text-[13px] font-semibold text-muted">
        Tag this post
      </p>

      <button
        type="button"
        aria-pressed={selected === null}
        onClick={() => onSelect(null)}
        className={rowClass(selected === null)}
      >
        <span>No tag</span>
        {selected === null ? (
          <CheckIcon className="h-4 w-4 shrink-0 text-accent" />
        ) : null}
      </button>

      {tags.length === 0 ? (
        <p className="px-2 py-3 text-[13px] leading-5 text-muted">
          You have no timeline tags yet. Add up to {MAX_TIMELINE_TAGS} with the
          + button above the timeline.
        </p>
      ) : (
        <div className="max-h-64 overflow-y-auto">
          {tags.map((tag) => {
            const isSelected = selected === tag;

            return (
              <button
                key={tag}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(tag)}
                className={rowClass(isSelected)}
              >
                <span className="truncate">#{tag}</span>
                {isSelected ? (
                  <CheckIcon className="h-4 w-4 shrink-0 text-accent" />
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
