import { getPool } from "@/lib/db";

export type Draft = {
  id: number;
  title: string;
  body: string;
  createdAt: Date;
};

const draftColumns = `id, title, body, created_at as "createdAt"`;

export async function listDrafts(limit = 50): Promise<Draft[]> {
  const { rows } = await getPool().query<Draft>(
    `select ${draftColumns}
     from drafts
     order by created_at desc, id desc
     limit $1`,
    [limit],
  );

  return rows;
}

export async function createDraft(title: string, body: string): Promise<Draft> {
  const { rows } = await getPool().query<Draft>(
    `insert into drafts (title, body)
     values ($1, $2)
     returning ${draftColumns}`,
    [title, body],
  );

  return rows[0];
}
