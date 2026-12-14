import { asc, desc, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { drafts, postImages } from "@/lib/schema";

export type Draft = typeof drafts.$inferSelect;
export type PostImage = typeof postImages.$inferSelect;
export type DraftWithImages = Draft & { images: PostImage[] };

export async function listDrafts(limit = 50): Promise<DraftWithImages[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(drafts)
    .orderBy(desc(drafts.createdAt), desc(drafts.id))
    .limit(limit);

  if (rows.length === 0) return [];

  const images = await db
    .select()
    .from(postImages)
    .where(
      inArray(
        postImages.postId,
        rows.map((row) => row.id),
      ),
    )
    .orderBy(asc(postImages.position), asc(postImages.id));

  const imagesByPost = new Map<number, PostImage[]>();
  for (const image of images) {
    const list = imagesByPost.get(image.postId) ?? [];
    list.push(image);
    imagesByPost.set(image.postId, list);
  }

  return rows.map((row) => ({
    ...row,
    images: imagesByPost.get(row.id) ?? [],
  }));
}

export async function createDraft(
  body: string,
  imageUrls: string[] = [],
): Promise<DraftWithImages> {
  return getDb().transaction(async (tx) => {
    const [draft] = await tx.insert(drafts).values({ body }).returning();

    const images =
      imageUrls.length > 0
        ? await tx
            .insert(postImages)
            .values(
              imageUrls.map((imageUrl, position) => ({
                postId: draft.id,
                imageUrl,
                position,
              })),
            )
            .returning()
        : [];

    return {
      ...draft,
      images: images.sort((a, b) => a.position - b.position),
    };
  });
}
