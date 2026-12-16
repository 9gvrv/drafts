"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  addTimelineTag,
  getServerTimelineTags,
  getTimelineTags,
  subscribeToTimelineTags,
  writeTimelineTags,
} from "@/lib/tags";

type TimelineContextValue = {
  /** Custom tags shown after the fixed "All" tab, in display order. */
  tags: readonly string[];
  /** The tag being viewed; `null` means the "All" tab. */
  activeTag: string | null;
  /** Adds a tag and returns an error message, or `null` on success. */
  addTag: (raw: string) => string | null;
  removeTag: (tag: string) => void;
  setActiveTag: (tag: string | null) => void;
};

const TimelineContext = createContext<TimelineContextValue | null>(null);

/**
 * Owns the timeline's tags and the selected tab. Tags live in
 * `localStorage`, read through `useSyncExternalStore` so the server-rendered
 * "All" tab hydrates without a mismatch.
 */
export function TimelineProvider({ children }: { children: ReactNode }) {
  const tags = useSyncExternalStore(
    subscribeToTimelineTags,
    getTimelineTags,
    getServerTimelineTags,
  );
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const addTag = useCallback(
    (raw: string) => {
      const result = addTimelineTag(tags, raw);
      if (!result.ok) return result.error;

      writeTimelineTags([...tags, result.tag]);
      return null;
    },
    [tags],
  );

  const removeTag = useCallback(
    (tag: string) => {
      writeTimelineTags(tags.filter((existing) => existing !== tag));
      setActiveTag((current) => (current === tag ? null : current));
    },
    [tags],
  );

  const value = useMemo(
    () => ({ tags, activeTag, addTag, removeTag, setActiveTag }),
    [tags, activeTag, addTag, removeTag],
  );

  return (
    <TimelineContext.Provider value={value}>
      {children}
    </TimelineContext.Provider>
  );
}

export function useTimeline(): TimelineContextValue {
  const value = useContext(TimelineContext);
  if (!value) {
    throw new Error("useTimeline must be used inside a TimelineProvider.");
  }

  return value;
}
