import { route, json, idParam, ApiError } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOwnedPractice } from "@/lib/data";
import { assertCredits, recordUsage } from "@/lib/limits";
import { readAnswer, AiError } from "@/lib/ai";
import { sniffType } from "@/lib/storage";

export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024;

/**
 * Copies a handwritten answer from one photo into text the student can check and then submit.
 * validate (owner, one image, 4 MB, real image signature) → credits → vision model → text.
 * The photo is only read, never stored.
 */
export const POST = route(async (req, ctx) => {
  const user = await requireUser(req);
  const item = await getOwnedPractice(await idParam(ctx), user.id);
  const form = await req.formData().catch(() => null);
  const file = form?.get("photo");
  if (!file || typeof file !== "object" || !("arrayBuffer" in file)) {
    throw new ApiError(400, "Add a photo of your written answer.");
  }
  if (file.size > MAX_BYTES) throw new ApiError(413, "That photo is larger than 4 MB. Try a smaller one.");
  const buffer = Buffer.from(await file.arrayBuffer());
  const contentType = sniffType(buffer);
  if (!contentType?.startsWith("image/"))
    throw new ApiError(415, "That file is not a JPG, PNG or WEBP photo.");

  await assertCredits(user.id, "readAnswer");
  let read;
  try {
    read = await readAnswer({ photo: { buffer, contentType }, question: item.question });
  } catch (err) {
    await recordUsage(user.id, "readAnswer", false);
    if (err instanceof AiError) throw new ApiError(502, err.message);
    throw err;
  }
  await recordUsage(user.id, "readAnswer", true);
  const text = read.text.trim();
  if (!read.legible || text.length < 5) {
    throw new ApiError(422, read.note || "The handwriting could not be read. Try a sharper, well-lit photo.");
  }
  return json({ text });
});
