import { createHash } from "node:crypto";

const UPLOAD_FOLDER = "drafts";

type CloudinaryResponse = {
  secure_url?: string;
  error?: { message?: string };
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} is not set. Add it to .env.local before uploading images.`,
    );
  }
  return value;
}

/**
 * Uploads one image to Cloudinary with a signed request.
 *
 * Signed uploads keep the API secret on the server: the browser never sees it.
 * Returns the public HTTPS URL to store with the draft in IndexedDB.
 */
export async function uploadImage(file: File): Promise<string> {
  const cloudName = requireEnv("CLOUDINARY_CLOUD_NAME");
  const apiKey = requireEnv("CLOUDINARY_API_KEY");
  const apiSecret = requireEnv("CLOUDINARY_API_SECRET");

  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `folder=${UPLOAD_FOLDER}&timestamp=${timestamp}`;
  const signature = createHash("sha1")
    .update(paramsToSign + apiSecret)
    .digest("hex");

  const form = new FormData();
  form.append("file", file, file.name);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("signature", signature);
  form.append("folder", UPLOAD_FOLDER);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body: form },
  );

  const data = (await response
    .json()
    .catch(() => null)) as CloudinaryResponse | null;

  if (!response.ok || !data?.secure_url) {
    throw new Error(
      `Cloudinary upload failed (${response.status}): ${
        data?.error?.message ?? "unknown error"
      }`,
    );
  }

  return data.secure_url;
}
