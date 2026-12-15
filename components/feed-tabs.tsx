"use client";

import { useState } from "react";

import { PlusIcon } from "@/components/icons";

const TABS = ["For you", "Following", "NFL", "Business", "Tech", "AI"] as const;

type Tab = (typeof TABS)[number];

/**
 * The timeline header. Topic tabs are visual for now: only the active marker
 * moves, because the local feed has no topics to filter by yet.
 */
export function FeedTabs() {
  const [active, setActive] = useState<Tab>("For you");

  return (
    <nav
      aria-label="Timeline"
      className="sticky top-0 z-30 border-b border-line bg-black/80 backdrop-blur-md"
    >
      <div className="flex w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((tab) => {
          const isActive = tab === active;

          return (
            <button
              key={tab}
              type="button"
              onClick={() => setActive(tab)}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-w-fit flex-1 shrink-0 items-center justify-center px-3 text-[15px] transition-colors hover:bg-white/[0.03] sm:px-4 ${
                isActive
                  ? "font-bold text-foreground"
                  : "font-medium text-muted hover:text-foreground"
              }`}
            >
              <span className="relative inline-flex h-[53px] items-center">
                {tab}
                {isActive ? (
                  <span className="absolute inset-x-0 bottom-0 h-1 rounded-full bg-accent" />
                ) : null}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          aria-label="Add a timeline tab"
          className="flex h-[53px] w-12 shrink-0 items-center justify-center text-muted transition-colors hover:bg-white/[0.03] hover:text-foreground"
        >
          <PlusIcon className="h-5 w-5" />
        </button>
      </div>
    </nav>
  );
}
