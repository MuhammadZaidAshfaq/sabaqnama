import "server-only";
import { ApiError } from "@/lib/http";
import { PaperFiles } from "@/lib/validators";
import { sniffType } from "@/lib/storage";

/** Step 2 (validate) for uploads: count, total size and the real file signature. */
export async function readPaperFiles(form) {
  const entries = form.getAll("files").filter((f) => f && typeof f === "object" && "arrayBuffer" in f);
  if (entries.length === 0) throw new ApiError(400, "Add at least one photo or PDF of the paper.");
  if (entries.length > PaperFiles.maxFiles) {
    throw new ApiError(400, `Upload at most ${PaperFiles.maxFiles} pages per paper.`);
  }
  const total = entries.reduce((s, f) => s + f.size, 0);
  if (total > PaperFiles.maxTotalBytes) {
    throw new ApiError(413, "These files are larger than 4 MB in total. Use fewer pages or smaller photos.");
  }
  const files = [];
  for (const f of entries) {
    const buffer = Buffer.from(await f.arrayBuffer());
    const contentType = sniffType(buffer);
    if (!contentType) throw new ApiError(415, `"${f.name}" is not a JPG, PNG, WEBP or PDF file.`);
    files.push({ buffer, contentType, ext: PaperFiles.types[contentType], name: f.name });
  }
  if (files.some((f) => f.contentType === "application/pdf") && files.length > 1) {
    throw new ApiError(400, "Upload either one PDF or up to 5 photos — not both together.");
  }
  return files;
}
