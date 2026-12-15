import { ComposeBox } from "@/components/compose-box";
import { DraftList } from "@/components/draft-list";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col font-sans">
      <ComposeBox />

      <div className="flex flex-col gap-8 px-6 py-10">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Drafts</h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Stored in this browser with IndexedDB.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            Recent
          </h2>
          <DraftList />
        </section>
      </div>
    </main>
  );
}
