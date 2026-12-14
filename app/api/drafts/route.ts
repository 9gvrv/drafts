import { createDraft, listDrafts } from "@/lib/drafts";

export async function GET() {
  const drafts = await listDrafts();
  return Response.json({ drafts });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const title = String(form.get("title") ?? "").trim();
  const body = String(form.get("body") ?? "").trim();

  if (!title) {
    return Response.json({ error: "Title is required." }, { status: 400 });
  }

  await createDraft(title.slice(0, 200), body.slice(0, 10_000));

  // Send the browser back to the list so the new draft is visible.
  return Response.redirect(new URL("/", request.url), 303);
}
