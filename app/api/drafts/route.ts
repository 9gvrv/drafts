import { createDraft, listDrafts } from "@/lib/drafts";

export async function GET() {
  const drafts = await listDrafts();
  return Response.json({ drafts });
}

export async function POST(request: Request) {
  const form = await request.formData();
  const body = String(form.get("body") ?? "").trim();

  if (!body) {
    return Response.json({ error: "Draft content is required." }, { status: 400 });
  }

  await createDraft(body.slice(0, 10_000));

  // Send the browser back to the list so the new draft is visible.
  return Response.redirect(new URL("/", request.url), 303);
}
