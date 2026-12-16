import { ComposeBox } from "@/components/compose-box";
import { DraftList } from "@/components/draft-list";
import { FeedTabs } from "@/components/feed-tabs";
import { TimelineProvider } from "@/components/timeline-provider";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-[600px] flex-1 flex-col border-x border-line bg-background pb-16">
      <h1 className="sr-only">Drafts</h1>
      <TimelineProvider>
        <FeedTabs />
        <ComposeBox />
        <DraftList />
      </TimelineProvider>
    </main>
  );
}
