import { desc } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { drafts } from "@/lib/schema";

export type Draft = typeof drafts.$inferSelect;

export async function listDrafts(limit = 50): Promise<Draft[]> {
  return getDb()
    .select()
    .from(drafts)
    .orderBy(desc(drafts.createdAt), desc(drafts.id))
    .limit(limit);
}

export async function createDraft(body: string): Promise<Draft> {
  const [draft] = await getDb()
    .insert(drafts)
    .values({ body })
    .returning();

  return draft;
}
