import { uploadImage } from "@/lib/cloudinary";
import { MAX_IMAGE_BYTES, MAX_IMAGES_PER_POST } from "@/lib/limits";

function getImageFiles(form: FormData): File[] {
  return form
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

/**
 * Uploads post images to Cloudinary and returns their public URLs.
 *
 * The draft itself is stored in the browser with IndexedDB, but uploads stay
 * on the server so the Cloudinary API secret never reaches the client.
 */
export async function POST(request: Request) {
  const form = await request.formData();
  const files = getImageFiles(form);

  if (files.length === 0) {
    return Response.json(
      { error: "No images were provided." },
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

  try {
    const urls = await Promise.all(files.map((file) => uploadImage(file)));
    return Response.json({ urls });
  } catch (error) {
    console.error("Failed to upload draft images", error);
    return Response.json(
      { error: "Could not upload the images. Please try again." },
      { status: 502 },
    );
  }
}
