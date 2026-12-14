import { uploadImage } from "@/lib/cloudinary";
import { createDraft, listDrafts } from "@/lib/drafts";
import { MAX_IMAGE_BYTES, MAX_IMAGES_PER_POST } from "@/lib/limits";

export async function GET() {
  const drafts = await listDrafts();
  return Response.json({ drafts });
}

function getImageFiles(form: FormData): File[] {
  return form
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

export async function POST(request: Request) {
  const form = await request.formData();
  const body = String(form.get("body") ?? "").trim();
  const files = getImageFiles(form);

  if (!body && files.length === 0) {
    return Response.json(
      { error: "Add some text or at least one image." },
      { status: 400 },
    );
  }

  if (files.length > MAX_IMAGES_PER_POST) {
    return Response.json(
      { error: `A post can have at most ${MAX_IMAGES_PER_POST} images.` },
      { status: 400 },
    );
  }

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      return Response.json(
        { error: "Only image files can be attached." },
        { status: 400 },
      );
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return Response.json(
        { error: "Each image must be 8 MB or smaller." },
        { status: 400 },
      );
    }
  }

  let imageUrls: string[];
  try {
    imageUrls = await Promise.all(files.map((file) => uploadImage(file)));
  } catch (error) {
    console.error("Failed to upload draft images", error);
    return Response.json(
      { error: "Could not upload the images. Please try again." },
      { status: 502 },
    );
  }

  await createDraft(body.slice(0, 10_000), imageUrls);

  // Send the browser back to the list so the new draft is visible.
  return Response.redirect(new URL("/", request.url), 303);
}
